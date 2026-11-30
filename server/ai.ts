import { GoogleGenAI, ThinkingLevel } from "@google/genai";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured in the server environment. Please configure it in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function buildWorkerHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const secret = process.env.WURIE_WORKER_SECRET || process.env.HF_API_TOKEN;
  if (secret) {
    headers.Authorization = `Bearer ${secret}`;
  }
  return headers;
}

type WorkerKind = "llm" | "stt" | "tts";

const workerCircuits: Record<
  WorkerKind,
  { consecutiveFailures: number; openUntil: number }
> = {
  llm: { consecutiveFailures: 0, openUntil: 0 },
  stt: { consecutiveFailures: 0, openUntil: 0 },
  tts: { consecutiveFailures: 0, openUntil: 0 },
};

function isWorkerCircuitOpen(kind: WorkerKind): boolean {
  return workerCircuits[kind].openUntil > Date.now();
}

function recordWorkerSuccess(kind: WorkerKind) {
  workerCircuits[kind].consecutiveFailures = 0;
  workerCircuits[kind].openUntil = 0;
}

function recordWorkerFailure(kind: WorkerKind) {
  const state = workerCircuits[kind];
  state.consecutiveFailures += 1;
  if (state.consecutiveFailures >= 2) {
    state.openUntil = Date.now() + 60_000;
  }
}

const workerWarmCache: Record<
  WorkerKind,
  { warm: boolean; checkedAt: number; waking: boolean }
> = {
  llm: { warm: false, checkedAt: 0, waking: false },
  stt: { warm: false, checkedAt: 0, waking: false },
  tts: { warm: false, checkedAt: 0, waking: false },
};

async function isWorkerWarmOrWake(
  kind: WorkerKind,
  workerUrl: string
): Promise<boolean> {
  // Only gate readiness on Hugging Face Spaces (free tiers sleep / cold-boot);
  // dedicated GPU endpoints (Modal / vLLM / RunPod) run directly under the circuit breaker.
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(workerUrl);
  } catch {
    return false;
  }
  const isHfSpace =
    parsedUrl.hostname.endsWith(".hf.space") ||
    parsedUrl.hostname.includes("huggingface.co");
  if (!isHfSpace) return true;

  const cache = workerWarmCache[kind];
  const now = Date.now();
  if (cache.warm && now - cache.checkedAt < 45_000) {
    return true;
  }

  const healthUrl = `${parsedUrl.origin}/health`;
  try {
    const res = await fetch(healthUrl, {
      method: "GET",
      signal: AbortSignal.timeout(1_500),
    });
    if (res.ok) {
      const payload = (await res.json().catch(() => ({}))) as {
        tts_ready?: boolean;
        stt_ready?: boolean;
        ready?: boolean;
      };
      const modelReady =
        kind === "tts"
          ? payload.tts_ready !== false
          : kind === "stt"
          ? payload.stt_ready !== false
          : payload.ready !== false;

      if (modelReady) {
        cache.warm = true;
        cache.checkedAt = now;
        cache.waking = false;
        return true;
      }
    }
  } catch {
    // Space is cold-booting or sleeping; wake in background below
  }

  cache.warm = false;
  cache.checkedAt = now;
  if (!cache.waking) {
    cache.waking = true;
    void fetch(healthUrl, {
      method: "GET",
      signal: AbortSignal.timeout(45_000),
    })
      .then(async (wakeRes) => {
        if (wakeRes.ok) {
          const data = (await wakeRes.json().catch(() => ({}))) as {
            tts_ready?: boolean;
            stt_ready?: boolean;
          };
          const ready =
            kind === "tts"
              ? data.tts_ready !== false
              : kind === "stt"
              ? data.stt_ready !== false
              : true;
          workerWarmCache[kind].warm = ready;
          workerWarmCache[kind].checkedAt = Date.now();
        }
      })
      .catch(() => {})
      .finally(() => {
        workerWarmCache[kind].waking = false;
      });
  }
  return false;
}

function combineAbortSignals(
  callerSignal: AbortSignal | undefined,
  timeoutMs: number
): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return callerSignal
    ? AbortSignal.any([callerSignal, timeoutSignal])
    : timeoutSignal;
}

