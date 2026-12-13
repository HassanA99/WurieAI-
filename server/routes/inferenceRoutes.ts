import express from "express";
import { runWuuriMultiAgent } from "../agents.ts";
import {
  compactConversationHistory,
  type DialectExampleInput,
  dubAndTranscribeAudio,
  extractStructuredDocument,
  generateFollowUpSuggestions,
  type KnowledgePassageInput,
  type LocalTruthGroundingInput,
  normalizeOutputScript,
  streamWurieChat,
  synthesizeWurieSpeech,
  transcribeWurieAudio,
  transliterateWurieScript,
} from "../ai.ts";
import {
  ALLOWED_ATTACHMENT_MIMES,
  ALLOWED_AUDIO_MIMES,
  ALLOWED_DUB_LANGUAGES,
  isReasonableBase64,
  normalizeMimeType,
} from "../utils/validation.ts";
import {
  getVerifiedDialectExamples,
  recordApiUsage,
  saveDocExtraction,
  searchKnowledgeChunksForUser,
  upsertUserChatExchange,
} from "../../src/db/repository.ts";
import { searchLocalTruthForPrompt } from "../../src/db/groundedRepository.ts";
import {
  analyzeFulaContext,
  isFulaLanguageLabel,
} from "../fulaDialects.ts";
import {
  type AuthRequest,
  requireApiScope,
  resolveApiCaller,
} from "../../src/middleware/auth.ts";

