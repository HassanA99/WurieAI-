import { spawn } from "node:child_process";
import crypto from "node:crypto";
import {
  streamWurieChat,
  synthesizeWurieSpeech,
  transcribeWurieAudio,
} from "./ai.ts";
import { runWuuriMultiAgent } from "./agents.ts";
import {
  checkSharedRateLimit,
  claimWhatsappWebhookMessage,
  getMatchingActiveWorkflows,
  getSessionRecentHistory,
  getWhatsappLinkByPhoneHash,
  hashWaPhone,
  maskWaPhone,
  normalizeWaPhone,
  recordApiUsage,
  redeemWhatsappPairingCode,
  touchWhatsappLinkSession,
  updateWhatsappWebhookEvent,
  upsertUserChatExchange,
} from "../src/db/repository.ts";

const META_GRAPH_VERSION = "v22.0";
const MAX_WA_MEDIA_BYTES = 7_500_000;

const ALLOWED_WA_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

const ALLOWED_WA_DOC_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "text/csv",
  "text/markdown",
  "application/json",
]);

const ALLOWED_WA_AUDIO_MIMES = new Set([
  "audio/ogg",
  "audio/mpeg",
  "audio/mp4",
  "audio/amr",
  "audio/aac",
  "audio/wav",
  "audio/webm",
]);

export interface WhatsappConfigStatus {
  ready: boolean;
  appSecretConfigured: boolean;
  verifyTokenConfigured: boolean;
  accessTokenConfigured: boolean;
  phoneNumberIdConfigured: boolean;
  displayNumber: string | null;
}

export function getWhatsappConfigStatus(): WhatsappConfigStatus {
  const appSecretConfigured = Boolean(process.env.META_APP_SECRET?.trim());
  const verifyTokenConfigured = Boolean(process.env.WHATSAPP_VERIFY_TOKEN?.trim());
  const accessTokenConfigured = Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim());
  const phoneNumberIdConfigured = Boolean(
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
  const displayNumber = process.env.WHATSAPP_DISPLAY_NUMBER?.trim() || null;

  return {
    ready:
      appSecretConfigured &&
      verifyTokenConfigured &&
      accessTokenConfigured &&
      phoneNumberIdConfigured,
    appSecretConfigured,
    verifyTokenConfigured,
    accessTokenConfigured,
    phoneNumberIdConfigured,
    displayNumber,
  };
}

function timingSafeEqualUtf8(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyWhatsappChallenge(
  mode: unknown,
  token: unknown
): boolean {
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!expectedToken) return false;
  if (mode !== "subscribe" || typeof token !== "string") return false;
  return timingSafeEqualUtf8(token, expectedToken);
}

export function verifyWhatsappSignature(
  rawBody: Buffer | undefined,
  signatureHeader: string | undefined
): boolean {
  const appSecret = process.env.META_APP_SECRET?.trim();
  if (!appSecret || !rawBody || !signatureHeader) return false;
  if (!signatureHeader.startsWith("sha256=")) return false;

  const expected =
    "sha256=" +
    crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");

  return timingSafeEqualUtf8(signatureHeader, expected);
}

function isAllowedMetaMediaHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith(".fbsbx.com") ||
      host.endsWith(".facebook.com") ||
      host.endsWith(".whatsapp.net")
    );
  } catch {
    return false;
  }
}