function sanitizePromptTag(
  value: string | undefined,
  fallback: string,
  maxLen: number
): string {
  const cleaned = (value || "")
    .replace(/[\r\n\t`<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

export interface ChatAttachmentInput {
  name: string;
  mimeType: string;
  base64Data: string;
}

export function buildWuuriSystemInstruction(
  language: string,
  modelId: string
): string {
  const safeLanguage = sanitizePromptTag(language, "Auto", 40);
  const safeModelId = sanitizePromptTag(modelId, "wurie-llm-70b", 64);
  const isAuto = safeLanguage.toLowerCase() === "auto";
  const languageDirective = isAuto
    ? "Automatically detect the user's language or dialect and reply naturally in that exact same language (supporting mid-sentence code-switching seamlessly)."
    : `Respond primarily in ${safeLanguage} unless the user explicitly asks for another language or translation.`;
  return [
    `You are Wuuri (${safeModelId}), the frontier conversational assistant engineered by WurieAI.`,
    "You are a general-intelligence system skilled in deep reasoning, software engineering, mathematics, multilingual communication and code-switching across global and regional languages, document vision, scientific analysis, and real-world operations.",
    languageDirective,
    "Strictly avoid fintech, banking, payments, or cryptocurrency topics.",
    "Structure answers cleanly and concisely: use clear markdown headings, short paragraphs, clean tables or lists where helpful, and fenced code blocks with language tags when writing code or JSON.",
  ].join(" ");
}

function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as {
      error?: { message?: string; code?: number; status?: string };
    };
    const innerMsg = parsed?.error?.message;
    if (innerMsg) {
      try {
        const innerParsed = JSON.parse(innerMsg) as {
          error?: { message?: string; code?: number };
        };
        if (innerParsed?.error?.message) return innerParsed.error.message;
      } catch {
        return innerMsg;
      }
    }
  } catch {
    // not JSON
  }
  return raw;
}

async function withTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes("503") || msg.includes("UNAVAILABLE");
      if (!isTransient || attempt === 2) {
        throw new Error(formatGeminiError(err));
      }
      await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
    }
  }
  throw new Error(formatGeminiError(lastError));
}

export interface GroundingSource {
  title: string;
  url: string;
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function streamWurieChat(params: {
  prompt: string;
  language: string;
  modelId?: string;
  useWebSearch?: boolean;
  attachments?: ChatAttachmentInput[];
  history: Array<{ role: "user" | "assistant"; content: string }>;
  onChunk: (textChunk: string) => void;
  signal?: AbortSignal;
}): Promise<{
  fullText: string;
  latencyMs: number;
  model: string;
  promptTokens: number;
  completionTokens: number;
  sources: GroundingSource[];
}> {
  const startedAt = Date.now();
  let firstChunkAt: number | null = null;
  const activeModel = sanitizePromptTag(params.modelId, "wurie-llm-70b", 64);

  const customLlmUrl = process.env.WURIE_CUSTOM_LLM_URL?.trim();
  const wantsCustomLlm =
    !params.useWebSearch &&
    (activeModel === "wurie-3n-custom" || activeModel.includes("Wurie3n"));

  if (
    wantsCustomLlm &&
    customLlmUrl &&
    !isWorkerCircuitOpen("llm") &&
    (!params.attachments || params.attachments.length === 0) &&
    (await isWorkerWarmOrWake("llm", customLlmUrl))
  ) {
    const customModelRepo =
      process.env.WURIE_CUSTOM_LLM_MODEL?.trim() ||
      "Pullo-Africa-Protagonist/Wurie3n";
    try {
      const openAiMessages = [
        {
          role: "system",
          content: buildWuuriSystemInstruction(params.language, customModelRepo),
        },
        ...params.history.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        { role: "user", content: params.prompt },
      ];

      const workerRes = await fetch(customLlmUrl, {
        method: "POST",
        headers: buildWorkerHeaders(),
        body: JSON.stringify({
          model: customModelRepo,
          messages: openAiMessages,
          temperature: 0.5,
          max_tokens: 768,
        }),
        signal: combineAbortSignals(params.signal, 15_000),
      });

      if (workerRes.ok) {
        recordWorkerSuccess("llm");
        const contentType = workerRes.headers.get("content-type") || "";
        if (contentType.includes("text/event-stream") && workerRes.body) {
          const reader = workerRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let streamedText = "";

          while (!params.signal?.aborted) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const rawPayload = trimmed.slice(5).trim();
              if (!rawPayload || rawPayload === "[DONE]") continue;
              try {
                const parsed = JSON.parse(rawPayload) as {
                  choices?: Array<{ delta?: { content?: string }; text?: string }>;
                };
                const delta =
                  parsed.choices?.[0]?.delta?.content ??
                  parsed.choices?.[0]?.text ??
                  "";
                if (delta) {
                  if (firstChunkAt === null) firstChunkAt = Date.now();
                  streamedText += delta;
                  params.onChunk(delta);
                }
              } catch {
                // ignore malformed SSE chunk
              }
            }
          }

          if (streamedText.trim()) {
            const promptTokens = Math.max(1, Math.ceil(params.prompt.length / 4));
            const completionTokens = Math.max(
              1,
              Math.ceil(streamedText.length / 4)
            );
            return {
              fullText: streamedText.trim(),
              latencyMs: (firstChunkAt ?? Date.now()) - startedAt,
              model: customModelRepo,
              promptTokens,
              completionTokens,
              sources: [],
            };
          }
        } else {
          const data = (await workerRes.json()) as {
            choices?: Array<{ message?: { content?: string }; text?: string }>;
            text?: string;
            usage?: { prompt_tokens?: number; completion_tokens?: number };
          };
          const reply = (
            data.choices?.[0]?.message?.content ??
            data.choices?.[0]?.text ??
            data.text ??
            ""
          ).trim();
          if (reply) {
            firstChunkAt = Date.now();
            params.onChunk(reply);
            return {
              fullText: reply,
              latencyMs: firstChunkAt - startedAt,
              model: customModelRepo,
              promptTokens:
                data.usage?.prompt_tokens ??
                Math.max(1, Math.ceil(params.prompt.length / 4)),
              completionTokens:
                data.usage?.completion_tokens ??
                Math.max(1, Math.ceil(reply.length / 4)),
              sources: [],
            };
          }
        }
      } else {
        recordWorkerFailure("llm");
        console.warn(
          `[WurieAI Custom LLM] HTTP ${workerRes.status} from custom worker; falling back to Gemini.`
        );
      }
    } catch (err) {
      if (params.signal?.aborted) {
        throw err;
      }
      recordWorkerFailure("llm");
      console.warn(
        "[WurieAI Custom LLM] Worker request failed; falling back to Gemini:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const ai = getGeminiClient();

  const userParts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.attachments && params.attachments.length > 0) {
    for (const att of params.attachments) {
      if (att.base64Data && att.mimeType) {
        userParts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: att.base64Data,
          },
        });
      }
    }
  }

  userParts.push({ text: params.prompt });

  const conversationContents = [
    ...params.history.slice(-10).map((msg) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    })),
    {
      role: "user",
      parts: userParts,
    },
  ];

  const stream = await withTransientRetry(() =>
    ai.models.generateContentStream({
      model: "gemini-4-hydrogen",
      contents: conversationContents,
      config: {
        abortSignal: params.signal,
        systemInstruction: buildWuuriSystemInstruction(
          params.language,
          activeModel
        ),
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        ...(params.useWebSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
    })
  );

  let fullText = "";
  let promptTokens = Math.max(1, Math.ceil(params.prompt.length / 4));
  let completionTokens = 0;
  const sourceMap = new Map<string, GroundingSource>();

  for await (const chunk of stream) {
    if (params.signal?.aborted) {
      break;
    }
    if (chunk.usageMetadata?.promptTokenCount) {
      promptTokens = chunk.usageMetadata.promptTokenCount;
    }
    if (chunk.usageMetadata?.candidatesTokenCount) {
      completionTokens = chunk.usageMetadata.candidatesTokenCount;
    }

    const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(groundingChunks)) {
      for (const item of groundingChunks) {
        const uri = item?.web?.uri?.trim();
        if (uri && isSafeHttpUrl(uri) && !sourceMap.has(uri)) {
          const title = (item?.web?.title || "").trim() || new URL(uri).hostname;
          sourceMap.set(uri, { title, url: uri });
        }
      }
    }

    const delta = chunk.text ?? "";
    if (delta) {
      if (firstChunkAt === null) {
        firstChunkAt = Date.now();
      }
      fullText += delta;
      params.onChunk(delta);
    }
  }

  if (completionTokens === 0) {
    completionTokens = Math.max(1, Math.ceil(fullText.length / 4));
  }

  return {
    fullText: fullText.trim(),
    latencyMs: (firstChunkAt ?? Date.now()) - startedAt,
    model: activeModel,
    promptTokens,
    completionTokens,
    sources: Array.from(sourceMap.values()).slice(0, 6),
  };
}

export async function transcribeWurieAudio(params: {
  base64Audio: string;
  mimeType: string;
  languageHint?: string;
}): Promise<{
  text: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  model?: string;
}> {
  const startedAt = Date.now();
  const customSttUrl = process.env.WURIE_CUSTOM_STT_URL?.trim();
  const safeLangHint = params.languageHint
    ? sanitizePromptTag(params.languageHint, "", 40)
    : undefined;

  const explicitLangHint =
    safeLangHint && safeLangHint.toLowerCase() !== "auto"
      ? safeLangHint
      : undefined;

  if (
    customSttUrl &&
    !isWorkerCircuitOpen("stt") &&
    (await isWorkerWarmOrWake("stt", customSttUrl))
  ) {
    try {
      const workerRes = await fetch(customSttUrl, {
        method: "POST",
        headers: buildWorkerHeaders(),
        body: JSON.stringify({
          base64Audio: params.base64Audio,
          mimeType: params.mimeType || "audio/webm",
          languageHint: explicitLangHint,
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (workerRes.ok) {
        recordWorkerSuccess("stt");
        const data = (await workerRes.json()) as {
          text?: string;
          model?: string;
        };
        const text = (data.text ?? "").trim();
        if (text) {
          return {
            text,
            latencyMs: Date.now() - startedAt,
            promptTokens: 180,
            completionTokens: Math.max(1, Math.ceil(text.length / 4)),
            model:
              data.model || "Pullo-Africa-Protagonist/krio-STT-16bit-merged",
          };
        }
      } else {
        recordWorkerFailure("stt");
        console.warn(
          `[WurieAI Custom STT] HTTP ${workerRes.status}; falling back to Gemini.`
        );
      }
    } catch (err) {
      recordWorkerFailure("stt");
      console.warn(
        "[WurieAI Custom STT] Worker request failed; falling back to Gemini:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: "gemini-3.5-transcribe",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType || "audio/webm",
            data: params.base64Audio,
          },
        },
        {
          text: explicitLangHint
            ? `Transcribe this audio accurately. Likely language: ${explicitLangHint} (supporting natural code-switching). Return only the transcript.`
            : "Transcribe this audio accurately in its original spoken language or code-switched languages. Return only the transcript.",
        },
      ],
    },
  });

  const text = (response.text ?? "").trim();
  return {
    text,
    latencyMs: Date.now() - startedAt,
    promptTokens: response.usageMetadata?.promptTokenCount ?? 180,
    completionTokens:
      response.usageMetadata?.candidatesTokenCount ??
      Math.max(1, Math.ceil(text.length / 4)),
    model: "wurie-speech-v1",
  };
}

export async function synthesizeWurieSpeech(params: {
  text: string;
  language?: string;
}): Promise<{
  base64Wav: string;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  model?: string;
}> {
  const startedAt = Date.now();
  const clippedText = params.text.slice(0, 1200);
  const safeLanguage = params.language
    ? sanitizePromptTag(params.language, "", 40)
    : undefined;
  const explicitSpeechLanguage =
    safeLanguage && safeLanguage.toLowerCase() !== "auto"
      ? safeLanguage
      : undefined;
  const customTtsUrl = process.env.WURIE_CUSTOM_TTS_URL?.trim();

  if (
    customTtsUrl &&
    !isWorkerCircuitOpen("tts") &&
    (await isWorkerWarmOrWake("tts", customTtsUrl))
  ) {
    try {
      const workerRes = await fetch(customTtsUrl, {
        method: "POST",
        headers: buildWorkerHeaders(),
        body: JSON.stringify({
          text: clippedText,
          language: explicitSpeechLanguage,
          voice: "tara",
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (workerRes.ok) {
        recordWorkerSuccess("tts");
        const contentType = workerRes.headers.get("content-type") || "";
        if (contentType.includes("audio/")) {
          const buf = Buffer.from(await workerRes.arrayBuffer());
          if (buf.length > 0) {
            return {
              base64Wav: buf.toString("base64"),
              latencyMs: Date.now() - startedAt,
              promptTokens: Math.max(1, Math.ceil(clippedText.length / 4)),
              completionTokens: 120,
              model: "wurie-custom-tts",
            };
          }
        } else {
          const data = (await workerRes.json()) as {
            base64Wav?: string;
            model?: string;
          };
          if (data.base64Wav) {
            return {
              base64Wav: data.base64Wav,
              latencyMs: Date.now() - startedAt,
              promptTokens: Math.max(1, Math.ceil(clippedText.length / 4)),
              completionTokens: 120,
              model: data.model || "wurie-custom-tts",
            };
          }
        }
      } else {
        recordWorkerFailure("tts");
        console.warn(
          `[WurieAI Custom TTS] HTTP ${workerRes.status}; falling back to Gemini.`
        );
      }
    } catch (err) {
      recordWorkerFailure("tts");
      console.warn(
        "[WurieAI Custom TTS] Worker request failed; falling back to Gemini:",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const ai = getGeminiClient();
  const buildClient = (apiVersion?: string) =>
    apiVersion
      ? new GoogleGenAI({
          apiKey: process.env.GEMINI_API_KEY,
          apiVersion,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        })
      : ai;

  const styledPrompt = explicitSpeechLanguage
    ? `Speak clearly and naturally in ${explicitSpeechLanguage}: ${clippedText}`
    : `Speak clearly and naturally in the exact language of the text: ${clippedText}`;

  const attempts: Array<() => Promise<Awaited<ReturnType<typeof ai.models.generateContent>>>> = [
    () =>
      ai.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: clippedText,
                speechMetadata: {
                  style: "Clear, natural, articulate assistant voice",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      }),
    () =>
      buildClient("v1alpha").models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [{ role: "user", parts: [{ text: styledPrompt }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      }),
    () =>
      ai.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [{ role: "user", parts: [{ text: styledPrompt }] }],
        config: {
          responseModalities: ["AUDIO"],
        },
      }),
  ];

  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
  let lastError: unknown;
  for (const runAttempt of attempts) {
    try {
      response = await withTransientRetry(runAttempt);
      break;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes("Unknown name") && !msg.includes("INVALID_ARGUMENT")) {
        throw err;
      }
    }
  }

  if (!response) {
    throw lastError instanceof Error
      ? lastError
      : new Error("Audio synthesis failed.");
  }

  const inlinePart = response.candidates?.[0]?.content?.parts?.find(
    (p) => p.inlineData?.data
  );
  const base64Audio = inlinePart?.inlineData?.data;
  if (!base64Audio) {
    throw new Error("Audio synthesis returned empty audio payload.");
  }

  return {
    base64Wav: base64Audio,
    latencyMs: Date.now() - startedAt,
    promptTokens:
      response.usageMetadata?.promptTokenCount ??
      Math.max(1, Math.ceil(clippedText.length / 4)),
    completionTokens: response.usageMetadata?.candidatesTokenCount ?? 120,
    model: "wurie-speech-v1",
  };
}

export async function extractStructuredDocument(params: {
  rawText?: string;
  documentHint?: string;
  fileAttachment?: {
    name: string;
    mimeType: string;
    base64Data: string;
  };
}): Promise<{
  extractedJson: Record<string, unknown>;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
}> {
  const ai = getGeminiClient();
  const startedAt = Date.now();

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.fileAttachment?.base64Data && params.fileAttachment?.mimeType) {
    parts.push({
      inlineData: {
        mimeType: params.fileAttachment.mimeType,
        data: params.fileAttachment.base64Data,
      },
    });
  }

  const safeDocHint = params.documentHint
    ? sanitizePromptTag(params.documentHint, "", 200)
    : "";
  const safeFileName = params.fileAttachment?.name
    ? sanitizePromptTag(params.fileAttachment.name, "uploaded-scan", 120)
    : "";

  const promptLines = [
    safeDocHint
      ? `Document Context: ${safeDocHint}`
      : "Document Context: Multilingual industrial, maritime, or clinical operational record",
    "Extract all structured entities, identifiers, line items, measurements, dates, flags, and recommended operational actions into a clean, well-typed JSON object.",
    "Preserve exact codes, HS codes, asset IDs, temperatures, pressures, handwritten notes, and multilingual annotations.",
  ];

  if (safeFileName) {
    promptLines.push(`Uploaded Source File: ${safeFileName}`);
  }

  if (params.rawText && params.rawText.trim()) {
    promptLines.push("", "RAW DOCUMENT TEXT / OPERATOR NOTES:", params.rawText.trim());
  }

  parts.push({ text: promptLines.join("\n") });

  const response = await withTransientRetry(() =>
    ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction:
          "You are WurieDoc v1 (wurie-doc-v1), a sovereign multilingual OCR and structured JSON extraction model. Return only a valid JSON object matching the document's natural schema.",
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  const rawTextOut = (response.text ?? "{}").trim();
  const cleanedJson = rawTextOut
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  const parsed = JSON.parse(cleanedJson || "{}") as Record<string, unknown>;

  const fallbackPromptLen =
    (params.rawText?.length ?? 0) + (params.fileAttachment ? 1200 : 0);

  return {
    extractedJson: parsed,
    latencyMs: Date.now() - startedAt,
    promptTokens:
      response.usageMetadata?.promptTokenCount ??
      Math.max(1, Math.ceil(fallbackPromptLen / 4)),
    completionTokens:
      response.usageMetadata?.candidatesTokenCount ??
      Math.max(1, Math.ceil(cleanedJson.length / 4)),
  };
}