export function registerInferenceRoutes(app: express.Express): void {
  // Live Chat Completions (supports Wuuri SSE + OpenAI-compatible SDK calls via API key)
  app.post(
    "/api/v1/chat/completions",
    resolveApiCaller,
    requireApiScope("chat"),
    async (req: AuthRequest, res) => {
      const body = req.body ?? {};
      const {
        sessionId = `sess-${Date.now()}`,
        prompt,
        messages: openAiMessages,
        language = "Auto",
        modelId,
        model: openAiModel,
        stream = true,
        useWebSearch = false,
        agentMode = false,
        attachments = [],
        history = [],
      } = body;

      const resolvedModelId = String(
        modelId || openAiModel || "wurie-llm-70b"
      );

      let resolvedPrompt = typeof prompt === "string" ? prompt.trim() : "";
      let resolvedHistory: Array<{
        role: "user" | "assistant";
        content: string;
      }> = Array.isArray(history) ? history : [];

      const isOpenAiPayload =
        !resolvedPrompt &&
        Array.isArray(openAiMessages) &&
        openAiMessages.length > 0;

      if (isOpenAiPayload) {
        const mapped = openAiMessages
          .filter(
            (m: { role?: string; content?: unknown }) =>
              typeof m?.content === "string"
          )
          .map((m: { role: string; content: string }) => ({
            role: (m.role === "assistant" ? "assistant" : "user") as
              | "user"
              | "assistant",
            content: m.content,
          }));
        const lastUser = [...mapped].reverse().find((m) => m.role === "user");
        if (lastUser) {
          resolvedPrompt = lastUser.content.trim();
          const lastIdx = mapped.lastIndexOf(lastUser);
          resolvedHistory = mapped.slice(0, lastIdx);
        }
      }

      if (!resolvedPrompt) {
        res
          .status(400)
          .json({ error: "Prompt text or messages array is required." });
        return;
      }

      const authMode = req.authMode ?? "web_sandbox";
      const maxPromptLen = authMode === "web_sandbox" ? 4_000 : 12_000;
      if (resolvedPrompt.length > maxPromptLen) {
        res.status(400).json({
          error: `Prompt exceeds ${maxPromptLen.toLocaleString()} character limit for this tier.`,
        });
        return;
      }

      const sanitizedHistory = resolvedHistory
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
        .slice(-40)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 6_000),
        }));

      const rawAttachments = Array.isArray(attachments) ? attachments : [];
      const maxAttachments = authMode === "web_sandbox" ? 1 : 3;
      if (rawAttachments.length > maxAttachments) {
        res.status(400).json({
          error: `At most ${maxAttachments} file attachment(s) allowed per request.`,
        });
        return;
      }

      const validatedAttachments: Array<{
        name: string;
        mimeType: string;
        base64Data: string;
      }> = [];
      for (const att of rawAttachments) {
        const mime = normalizeMimeType(att?.mimeType);
        if (!ALLOWED_ATTACHMENT_MIMES.has(mime)) {
          res.status(400).json({
            error: `Unsupported attachment type '${mime || "unknown"}'. Allowed: PNG, JPG, WebP, GIF, PDF, or plain text/CSV/JSON.`,
          });
          return;
        }
        if (!isReasonableBase64(att?.base64Data, 8_400_000)) {
          res.status(400).json({
            error:
              "Attachment payload is invalid or exceeds 6 MB binary limit.",
          });
          return;
        }
        validatedAttachments.push({
          name: String(att?.name || "attachment").slice(0, 120),
          mimeType: mime,
          base64Data: att.base64Data,
        });
      }

      const ownerUid = req.user?.uid ?? req.apiKeyRecord?.userUid ?? null;
      const apiKeyId = req.apiKeyRecord?.id ?? null;

      let knowledgeContext: KnowledgePassageInput[] | undefined;
      if (
        typeof body.knowledgeBaseId === "string" &&
        body.knowledgeBaseId.trim()
      ) {
        if (!ownerUid) {
          res.status(401).json({
            error:
              "Sign in or provide an API key to query a workspace Knowledge Base.",
          });
          return;
        }
        try {
          knowledgeContext = await searchKnowledgeChunksForUser({
            kbId: body.knowledgeBaseId.trim(),
            ownerUid,
            query: resolvedPrompt,
            limit: 5,
          });
        } catch (kbErr) {
          const kbMsg = kbErr instanceof Error ? kbErr.message : "";
          if (kbMsg === "KNOWLEDGE_BASE_ACCESS_DENIED") {
            res.status(403).json({
              error:
                "Knowledge base not found or belongs to another workspace.",
            });
            return;
          }
          throw kbErr;
        }
      }

      const cleanLanguage = String(language || "Auto");
      const countryScope =
        typeof body.countryScope === "string" && body.countryScope.trim()
          ? body.countryScope.trim().slice(0, 40)
          : "All";
      const resolvedOutputScript = normalizeOutputScript(body.outputScript);
      const fulaDetection = analyzeFulaContext({
        language: cleanLanguage,
        prompt: resolvedPrompt,
        history: sanitizedHistory,
      });

      let localTruthContext: LocalTruthGroundingInput[] = [];
      try {
        localTruthContext = await searchLocalTruthForPrompt({
          country: countryScope,
          queryText: resolvedPrompt,
          limit: 4,
        });
      } catch {
        localTruthContext = [];
      }

      const dialectLookupLangs = new Set([
        "standard fula",
        "fula",
        "pular",
        "pular (guinea)",
        "pulaar",
        "pulaar (senegal)",
        "fulfulde",
        "fulfulde (mali / burkina)",
        "fulfulde (nigeria / cameroon)",
        "susu",
        "maninka",
        "krio",
        "code-switched",
      ]);
      const promptHasDialectCue =
        dialectLookupLangs.has(cleanLanguage.toLowerCase()) ||
        isFulaLanguageLabel(cleanLanguage) ||
        fulaDetection.isFulaContext ||
        (cleanLanguage.toLowerCase() === "auto" &&
          /([ɓɗƴŋ\u{1E900}-\u{1E95F}\u{07C0}-\u{07FF}]|fula|pular|pulaar|fulfulde|susu|sosso|maninka|malinke|krio|adlam|n'ko)/iu.test(
            resolvedPrompt
          ));

      const effectiveDialectLookupLang =
        fulaDetection.lockedVariant?.canonicalName || cleanLanguage;

      let dialectContext: DialectExampleInput[] = [];
      if (promptHasDialectCue && !fulaDetection.isComparisonQuery) {
        try {
          dialectContext = await getVerifiedDialectExamples({
            language: effectiveDialectLookupLang,
            queryText: resolvedPrompt,
            limit: 5,
          });
        } catch {
          dialectContext = [];
        }
      }

      // Non-streaming OpenAI-compatible JSON mode
      if (isOpenAiPayload && stream === false) {
        try {
          const result = await streamWurieChat({
            prompt: resolvedPrompt,
            language: cleanLanguage,
            modelId: resolvedModelId,
            outputScript: resolvedOutputScript,
            useWebSearch: Boolean(useWebSearch),
            attachments: validatedAttachments,
            knowledgeContext,
            localTruthContext,
            dialectContext,
            history: sanitizedHistory,
            onChunk: () => {},
          });

          void recordApiUsage({
            userUid: ownerUid,
            apiKeyId,
            endpoint: "/v1/chat/completions",
            modelId: result.model,
            authMode,
            statusCode: 200,
            latencyMs: result.latencyMs,
            promptTokens: result.promptTokens,
            completionTokens: result.completionTokens,
          });

          res.json({
            id: `chatcmpl-${Date.now()}`,
            object: "chat.completion",
            created: Math.floor(Date.now() / 1000),
            model: result.model,
            dialectGroundedCount: dialectContext.length,
            outputScript: resolvedOutputScript,
            choices: [
              {
                index: 0,
                message: {
                  role: "assistant",
                  content: result.fullText,
                },
                finish_reason: "stop",
              },
            ],
            ...(result.sources.length > 0 ? { sources: result.sources } : {}),
            usage: {
              prompt_tokens: result.promptTokens,
              completion_tokens: result.completionTokens,
              total_tokens: result.promptTokens + result.completionTokens,
            },
          });
          return;
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : "Inference error while generating response.";
          res.status(502).json({ error: message });
          return;
        }
      }

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");

      const streamAbort = new AbortController();
      res.on("close", () => {
        if (!res.writableEnded) {
          streamAbort.abort();
        }
      });

      const safeWrite = (payload: string) => {
        if (!res.writableEnded && !streamAbort.signal.aborted) {
          res.write(payload);
        }
      };

      try {
        const priorSummary =
          typeof body.compactedSummary === "string"
            ? body.compactedSummary.slice(0, 2000)
            : undefined;
        const quotedMessageId =
          typeof body.quotedMessageId === "string"
            ? body.quotedMessageId.slice(0, 80)
            : undefined;
        const attachmentMeta = validatedAttachments.map((a) => ({
          name: a.name,
          mimeType: a.mimeType,
        }));

        let effectiveHistory = sanitizedHistory;
        let compactedSummary: string | undefined = priorSummary;
        let compactedTurnCount = 0;

        if (!isOpenAiPayload && sanitizedHistory.length > 0) {
          const compacted = await compactConversationHistory({
            history: sanitizedHistory,
            priorSummary,
            signal: streamAbort.signal,
          });
          effectiveHistory = compacted.recentHistory;
          compactedSummary = compacted.summary;
          compactedTurnCount = compacted.compactedTurnCount;
          if (compacted.compacted && compacted.summary) {
            safeWrite(
              `data: ${JSON.stringify({
                type: "context_compacted",
                summary: compacted.summary,
                compactedTurnCount: compacted.compactedTurnCount,
              })}\n\n`
            );
          }
        }

        if ((dialectContext.length > 0 || fulaDetection.isFulaContext) && !isOpenAiPayload) {
          safeWrite(
            `data: ${JSON.stringify({
              type: "dialect_grounding",
              count: dialectContext.length,
              languages: Array.from(
                new Set(dialectContext.map((d) => d.language))
              ),
              fulaVariant:
                fulaDetection.lockedVariant?.canonicalName || undefined,
            })}\n\n`
          );
        }

        if (localTruthContext.length > 0 && !isOpenAiPayload) {
          safeWrite(
            `data: ${JSON.stringify({
              type: "local_truth",
              citations: localTruthContext.map((entry) => ({
                id: entry.id,
                country: entry.country,
                category: entry.category,
                title: entry.title,
                sourceName: entry.sourceName,
                sourceUrl: entry.sourceUrl,
                effectiveDate: entry.effectiveDate,
              })),
            })}\n\n`
          );
        }

        if (Boolean(agentMode) && !isOpenAiPayload) {
          const agentOut = await runWuuriMultiAgent({
            goal: resolvedPrompt,
            languageHint: cleanLanguage,
            channel: "web",
            userUid: ownerUid,
            useWebSearch: Boolean(useWebSearch),
            attachments: validatedAttachments,
            knowledgeContext,
            dialectContext,
            history: effectiveHistory,
            signal: streamAbort.signal,
            onStep: (step) => {
              safeWrite(
                `data: ${JSON.stringify({ type: "agent_step", step })}\n\n`
              );
            },
          });

          if (streamAbort.signal.aborted || res.writableEnded) {
            return;
          }

          void recordApiUsage({
            userUid: ownerUid,
            apiKeyId,
            endpoint: "/v1/agents/orchestrate",
            modelId: "wuuri-multi-agent",
            authMode,
            statusCode: 200,
            latencyMs: agentOut.totalLatencyMs,
            promptTokens: agentOut.promptTokens,
            completionTokens: agentOut.completionTokens,
          });

          if (agentOut.sources.length > 0) {
            safeWrite(
              `data: ${JSON.stringify({
                type: "sources",
                sources: agentOut.sources,
              })}\n\n`
            );
          }

          if (agentOut.extractedJson) {
            safeWrite(
              `data: ${JSON.stringify({
                type: "extracted_json",
                title: agentOut.reportTitle,
                extractedJson: agentOut.extractedJson,
                latencyMs: agentOut.totalLatencyMs,
              })}\n\n`
            );
          }

          if (agentOut.canvasReportHtml) {
            safeWrite(
              `data: ${JSON.stringify({
                type: "agent_artifact",
                runId: agentOut.runId,
                title: agentOut.reportTitle,
                html: agentOut.canvasReportHtml,
                extractedJson: agentOut.extractedJson,
                webhookStatus: agentOut.webhookStatus,
              })}\n\n`
            );
          }

          safeWrite(
            `data: ${JSON.stringify({
              type: "delta",
              content: agentOut.fullText,
            })}\n\n`
          );

          const followUps = await generateFollowUpSuggestions({
            prompt: resolvedPrompt,
            reply: agentOut.fullText,
            language: agentOut.detectedLanguage,
            hasExtractedJson: Boolean(agentOut.extractedJson),
            hasCanvasArtifact: Boolean(agentOut.canvasReportHtml),
            hasAttachments: validatedAttachments.length > 0,
            signal: streamAbort.signal,
          });
          if (followUps.length > 0) {
            safeWrite(
              `data: ${JSON.stringify({
                type: "follow_ups",
                followUps,
              })}\n\n`
            );
          }

          let savedSession = undefined;
          if (ownerUid) {
            savedSession = await upsertUserChatExchange({
              sessionId: String(sessionId).slice(0, 80),
              userUid: ownerUid,
              language: agentOut.detectedLanguage.slice(0, 40),
              modelId: "wuuri-multi-agent",
              mode: "work",
              userPrompt: resolvedPrompt,
              assistantReply: agentOut.fullText,
              model: "wuuri-multi-agent",
              latencyMs: agentOut.totalLatencyMs,
              tokensUsed: agentOut.promptTokens + agentOut.completionTokens,
              compactedSummary,
              compactedTurnCount,
              followUps,
              extractedJson: agentOut.extractedJson,
              traceSteps: agentOut.steps,
              attachments: attachmentMeta,
              quotedMessageId,
            });
          }

          safeWrite(
            `data: ${JSON.stringify({
              type: "done",
              model: "wuuri-multi-agent",
              latencyMs: agentOut.totalLatencyMs,
              tokensUsed: agentOut.promptTokens + agentOut.completionTokens,
              session: savedSession,
            })}\n\n`
          );
          res.end();
          return;
        }

        const chatTraceSteps: Array<{
          agent: string;
          role: string;
          status: "completed" | "skipped" | "failed";
          summary: string;
          latencyMs: number;
        }> = [];
        let inlineExtractedJson: Record<string, unknown> | null = null;
        let inlineKnowledgeContext = knowledgeContext;

        if (!isOpenAiPayload && validatedAttachments.length > 0) {
          const wantsExtract =
            Boolean(body.extractDocument) ||
            /extract|json|parse|ocr|invoice|receipt|manifest|form/i.test(
              resolvedPrompt
            );
          if (wantsExtract) {
            const docStart = Date.now();
            try {
              const docOut = await extractStructuredDocument({
                rawText: resolvedPrompt,
                documentHint: validatedAttachments[0].name,
                fileAttachment: validatedAttachments[0],
              });
              inlineExtractedJson = docOut.extractedJson;
              const step = {
                agent: "Document Extractor",
                role: "Vision & JSON",
                status: "completed" as const,
                summary: `Extracted ${Object.keys(docOut.extractedJson || {}).length} structured field(s) from ${validatedAttachments[0].name}`,
                latencyMs: Date.now() - docStart,
              };
              chatTraceSteps.push(step);
              safeWrite(
                `data: ${JSON.stringify({ type: "agent_step", step })}\n\n`
              );
              safeWrite(
                `data: ${JSON.stringify({
                  type: "extracted_json",
                  title: validatedAttachments[0].name,
                  extractedJson: docOut.extractedJson,
                  latencyMs: docOut.latencyMs,
                })}\n\n`
              );
            } catch {
              // continue with standard multimodal chat reading
            }
          }
        }

        if (!isOpenAiPayload && inlineKnowledgeContext && inlineKnowledgeContext.length > 0) {
          const step = {
            agent: "Workspace Knowledge",
            role: "Retrieval",
            status: "completed" as const,
            summary: `Matched ${inlineKnowledgeContext.length} grounded passage(s)`,
            latencyMs: 24,
          };
          chatTraceSteps.push(step);
          safeWrite(
            `data: ${JSON.stringify({ type: "agent_step", step })}\n\n`
          );
        }

        if (!isOpenAiPayload && localTruthContext.length > 0) {
          const step = {
            agent: "Local Truth",
            role: "Country Reference",
            status: "completed" as const,
            summary: `Cited ${localTruthContext.length} verified reference pack(s)`,
            latencyMs: 18,
          };
          chatTraceSteps.push(step);
          safeWrite(
            `data: ${JSON.stringify({ type: "agent_step", step })}\n\n`
          );
        }

        const {
          fullText,
          latencyMs,
          model,
          promptTokens,
          completionTokens,
          sources,
        } = await streamWurieChat({
          prompt: inlineExtractedJson
            ? `${resolvedPrompt}\n\n[Extracted Structured JSON Context]\n${JSON.stringify(inlineExtractedJson, null, 2).slice(0, 3000)}`
            : resolvedPrompt,
          language: cleanLanguage,
          modelId: resolvedModelId,
          outputScript: resolvedOutputScript,
          useWebSearch: Boolean(useWebSearch),
          attachments: validatedAttachments,
          knowledgeContext: inlineKnowledgeContext,
          localTruthContext,
          dialectContext,
          compactedSummary,
          history: effectiveHistory,
          signal: streamAbort.signal,
          onChunk: (chunkText) => {
            if (isOpenAiPayload) {
              safeWrite(
                `data: ${JSON.stringify({
                  id: `chatcmpl-${Date.now()}`,
                  object: "chat.completion.chunk",
                  model: resolvedModelId,
                  choices: [
                    {
                      index: 0,
                      delta: { content: chunkText },
                      finish_reason: null,
                    },
                  ],
                })}\n\n`
              );
            } else {
              safeWrite(
                `data: ${JSON.stringify({ type: "delta", content: chunkText })}\n\n`
              );
            }
          },
        });

        if (streamAbort.signal.aborted || res.writableEnded) {
          return;
        }

        void recordApiUsage({
          userUid: ownerUid,
          apiKeyId,
          endpoint: "/v1/chat/completions",
          modelId: model,
          authMode,
          statusCode: 200,
          latencyMs,
          promptTokens,
          completionTokens,
        });

        if (isOpenAiPayload) {
          safeWrite(
            `data: ${JSON.stringify({
              id: `chatcmpl-${Date.now()}`,
              object: "chat.completion.chunk",
              model,
              choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
            })}\n\n`
          );
          safeWrite("data: [DONE]\n\n");
          res.end();
          return;
        }

        if (sources.length > 0) {
          safeWrite(
            `data: ${JSON.stringify({
              type: "sources",
              sources,
            })}\n\n`
          );
        }

        const followUps = await generateFollowUpSuggestions({
          prompt: resolvedPrompt,
          reply: fullText,
          language: fulaDetection.lockedVariant?.canonicalName || cleanLanguage,
          hasExtractedJson: Boolean(inlineExtractedJson),
          hasCanvasArtifact: /```(?:html|svg|tsx|jsx|ts|js|python)/i.test(fullText),
          hasAttachments: validatedAttachments.length > 0,
          signal: streamAbort.signal,
        });
        if (followUps.length > 0) {
          safeWrite(
            `data: ${JSON.stringify({
              type: "follow_ups",
              followUps,
            })}\n\n`
          );
        }

        let savedSession = undefined;
        if (ownerUid) {
          savedSession = await upsertUserChatExchange({
            sessionId: String(sessionId).slice(0, 80),
            userUid: ownerUid,
            language: cleanLanguage.slice(0, 40),
            modelId: model,
            mode: "chat",
            userPrompt: resolvedPrompt,
            assistantReply: fullText,
            model,
            latencyMs,
            tokensUsed: promptTokens + completionTokens,
            compactedSummary,
            compactedTurnCount,
            followUps,
            extractedJson: inlineExtractedJson,
            traceSteps: chatTraceSteps,
            attachments: attachmentMeta,
            quotedMessageId,
          });
        }

        safeWrite(
          `data: ${JSON.stringify({
            type: "done",
            model,
            latencyMs,
            tokensUsed: promptTokens + completionTokens,
            dialectGroundedCount: dialectContext.length,
            outputScript: resolvedOutputScript,
            session: savedSession,
          })}\n\n`
        );
        res.end();
      } catch (err) {
        if (streamAbort.signal.aborted || res.writableEnded) {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "Inference error while generating response.";
        safeWrite(
          `data: ${JSON.stringify({ type: "error", error: message })}\n\n`
        );
        res.end();
      }
    }
  );

  // Multi-Script Transliteration API (Latin <-> Adlam <-> N'Ko)
  app.post(
    "/api/v1/scripts/transliterate",
    resolveApiCaller,
    requireApiScope("chat"),
    async (req: AuthRequest, res) => {
      try {
        const {
          text,
          sourceScript = "Auto",
          targetScript = "Adlam",
          languageHint = "Auto",
        } = req.body ?? {};
        const cleanText = typeof text === "string" ? text.trim() : "";
        if (!cleanText || cleanText.length > 4000) {
          res.status(400).json({
            error:
              "Text for script transliteration must be between 1 and 4,000 characters.",
          });
          return;
        }
        if (
          targetScript !== "Latin" &&
          targetScript !== "Adlam" &&
          targetScript !== "N'Ko"
        ) {
          res.status(400).json({
            error: "targetScript must be 'Latin', 'Adlam', or 'N\\'Ko'.",
          });
          return;
        }

        const out = await transliterateWurieScript({
          text: cleanText,
          sourceScript: String(sourceScript),
          targetScript,
          languageHint: String(languageHint),
        });

        const ownerUid = req.user?.uid ?? req.apiKeyRecord?.userUid ?? null;
        void recordApiUsage({
          userUid: ownerUid,
          apiKeyId: req.apiKeyRecord?.id ?? null,
          endpoint: "/v1/scripts/transliterate",
          modelId: "wurie-script-v1",
          authMode: req.authMode ?? "web_sandbox",
          statusCode: 200,
          latencyMs: out.latencyMs,
          promptTokens: out.promptTokens,
          completionTokens: out.completionTokens,
        });

        res.json(out);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Script transliteration failed";
        res.status(502).json({ error: message });
      }
    }
  );

  // Real Audio Transcription Endpoint (WurieSpeech)
  app.post(
    "/api/v1/audio/transcriptions",
    resolveApiCaller,
    requireApiScope("audio"),
    async (req: AuthRequest, res) => {
      try {
        const {
          base64Audio,
          mimeType = "audio/webm",
          languageHint,
        } = req.body ?? {};
        const cleanMime = normalizeMimeType(mimeType || "audio/webm");
        if (!ALLOWED_AUDIO_MIMES.has(cleanMime)) {
          res.status(400).json({
            error: `Unsupported audio MIME type '${cleanMime || "unknown"}'.`,
          });
          return;
        }
        if (!isReasonableBase64(base64Audio, 10_000_000)) {
          res.status(400).json({
            error: "Valid base64 audio payload (up to 7.5 MB) is required.",
          });
          return;
        }

        const result = await transcribeWurieAudio({
          base64Audio,
          mimeType: cleanMime,
          languageHint: languageHint ? String(languageHint) : undefined,
        });

        const resolvedSpeechModel = result.model || "wurie-speech-v1";

        void recordApiUsage({
          userUid: req.user?.uid ?? req.apiKeyRecord?.userUid ?? null,
          apiKeyId: req.apiKeyRecord?.id ?? null,
          endpoint: "/v1/audio/transcriptions",
          modelId: resolvedSpeechModel,
          authMode: req.authMode ?? "web_sandbox",
          statusCode: 200,
          latencyMs: result.latencyMs,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
        });

        res.json({
          model: resolvedSpeechModel,
          text: result.text,
          latencyMs: result.latencyMs,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Audio transcription failed.";
        res.status(502).json({ error: message });
      }
    }
  );

  // Real Neural TTS Endpoint (Wuuri Voice Playback)
  app.post(
    "/api/v1/audio/speech",
    resolveApiCaller,
    requireApiScope("audio"),
    async (req: AuthRequest, res) => {
      try {
        const { text, language } = req.body ?? {};
        const cleanText = typeof text === "string" ? text.trim() : "";
        if (!cleanText) {
          res
            .status(400)
            .json({ error: "Text is required for speech synthesis." });
          return;
        }
        const maxSpeechChars = req.authMode === "web_sandbox" ? 600 : 1500;
        if (cleanText.length > maxSpeechChars) {
          res.status(400).json({
            error: `Speech synthesis input cannot exceed ${maxSpeechChars} characters for this tier.`,
          });
          return;
        }

        const result = await synthesizeWurieSpeech({
          text: cleanText,
          language: language ? String(language) : undefined,
        });
        const resolvedSpeechModel = result.model || "wurie-speech-v1";

        void recordApiUsage({
          userUid: req.user?.uid ?? req.apiKeyRecord?.userUid ?? null,
          apiKeyId: req.apiKeyRecord?.id ?? null,
          endpoint: "/v1/audio/speech",
          modelId: resolvedSpeechModel,
          authMode: req.authMode ?? "web_sandbox",
          statusCode: 200,
          latencyMs: result.latencyMs,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
        });

        res.json({
          model: resolvedSpeechModel,
          mimeType: "audio/wav",
          base64Wav: result.base64Wav,
          latencyMs: result.latencyMs,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Speech synthesis failed.";
        res.status(502).json({ error: message });
      }
    }
  );

  // Audio & Dubbing Studio Endpoint
  app.post(
    "/api/v1/studio/dub",
    resolveApiCaller,
    requireApiScope("audio"),
    async (req: AuthRequest, res) => {
      try {
        const {
          base64Audio,
          mimeType = "audio/webm",
          targetLanguage = "French",
          synthesizeDub = true,
        } = req.body ?? {};

        const cleanMime = normalizeMimeType(mimeType || "audio/webm");
        if (!ALLOWED_AUDIO_MIMES.has(cleanMime)) {
          res.status(400).json({
            error: `Unsupported audio MIME type '${cleanMime || "unknown"}'.`,
          });
          return;
        }
        if (!isReasonableBase64(base64Audio, 10_000_000)) {
          res.status(400).json({
            error: "Valid base64 audio payload (up to 7.5 MB) is required.",
          });
          return;
        }
        const cleanTarget = String(targetLanguage || "French").trim();
        if (!ALLOWED_DUB_LANGUAGES.has(cleanTarget)) {
          res.status(400).json({
            error:
              "Target language must be English, French, Pular, Susu, Maninka, Krio, Arabic, or Wolof.",
          });
          return;
        }

        const result = await dubAndTranscribeAudio({
          base64Audio,
          mimeType: cleanMime,
          targetLanguage: cleanTarget,
          synthesizeDub: Boolean(synthesizeDub),
        });

        void recordApiUsage({
          userUid: req.user?.uid ?? req.apiKeyRecord?.userUid ?? null,
          apiKeyId: req.apiKeyRecord?.id ?? null,
          endpoint: "/v1/studio/dub",
          modelId: "wurie-speech-v1",
          authMode: req.authMode ?? "web_sandbox",
          statusCode: 200,
          latencyMs: result.latencyMs,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
        });

        res.json(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Audio dubbing failed.";
        res.status(502).json({ error: message });
      }
    }
  );

  // Live Document Extraction Endpoint (WurieDoc)
  app.post(
    "/api/v1/documents/extract",
    resolveApiCaller,
    requireApiScope("documents"),
    async (req: AuthRequest, res) => {
      try {
        const {
          rawText = "",
          title = "Custom Document",
          documentHint,
          fileAttachment,
        } = req.body ?? {};

        const cleanText = typeof rawText === "string" ? rawText.trim() : "";
        const maxTextChars = req.authMode === "web_sandbox" ? 12_000 : 40_000;
        if (cleanText.length > maxTextChars) {
          res.status(400).json({
            error: `Document text exceeds ${maxTextChars.toLocaleString()} character limit for this tier.`,
          });
          return;
        }

        const hasAttachment =
          Boolean(fileAttachment?.base64Data) &&
          Boolean(fileAttachment?.mimeType);

        if (!cleanText && !hasAttachment) {
          res.status(400).json({
            error:
              "Provide document text or upload an image/PDF scan for extraction.",
          });
          return;
        }

        let validatedFile:
          | { name: string; mimeType: string; base64Data: string }
          | undefined;
        if (hasAttachment) {
          const cleanMime = normalizeMimeType(fileAttachment.mimeType);
          if (!ALLOWED_ATTACHMENT_MIMES.has(cleanMime)) {
            res.status(400).json({
              error: `Unsupported document type '${cleanMime || "unknown"}'. Allowed: PNG, JPG, WebP, GIF, PDF, or text.`,
            });
            return;
          }
          if (!isReasonableBase64(fileAttachment.base64Data, 11_000_000)) {
            res.status(400).json({
              error: "Uploaded document payload is invalid or exceeds 8 MB.",
            });
            return;
          }
          validatedFile = {
            name: String(fileAttachment.name || "uploaded-scan").slice(0, 120),
            mimeType: cleanMime,
            base64Data: fileAttachment.base64Data,
          };
        }

        const { extractedJson, latencyMs, promptTokens, completionTokens } =
          await extractStructuredDocument({
            rawText: cleanText || undefined,
            documentHint: documentHint
              ? String(documentHint).slice(0, 200)
              : undefined,
            fileAttachment: validatedFile,
          });

        const ownerUid = req.user?.uid ?? req.apiKeyRecord?.userUid ?? null;

        void recordApiUsage({
          userUid: ownerUid,
          apiKeyId: req.apiKeyRecord?.id ?? null,
          endpoint: "/v1/documents/extract",
          modelId: "wurie-doc-v1",
          authMode: req.authMode ?? "web_sandbox",
          statusCode: 200,
          latencyMs,
          promptTokens,
          completionTokens,
        });

        let saved = null;
        if (ownerUid) {
          const persistedRawSummary = validatedFile
            ? `[File: ${validatedFile.name} (${validatedFile.mimeType})]${cleanText ? `\n\n${cleanText}` : ""}`
            : cleanText;

          saved = await saveDocExtraction({
            userUid: ownerUid,
            title: String(
              title || validatedFile?.name || "Custom Document"
            ).slice(0, 160),
            rawText: persistedRawSummary,
            extractedJson,
            latencyMs,
            model: "wurie-doc-v1",
          });
        }

        res.json({
          model: "wurie-doc-v1",
          latencyMs,
          extractedJson,
          record: saved,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Document extraction failed.";
        res.status(502).json({ error: message });
      }
    }
  );
}