async function downloadWhatsappMedia(mediaId: string): Promise<{
  base64Data: string;
  mimeType: string;
}> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  if (!accessToken) {
    throw new Error("WHATSAPP_ACCESS_TOKEN is not configured.");
  }
  if (!/^[A-Za-z0-9_-]{4,128}$/.test(mediaId)) {
    throw new Error("Invalid WhatsApp media identifier.");
  }

  const metaRes = await fetch(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(mediaId)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10_000),
    }
  );
  if (!metaRes.ok) {
    throw new Error(`Graph media lookup failed (${metaRes.status}).`);
  }

  const metaJson = (await metaRes.json()) as {
    url?: string;
    mime_type?: string;
    file_size?: number;
  };
  if (!metaJson.url || !isAllowedMetaMediaHost(metaJson.url)) {
    throw new Error("Meta media lookup returned an invalid download host.");
  }
  if (
    typeof metaJson.file_size === "number" &&
    metaJson.file_size > MAX_WA_MEDIA_BYTES
  ) {
    throw new Error("WhatsApp media attachment exceeds 7.5 MB limit.");
  }

  const binRes = await fetch(metaJson.url, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(20_000),
  });
  if (!binRes.ok) {
    throw new Error(`Meta media binary download failed (${binRes.status}).`);
  }

  const buf = Buffer.from(await binRes.arrayBuffer());
  if (buf.length === 0 || buf.length > MAX_WA_MEDIA_BYTES) {
    throw new Error("Downloaded media size is empty or exceeds 7.5 MB limit.");
  }

  const mimeType = String(metaJson.mime_type || "application/octet-stream")
    .split(";")[0]
    .trim()
    .toLowerCase();

  return {
    base64Data: buf.toString("base64"),
    mimeType,
  };
}

function splitWhatsappChunks(text: string, maxLen = 3800): string[] {
  const clean = text.trim();
  if (!clean) return [""];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < clean.length) {
    let end = Math.min(cursor + maxLen, clean.length);
    if (end < clean.length) {
      const nl = clean.lastIndexOf("\n", end);
      if (nl > cursor + maxLen * 0.5) {
        end = nl;
      } else {
        const sp = clean.lastIndexOf(" ", end);
        if (sp > cursor + maxLen * 0.5) {
          end = sp;
        }
      }
    }
    chunks.push(clean.slice(cursor, end).trim());
    cursor = end;
  }
  return chunks.filter(Boolean);
}

export async function sendWhatsappTextReply(
  toDigits: string,
  bodyText: string,
  replyToMessageId?: string
): Promise<void> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!accessToken || !phoneNumberId) return;

  const chunks = splitWhatsappChunks(bodyText);
  for (let i = 0; i < chunks.length; i += 1) {
    const payload: Record<string, unknown> = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: toDigits,
      type: "text",
      text: {
        preview_url: false,
        body: chunks[i],
      },
    };
    if (i === 0 && replyToMessageId) {
      payload.context = { message_id: replyToMessageId };
    }

    const res = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12_000),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        `WhatsApp send text failed (${res.status}): ${errText.slice(0, 200)}`
      );
    }
  }
}

function convertWavToOggOpus(wavBuffer: Buffer): Promise<Buffer> {
  if (!Buffer.isBuffer(wavBuffer) || wavBuffer.length === 0) {
    return Promise.reject(new Error("Empty WAV audio buffer."));
  }
  if (wavBuffer.length > 4_000_000) {
    return Promise.reject(new Error("Audio buffer exceeds 4 MB conversion limit."));
  }

  return new Promise((resolve, reject) => {
    const proc = spawn(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "wav",
        "-i",
        "pipe:0",
        "-c:a",
        "libopus",
        "-b:a",
        "32k",
        "-vbr",
        "on",
        "-f",
        "ogg",
        "pipe:1",
      ],
      { shell: false }
    );

    const outChunks: Buffer[] = [];
    const errChunks: Buffer[] = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        proc.kill("SIGKILL");
      } catch {
        // ignore kill error
      }
      reject(new Error("ffmpeg audio conversion timed out after 10s."));
    }, 10_000);

    proc.stdout.on("data", (d: Buffer) => outChunks.push(d));
    proc.stderr.on("data", (d: Buffer) => errChunks.push(d));
    proc.on("error", (err) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      reject(err);
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      if (code === 0 && outChunks.length > 0) {
        resolve(Buffer.concat(outChunks));
      } else {
        reject(
          new Error(
            `ffmpeg conversion failed (${code}): ${Buffer.concat(errChunks).toString("utf8")}`
          )
        );
      }
    });

    proc.stdin.write(wavBuffer);
    proc.stdin.end();
  });
}

async function sendWhatsappVoiceNote(
  toDigits: string,
  base64Wav: string,
  replyToMessageId?: string
): Promise<void> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!accessToken || !phoneNumberId) return;

  const wavBuf = Buffer.from(base64Wav, "base64");
  const oggBuf = await convertWavToOggOpus(wavBuf);

  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append(
    "file",
    new Blob([new Uint8Array(oggBuf)], { type: "audio/ogg" }),
    "wuuri-reply.ogg"
  );

  const uploadRes = await fetch(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/media`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
      signal: AbortSignal.timeout(15_000),
    }
  );
  if (!uploadRes.ok) {
    throw new Error(`WhatsApp audio upload failed (${uploadRes.status}).`);
  }

  const uploadData = (await uploadRes.json()) as { id?: string };
  if (!uploadData.id) {
    throw new Error("WhatsApp audio upload returned no media ID.");
  }

  const payload: Record<string, unknown> = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: toDigits,
    type: "audio",
    audio: { id: uploadData.id },
  };
  if (replyToMessageId) {
    payload.context = { message_id: replyToMessageId };
  }

  const sendRes = await fetch(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12_000),
    }
  );
  if (!sendRes.ok) {
    throw new Error(`WhatsApp send audio failed (${sendRes.status}).`);
  }
}

interface RawMetaInboundMessage {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
  audio?: { id?: string; mime_type?: string };
  image?: { id?: string; mime_type?: string; caption?: string };
  document?: {
    id?: string;
    mime_type?: string;
    filename?: string;
    caption?: string;
  };
}

async function handleSingleWhatsappMessage(
  msg: RawMetaInboundMessage
): Promise<void> {
  const startedAt = Date.now();
  const messageId = typeof msg.id === "string" ? msg.id.trim() : "";
  const fromDigits = normalizeWaPhone(msg.from || "");
  if (!messageId || fromDigits.length < 7) return;

  const waPhoneHash = hashWaPhone(fromDigits);
  const waPhoneMasked = maskWaPhone(fromDigits);
  const existingLink = await getWhatsappLinkByPhoneHash(waPhoneHash);
  const rawType = typeof msg.type === "string" ? msg.type : "unknown";

  const claimed = await claimWhatsappWebhookMessage({
    messageId,
    waPhoneHash,
    waPhoneMasked,
    userUid: existingLink?.userUid ?? null,
    messageType: rawType,
  });
  if (!claimed) {
    return;
  }

  try {
    if (rawType === "text") {
      const bodyText = String(msg.text?.body || "").trim();
      const linkMatch = bodyText.match(/^LINK\s+([A-Za-z0-9]{6})$/i);
      if (linkMatch) {
        let attemptAllowed = true;
        try {
          const attemptCheck = await checkSharedRateLimit(
            `wa:pair:try:${waPhoneHash}`,
            60 * 60 * 1000,
            5
          );
          attemptAllowed = attemptCheck.allowed;
        } catch {
          // Allow redemption if rate-limit store is transiently unreachable
        }

        if (!attemptAllowed) {
          const lockMsg =
            "Too many device pairing attempts from this number. Please wait 1 hour before trying another LINK code.";
          await sendWhatsappTextReply(fromDigits, lockMsg, messageId);
          await updateWhatsappWebhookEvent(messageId, {
            status: "ignored",
            latencyMs: Date.now() - startedAt,
            errorDetail: "Pairing rate limit exceeded",
          });
          return;
        }

        const redeemed = await redeemWhatsappPairingCode(
          linkMatch[1],
          fromDigits
        );
        if (redeemed.ok) {
          await sendWhatsappTextReply(
            fromDigits,
            "Your WhatsApp is now linked to your WurieAI account. Send text, voice notes, images, or PDFs here anytime, and your conversations will sync directly with Wuuri on the web.",
            messageId
          );
          await updateWhatsappWebhookEvent(messageId, {
            status: "linked",
            userUid: redeemed.userUid,
            latencyMs: Date.now() - startedAt,
          });
        } else {
          await sendWhatsappTextReply(fromDigits, redeemed.reason, messageId);
          await updateWhatsappWebhookEvent(messageId, {
            status: "failed",
            latencyMs: Date.now() - startedAt,
            errorDetail: redeemed.reason,
          });
        }
        return;
      }

      if (/^\/?new$/i.test(bodyText) && existingLink) {
        const freshSessionId = `wa-${crypto.randomUUID()}`;
        await touchWhatsappLinkSession(waPhoneHash, freshSessionId);
        await sendWhatsappTextReply(
          fromDigits,
          "Started a fresh Wuuri conversation thread.",
          messageId
        );
        await updateWhatsappWebhookEvent(messageId, {
          status: "replied",
          userUid: existingLink.userUid,
          latencyMs: Date.now() - startedAt,
        });
        return;
      }
    }

    if (!existingLink) {
      let guestAllowed = true;
      try {
        const [hrCheck, dayCheck] = await Promise.all([
          checkSharedRateLimit(`wa:unlinked:hr:${waPhoneHash}`, 60 * 60 * 1000, 10),
          checkSharedRateLimit(
            `wa:unlinked:day:${waPhoneHash}`,
            24 * 60 * 60 * 1000,
            25
          ),
        ]);
        guestAllowed = hrCheck.allowed && dayCheck.allowed;
      } catch {
        // Proceed if rate-limit store is transiently unreachable
      }

      if (!guestAllowed) {
        await sendWhatsappTextReply(
          fromDigits,
          "You have reached the guest WhatsApp preview limit. Sign in to WurieAI -> Platform -> WhatsApp Channel to generate a LINK code for dedicated workspace quota.",
          messageId
        );
        await updateWhatsappWebhookEvent(messageId, {
          status: "ignored",
          latencyMs: Date.now() - startedAt,
          errorDetail: "Unlinked WhatsApp sender cap reached",
        });
        return;
      }
    }

    let promptText = "";
    const attachments: Array<{
      name: string;
      mimeType: string;
      base64Data: string;
    }> = [];
    let isAudioTurn = false;

    if (rawType === "text") {
      promptText = String(msg.text?.body || "").trim();
    } else if (rawType === "audio" && msg.audio?.id) {
      isAudioTurn = true;
      const media = await downloadWhatsappMedia(msg.audio.id);
      if (!ALLOWED_WA_AUDIO_MIMES.has(media.mimeType)) {
        throw new Error(`Unsupported WhatsApp audio format (${media.mimeType}).`);
      }
      const transcriptRes = await transcribeWurieAudio({
        base64Audio: media.base64Data,
        mimeType: media.mimeType,
      });
      promptText = transcriptRes.text.trim();
      if (!promptText) {
        await sendWhatsappTextReply(
          fromDigits,
          "I couldn't hear words in that voice note. Please try recording again.",
          messageId
        );
        await updateWhatsappWebhookEvent(messageId, {
          status: "ignored",
          latencyMs: Date.now() - startedAt,
        });
        return;
      }
    } else if (rawType === "image" && msg.image?.id) {
      const media = await downloadWhatsappMedia(msg.image.id);
      if (!ALLOWED_WA_IMAGE_MIMES.has(media.mimeType)) {
        throw new Error(`Unsupported WhatsApp image format (${media.mimeType}).`);
      }
      attachments.push({
        name: "whatsapp-image",
        mimeType: media.mimeType,
        base64Data: media.base64Data,
      });
      promptText =
        String(msg.image.caption || "").trim() ||
        "Analyze this image clearly and answer helpfully.";
    } else if (rawType === "document" && msg.document?.id) {
      const media = await downloadWhatsappMedia(msg.document.id);
      if (!ALLOWED_WA_DOC_MIMES.has(media.mimeType)) {
        await sendWhatsappTextReply(
          fromDigits,
          `I can read PDF, PNG, JPG, TXT, and CSV files on WhatsApp right now. (${media.mimeType} is not supported yet.)`,
          messageId
        );
        await updateWhatsappWebhookEvent(messageId, {
          status: "ignored",
          latencyMs: Date.now() - startedAt,
          errorDetail: `Unsupported mime ${media.mimeType}`,
        });
        return;
      }
      attachments.push({
        name: String(msg.document.filename || "whatsapp-document").slice(0, 120),
        mimeType: media.mimeType,
        base64Data: media.base64Data,
      });
      promptText =
        String(msg.document.caption || "").trim() ||
        "Summarize and extract the key information from this document.";
    } else {
      await sendWhatsappTextReply(
        fromDigits,
        "Send me a text message, voice note, photo, or PDF and I will help right away.",
        messageId
      );
      await updateWhatsappWebhookEvent(messageId, {
        status: "ignored",
        latencyMs: Date.now() - startedAt,
      });
      return;
    }

    const activeSessionId =
      existingLink?.activeSessionId || `wa-${crypto.randomUUID()}`;
    const history =
      existingLink?.syncToWeb && existingLink.activeSessionId
        ? await getSessionRecentHistory(existingLink.activeSessionId, 10)
        : [];

    const hasExplicitAgentCmd = /^\/(agent|workflow)\b/i.test(promptText);
    const cleanAgentGoal = promptText.replace(/^\/(agent|workflow)\s*/i, "").trim() || promptText;
    const activeWaWorkflows = existingLink
      ? await getMatchingActiveWorkflows(existingLink.userUid, "whatsapp")
      : [];
    const shouldRunMultiAgent =
      hasExplicitAgentCmd ||
      (activeWaWorkflows.length > 0 &&
        (attachments.length > 0 ||
          /\b(extract|audit|receipt|invoice|manifest|waybill|compliance|verify|report)\b/i.test(
            promptText
          )));

    let replyText = "";
    let usedModel = "wurie-llm-70b";
    let latencyMs = 0;
    let promptTokens = 0;
    let completionTokens = 0;

    if (shouldRunMultiAgent) {
      const agentOut = await runWuuriMultiAgent({
        goal: cleanAgentGoal,
        languageHint: "Auto",
        channel: "whatsapp",
        userUid: existingLink?.userUid ?? null,
        attachments,
        history,
      });
      usedModel = "wuuri-multi-agent";
      latencyMs = agentOut.totalLatencyMs;
      promptTokens = agentOut.promptTokens;
      completionTokens = agentOut.completionTokens;
      const traceLines = agentOut.steps
        .filter((s) => s.status === "completed")
        .map((s) => `• ${s.agent}: ${s.summary}`)
        .join("\n");
      const webhookLine =
        agentOut.webhookStatus === "delivered"
          ? "\n\nWebhook dispatched cleanly to your configured endpoint."
          : "";
      replyText = `${agentOut.fullText}${traceLines ? `\n\n_Agent Trace (${agentOut.totalLatencyMs} ms):_\n${traceLines}` : ""}${webhookLine}`;
    } else {
      const aiResult = await streamWurieChat({
        prompt: promptText,
        language: "Auto",
        modelId: "wurie-llm-70b",
        attachments,
        history,
        onChunk: () => {},
      });
      usedModel = aiResult.model;
      latencyMs = aiResult.latencyMs;
      promptTokens = aiResult.promptTokens;
      completionTokens = aiResult.completionTokens;
      replyText =
        aiResult.fullText ||
        "I processed your message. Let me know how you'd like to follow up.";
    }

    await sendWhatsappTextReply(fromDigits, replyText, messageId);

    if (
      isAudioTurn &&
      (existingLink ? existingLink.voiceRepliesEnabled : true)
    ) {
      try {
        const tts = await synthesizeWurieSpeech({
          text: replyText.slice(0, 600),
          language: "Auto",
        });
        await sendWhatsappVoiceNote(fromDigits, tts.base64Wav, messageId);
      } catch (ttsErr) {
        console.warn(
          "[WhatsApp TTS] Skipped voice note reply:",
          ttsErr instanceof Error ? ttsErr.message : String(ttsErr)
        );
      }
    }

    if (existingLink) {
      await touchWhatsappLinkSession(waPhoneHash, activeSessionId);
      if (existingLink.syncToWeb) {
        const storedPrompt = isAudioTurn ? `[Voice note] ${promptText}` : promptText;
        await upsertUserChatExchange({
          sessionId: activeSessionId,
          userUid: existingLink.userUid,
          language: "Auto",
          modelId: usedModel,
          channel: "whatsapp",
          userPrompt: storedPrompt,
          assistantReply: replyText,
          model: usedModel,
          latencyMs,
          tokensUsed: promptTokens + completionTokens,
        });
      }
    }

    void recordApiUsage({
      userUid: existingLink?.userUid ?? null,
      apiKeyId: null,
      endpoint: shouldRunMultiAgent ? "/webhooks/whatsapp/agent" : "/webhooks/whatsapp",
      modelId: usedModel,
      authMode: existingLink ? "firebase_session" : "web_sandbox",
      statusCode: 200,
      latencyMs: Date.now() - startedAt,
      promptTokens,
      completionTokens,
    });

    await updateWhatsappWebhookEvent(messageId, {
      status: "replied",
      userUid: existingLink?.userUid ?? null,
      latencyMs: Date.now() - startedAt,
    });
  } catch (err) {
    const errMessage =
      err instanceof Error ? err.message : "WhatsApp turn failed.";
    console.error("[WhatsApp Pipeline Error]", errMessage);
    await updateWhatsappWebhookEvent(messageId, {
      status: "failed",
      userUid: existingLink?.userUid ?? null,
      latencyMs: Date.now() - startedAt,
      errorDetail: errMessage.slice(0, 300),
    });
  }
}

export async function processInboundWhatsappPayload(
  body: unknown
): Promise<void> {
  if (!body || typeof body !== "object") return;
  const payload = body as {
    object?: string;
    entry?: Array<{
      changes?: Array<{
        value?: {
          messages?: RawMetaInboundMessage[];
        };
      }>;
    }>;
  };
  if (payload.object !== "whatsapp_business_account") return;

  const tasks: Array<Promise<void>> = [];
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const message of change.value?.messages ?? []) {
        tasks.push(handleSingleWhatsappMessage(message));
      }
    }
  }
  await Promise.allSettled(tasks);
}

export async function simulateWhatsappTurn(params: {
  userUid: string;
  prompt: string;
}): Promise<{
  reply: string;
  latencyMs: number;
  model: string;
  syncedSessionId: string;
}> {
  const startedAt = Date.now();
  const cleanPrompt = params.prompt.trim().slice(0, 2000);
  const simSessionId = `wa-sim-${params.userUid.slice(0, 12)}`;
  const history = await getSessionRecentHistory(simSessionId, 8);

  const aiResult = await streamWurieChat({
    prompt: cleanPrompt,
    language: "Auto",
    modelId: "wurie-llm-70b",
    attachments: [],
    history,
    onChunk: () => {},
  });

  const reply = aiResult.fullText;
  await upsertUserChatExchange({
    sessionId: simSessionId,
    userUid: params.userUid,
    language: "Auto",
    modelId: aiResult.model,
    channel: "whatsapp",
    userPrompt: cleanPrompt,
    assistantReply: reply,
    model: aiResult.model,
    latencyMs: aiResult.latencyMs,
    tokensUsed: aiResult.promptTokens + aiResult.completionTokens,
  });

  const messageId = `wamid.sim.${crypto.randomUUID()}`;
  const fakePhoneHash = hashWaPhone(`sim:${params.userUid}`);
  await claimWhatsappWebhookMessage({
    messageId,
    waPhoneHash: fakePhoneHash,
    waPhoneMasked: "Platform Preview",
    userUid: params.userUid,
    messageType: "text",
  });
  await updateWhatsappWebhookEvent(messageId, {
    status: "replied",
    userUid: params.userUid,
    latencyMs: Date.now() - startedAt,
  });

  return {
    reply,
    latencyMs: Date.now() - startedAt,
    model: aiResult.model,
    syncedSessionId: simSessionId,
  };
}
