import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import {
  runWuuriMultiAgent,
  validateOutboundWebhookUrl,
} from "./server/agents.ts";
import {
  type DialectExampleInput,
  dubAndTranscribeAudio,
  extractStructuredDocument,
  type KnowledgePassageInput,
  normalizeOutputScript,
  runWurieBenchComparison,
  streamWurieChat,
  synthesizeWurieSpeech,
  transcribeWurieAudio,
  transliterateWestAfricanScript,
  WURIEBENCH_LIVE_SCENARIOS,
} from "./server/ai.ts";
import {
  executeAgentSchedule,
  startAgentScheduler,
} from "./server/scheduler.ts";
import {
  getWhatsappConfigStatus,
  processInboundWhatsappPayload,
  simulateWhatsappTurn,
  verifyWhatsappChallenge,
  verifyWhatsappSignature,
} from "./server/whatsapp.ts";
import {
  type CheckoutChannelPreference,
  getPaymentProvidersStatus,
  initiateGuineaCheckout,
  validateGuineaOrangePhone,
  verifyCinetPayHmacSignature,
  verifyCinetPayTransaction,
  verifyPayCardTransaction,
} from "./server/payments.ts";
import {
  addKnowledgeDocumentWithChunks,
  ALLOWED_PILOT_STATUSES,
  checkSharedRateLimit,
  countUserActiveApiKeys,
  createAdminSponsorCampaign,
  createKnowledgeBase,
  createLanguageContribution,
  createOrangeMoneyOrder,
  createOrganization,
  createPilotRequest,
  createUserAgentSchedule,
  createUserAgentWorkflow,
  createUserApiKey,
  createWhatsappPairingCode,
  deleteAdminSponsorCampaign,
  deleteKnowledgeBase,
  deleteKnowledgeDocument,
  deletePublicAgentLink,
  deleteUserAgentSchedule,
  deleteUserAgentWorkflow,
  deleteUserChatSession,
  exportApprovedDialectDataset,
  getAdminContributionAudio,
  getAdminPlatformOverview,
  getBenchVoteSummary,
  getCommunityContributionAudio,
  getLanguageContributionsSummary,
  getLiveBenchmarkTelemetry,
  getMonetizationConfig,
  getPaymentOrderRowByRef,
  getPaymentOrderRowForUser,
  getPublicAgentConfigBySlug,
  getPublicAgentRuntimeBySlug,
  getPublicPilotPipelineSummary,
  getUserAgentScheduleById,
  getUserMonthlyQuotaStatus,
  getUserUsageSummary,
  getUserWhatsappStatus,
  getVerifiedDialectExamples,
  incrementPublicAgentLinkRuns,
  inviteOrganizationMember,
  listAdminLanguageContributions,
  listAdminPaymentOrders,
  listAdminSponsorCampaigns,
  listAllPilotRequestsForAdmin,
  listCommunityReviewQueue,
  listUserAgentRuns,
  listUserAgentSchedules,
  listUserAgentWorkflows,
  listUserApiKeys,
  listUserChatSessions,
  listUserDocExtractions,
  listUserKnowledgeBases,
  listUserOrganizations,
  listUserOwnPilotRequests,
  listUserPaymentOrders,
  listUserPublicAgentLinks,
  matchActiveSponsor,
  ORANGE_MONEY_PACKS,
  type OrangeMoneyPack,
  type PilotStatus,
  recordApiUsage,
  recordSponsorEvent,
  rejectPaymentOrderAdmin,
  removeOrganizationMember,
  revokeUserApiKey,
  saveDocExtraction,
  searchKnowledgeChunksForUser,
  settlePaymentOrderAtomically,
  submitBenchVote,
  submitDialectReviewVote,
  submitUssdReceiptForOrder,
  unlinkWhatsappAccount,
  updateAdminContributionStatus,
  updateAdminSponsorCampaign,
  updateMonetizationConfig,
  updateOrganizationMemberRole,
  updatePilotRequestAdmin,
  updateUserAgentSchedule,
  updateUserAgentWorkflow,
  updateWhatsappPreferences,
  upsertPublicAgentLink,
  upsertUserChatExchange,
} from "./src/db/repository.ts";
import { getUserByUid, updateUserPlanTier } from "./src/db/users.ts";
import {
  type AuthRequest,
  checkSlidingWindowLimit,
  getClientIp,
  optionalFirebaseUser,
  pilotWriteRateLimiter,
  requireAdmin,
  requireApiScope,
  requireAuth,
  resolveApiCaller,
} from "./src/middleware/auth.ts";

const ALLOWED_ATTACHMENT_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "text/csv",
  "text/markdown",
  "application/json",
]);

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/flac",
  "audio/aac",
]);

function normalizeMimeType(raw: unknown): string {
  return String(raw || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

function isReasonableBase64(raw: unknown, maxChars: number): raw is string {
  return (
    typeof raw === "string" &&
    raw.length > 0 &&
    raw.length <= maxChars &&
    /^[A-Za-z0-9+/=]+$/.test(raw)
  );
}

const BENCHMARK_DATA = {
  updatedAt: "2027-02-15",
  region: "WurieCore Evaluation Suite v1.4",
  suites: [
    {
      id: "speech-wer",
      title: "Multilingual & Tonal Speech Recognition",
      subtitle:
        "100% − WER across global, regional, and code-switched speech (88 dB industrial SNR)",
      unit: "%",
      metrics: [
        { label: "WurieSpeech v1", value: 94.2, isWurie: true },
        { label: "Frontier Global ASR A", value: 61.4, isWurie: false },
        { label: "Open Multilingual ASR B", value: 54.8, isWurie: false },
      ],
    },
    {
      id: "doc-f1",
      title: "Trilingual Maritime & Clinical Document F1",
      subtitle:
        "Structured JSON field accuracy on noisy scans (FR / EN / ZH & handwritten records)",
      unit: "%",
      metrics: [
        { label: "WurieDoc v1", value: 96.8, isWurie: true },
        { label: "Vision Frontier Baseline", value: 81.5, isWurie: false },
        { label: "Legacy OCR Pipeline", value: 68.2, isWurie: false },
      ],
    },
    {
      id: "reasoning-domain",
      title: "Industrial HSE & Clinical Reasoning",
      subtitle:
        "Grounded operational accuracy across rail/port compliance & offline clinical protocols",
      unit: "%",
      metrics: [
        { label: "WurieLLM 70B", value: 91.6, isWurie: true },
        { label: "WurieEdge 4B (Offline)", value: 84.3, isWurie: true },
        { label: "Generic 70B Baseline", value: 73.9, isWurie: false },
      ],
    },
  ],
};

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  const isProdEnv = process.env.NODE_ENV === "production";

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), geolocation=(), microphone=(self)"
    );
    res.setHeader(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        `script-src 'self' 'unsafe-inline'${isProdEnv ? "" : " 'unsafe-eval'"} https://apis.google.com https://www.gstatic.com https://accounts.google.com https://*.firebaseapp.com`,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' data: https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "media-src 'self' data: blob:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://accounts.google.com wss:",
        "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
        "worker-src 'self' blob:",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
      ].join("; ")
    );
    if (isProdEnv) {
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
    }
    next();
  });

  const standardJsonParser = express.json({ limit: "256kb" });
  const multimodalJsonParser = express.json({ limit: "10mb" });
  const whatsappJsonParser = express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  });
  const MULTIMODAL_ROUTES = new Set([
    "/api/v1/chat/completions",
    "/api/v1/audio/transcriptions",
    "/api/v1/studio/dub",
    "/api/v1/documents/extract",
    "/api/community/contributions",
    "/api/agents/run",
  ]);
  app.use((req, res, next) => {
    if (req.path === "/api/webhooks/whatsapp") {
      return whatsappJsonParser(req, res, next);
    }
    const isKbDocUpload =
      req.path.startsWith("/api/knowledge-bases/") &&
      req.path.endsWith("/documents");
    return (MULTIMODAL_ROUTES.has(req.path) || isKbDocUpload
      ? multimodalJsonParser
      : standardJsonParser)(req, res, next);
  });

  // Health & Readiness
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      lab: "WurieAI Research Lab",
      assistant: "Wuuri",
      cluster: "wurie-core-primary",
      models: [
        "wurie-speech-v1",
        "wurie-doc-v1",
        "wurie-edge-3b-q4",
        "wurie-llm-70b",
        "wurie-3n-custom",
      ],
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      customWorkers: {
        sttConfigured: Boolean(process.env.WURIE_CUSTOM_STT_URL),
        ttsConfigured: Boolean(process.env.WURIE_CUSTOM_TTS_URL),
        llmConfigured: Boolean(process.env.WURIE_CUSTOM_LLM_URL),
      },
    });
  });

  let benchmarkCache: { expiresAt: number; payload: Record<string, unknown> } | null = null;
  let anonCommunityCache: { expiresAt: number; payload: Record<string, unknown> } | null = null;

  // Evaluation Benchmarks + Live Cloud SQL Route Telemetry & WurieBench Live Tallies
  app.get("/api/benchmarks", async (_req, res) => {
    try {
      const now = Date.now();
      if (benchmarkCache && benchmarkCache.expiresAt > now) {
        res.json(benchmarkCache.payload);
        return;
      }
      const [liveTelemetry, benchVotes] = await Promise.all([
        getLiveBenchmarkTelemetry(),
        getBenchVoteSummary(),
      ]);
      const payload = {
        ...BENCHMARK_DATA,
        liveTelemetry,
        benchVotes,
        liveScenarios: WURIEBENCH_LIVE_SCENARIOS,
        customWorkers: {
          sttConfigured: Boolean(process.env.WURIE_CUSTOM_STT_URL),
          ttsConfigured: Boolean(process.env.WURIE_CUSTOM_TTS_URL),
          llmConfigured: Boolean(process.env.WURIE_CUSTOM_LLM_URL),
        },
      };
      benchmarkCache = { expiresAt: now + 30_000, payload };
      res.json(payload);
    } catch {
      res.json({
        ...BENCHMARK_DATA,
        liveScenarios: WURIEBENCH_LIVE_SCENARIOS,
      });
    }
  });

  // WurieBench Live: Side-by-side Sovereign vs Generic Baseline Evaluation
  app.post(
    "/api/benchmarks/evaluate",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const ip = getClientIp(req);
        const limit = await checkSharedRateLimit(
          `bench:eval:${req.user?.uid || ip}`,
          60_000,
          12
        );
        res.setHeader("X-RateLimit-Remaining", String(limit.remaining));
        if (!limit.allowed) {
          res.setHeader("Retry-After", String(limit.retryAfterSeconds));
          res.status(429).json({
            error: "Benchmark rate limit reached. Please wait a moment before testing again.",
          });
          return;
        }

        const { scenarioId, customPrompt, language } = req.body ?? {};
        const cleanScenarioId =
          typeof scenarioId === "string" ? scenarioId.trim().slice(0, 64) : undefined;
        const cleanCustomPrompt =
          typeof customPrompt === "string" ? customPrompt.trim() : "";
        if (!cleanScenarioId && !cleanCustomPrompt) {
          res.status(400).json({ error: "Select a benchmark scenario or enter a test prompt." });
          return;
        }
        if (cleanCustomPrompt.length > 1200) {
          res.status(400).json({ error: "Benchmark test prompt cannot exceed 1,200 characters." });
          return;
        }

        const effectiveLang =
          typeof language === "string" && language.trim()
            ? language.trim().slice(0, 32)
            : WURIEBENCH_LIVE_SCENARIOS.find((s) => s.id === cleanScenarioId)?.language || "Auto";

        const dialectContext = await getVerifiedDialectExamples({
          language: effectiveLang,
          queryText: cleanCustomPrompt || cleanScenarioId || "",
          limit: 4,
        }).catch(() => []);

        const comparison = await runWurieBenchComparison({
          scenarioId: cleanScenarioId,
          customPrompt: cleanCustomPrompt,
          language: effectiveLang,
          dialectContext,
        });

        res.json(comparison);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Benchmark evaluation failed";
        res.status(502).json({ error: message });
      }
    }
  );

  // WurieBench Live: Persistent Blind Preference Vote
  app.post(
    "/api/benchmarks/vote",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const ip = getClientIp(req);
        const limit = await checkSharedRateLimit(`bench:vote:${ip}`, 60_000, 20);
        res.setHeader("X-RateLimit-Remaining", String(limit.remaining));
        if (!limit.allowed) {
          res.setHeader("Retry-After", String(limit.retryAfterSeconds));
          res.status(429).json({ error: "Too many votes from this network." });
          return;
        }

        const caseId =
          typeof req.body?.caseId === "string"
            ? req.body.caseId.trim().slice(0, 64)
            : "";
        const winnerChoice = req.body?.winnerChoice;
        if (
          !caseId ||
          !/^[a-z0-9-]{2,64}$/i.test(caseId) ||
          (winnerChoice !== "wurie" &&
            winnerChoice !== "baseline" &&
            winnerChoice !== "tie")
        ) {
          res.status(400).json({ error: "Invalid benchmark case or choice." });
          return;
        }

        const voterFingerprint = req.user?.uid ? `uid:${req.user.uid}` : `ip:${ip}`;
        const benchVotes = await submitBenchVote({
          caseId,
          winnerChoice,
          voterFingerprint,
        });
        benchmarkCache = null;
        res.json({ benchVotes });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to record benchmark vote";
        res.status(500).json({ error: message });
      }
    }
  );

  // Authenticated User Profile & Monthly Quota Synchronization
  app.get("/api/auth/me", requireAuth, async (req: AuthRequest, res) => {
    try {
      const [profile, quota] = await Promise.all([
        getUserByUid(req.user!.uid),
        getUserMonthlyQuotaStatus(req.user!.uid),
      ]);
      res.json({ user: profile, quota });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load user profile";
      res.status(500).json({ error: message });
    }
  });

  // Self-Serve Plan Tier Switching (Developer Sandbox <-> Growth API Evaluation)
  app.post("/api/account/plan", requireAuth, async (req: AuthRequest, res) => {
    try {
      const { plan } = req.body ?? {};
      if (plan !== "developer" && plan !== "growth") {
        res.status(400).json({
          error:
            "Self-serve plan switching supports 'developer' and 'growth' tiers. Dedicated enterprise tiers are provisioned via pilot intake.",
        });
        return;
      }
      const updated = await updateUserPlanTier(req.user!.uid, plan);
      const quota = await getUserMonthlyQuotaStatus(req.user!.uid);
      res.json({ user: updated, quota });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to switch workspace plan";
      res.status(500).json({ error: message });
    }
  });

  // Privacy-Hardened Pilot Summary (Public Aggregate + Signed-In User's Own Tickets)
  app.get(
    "/api/pilot-requests",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const [summary, myRequests] = await Promise.all([
          getPublicPilotPipelineSummary(),
          req.user?.uid
            ? listUserOwnPilotRequests(req.user.uid)
            : Promise.resolve([]),
        ]);
        res.json({ summary, myRequests });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load pilot summary";
        res.status(500).json({ error: message });
      }
    }
  );

  // Operator-Only Pilot Triage Console
  app.get(
    "/api/admin/pilot-requests",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const requests = await listAllPilotRequestsForAdmin();
        res.json({ requests, allowedStatuses: ALLOWED_PILOT_STATUSES });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load operator pilot queue";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/pilot-requests/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        const { status, operatorNotes } = req.body ?? {};
        if (
          status !== undefined &&
          !ALLOWED_PILOT_STATUSES.includes(status as PilotStatus)
        ) {
          res.status(400).json({ error: "Invalid pilot status value." });
          return;
        }
        if (
          typeof operatorNotes === "string" &&
          operatorNotes.trim().length > 2000
        ) {
          res
            .status(400)
            .json({ error: "Operator notes cannot exceed 2,000 characters." });
          return;
        }
        const updated = await updatePilotRequestAdmin(id, {
          status: status as PilotStatus | undefined,
          operatorNotes:
            typeof operatorNotes === "string" ? operatorNotes : undefined,
        });
        if (!updated) {
          res.status(404).json({ error: "Pilot request not found." });
          return;
        }
        res.json({ request: updated });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to update pilot request";
        res.status(500).json({ error: message });
      }
    }
  );

  // Founder Command & Dialect Dataset Moderation Console (Admin-Only)
  app.get(
    "/api/admin/overview",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const overview = await getAdminPlatformOverview();
        res.json({ overview });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load admin overview";
        res.status(500).json({ error: message });
      }
    }
  );

  app.get(
    "/api/admin/contributions",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rawStatus = String(req.query.status || "all").trim();
        const allowedStatuses = new Set(["all", "verified", "approved", "flagged"]);
        const statusFilter = allowedStatuses.has(rawStatus) ? rawStatus : "all";
        const contributions = await listAdminLanguageContributions(statusFilter);
        res.json({ contributions });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load dialect contributions";
        res.status(500).json({ error: message });
      }
    }
  );

  // Export approved/verified dialect dataset as JSONL (PII-scrubbed, registered before /:id)
  app.get(
    "/api/admin/contributions/export",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const languageFilter = String(req.query.language || "all").trim();
        const records = await exportApprovedDialectDataset(languageFilter);
        const jsonl = records.map((row) => JSON.stringify(row)).join("\n");
        res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="wuuri-dialect-dataset.jsonl"'
        );
        res.send(jsonl ? `${jsonl}\n` : "");
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to export dialect dataset";
        res.status(500).json({ error: message });
      }
    }
  );

  app.get(
    "/api/admin/contributions/:id/audio",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        const clip = await getAdminContributionAudio(id);
        if (!clip || !clip.hasAudio || !clip.audioBase64) {
          res.status(404).json({ error: "Audio clip not found for this entry." });
          return;
        }
        res.json({
          id: clip.id,
          audioBase64: clip.audioBase64,
          audioMimeType: clip.audioMimeType || "audio/webm",
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load audio clip";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/contributions/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        const rawStatus = String(req.body?.status || "").trim();
        if (
          rawStatus !== "approved" &&
          rawStatus !== "flagged" &&
          rawStatus !== "verified"
        ) {
          res.status(400).json({
            error: "Status must be 'approved', 'flagged', or 'verified'.",
          });
          return;
        }
        const reviewerEmail = req.user?.email || "founder@wurieai.com";
        const updated = await updateAdminContributionStatus(
          id,
          rawStatus,
          reviewerEmail
        );
        if (!updated) {
          res.status(404).json({ error: "Contribution entry not found." });
          return;
        }
        res.json({ contribution: updated });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to update contribution status";
        res.status(500).json({ error: message });
      }
    }
  );

  const ALLOWED_SPONSOR_CATEGORIES = new Set([
    "general",
    "developer",
    "fintech",
    "telecom",
    "agritech",
    "logistics",
    "education",
  ]);

  const sanitizeSponsorTargetUrl = (raw: unknown): string | null => {
    if (typeof raw !== "string") return null;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length > 400) return null;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        return null;
      }
      if (parsed.username || parsed.password) {
        return null;
      }
      return parsed.toString();
    } catch {
      return null;
    }
  };

  const isValidAdsenseClientId = (val: string) =>
    val === "" || /^ca-pub-\d{10,20}$/.test(val);

  const isValidAdsenseSlotId = (val: string) =>
    val === "" || /^\d{6,16}$/.test(val);

  // Free Public Wuuri Tier: Privacy-Safe Contextual Sponsor & AdSense Match
  app.get(
    "/api/sponsors/match",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        let userPlan = "guest";
        let paidTokensBalance = 0;
        if (req.user?.uid) {
          const profile = await getUserByUid(req.user.uid);
          if (profile?.plan) userPlan = profile.plan;
          paidTokensBalance = Number(profile?.paidTokensBalance ?? 0);
        }
        const isPaidAdFree =
          userPlan === "growth" ||
          userPlan === "enterprise" ||
          paidTokensBalance > 0;
        if (isPaidAdFree) {
          res.json({
            isPaidAdFree: true,
            plan: userPlan,
            config: {
              directSponsorsEnabled: false,
              adsenseEnabled: false,
              adsenseClientId: "",
              adsenseSlotId: "",
            },
            sponsor: null,
          });
          return;
        }

        const rawCat = String(req.query.category || "general")
          .trim()
          .toLowerCase();
        const category = ALLOWED_SPONSOR_CATEGORIES.has(rawCat)
          ? rawCat
          : "general";
        const language = String(req.query.language || "all")
          .trim()
          .slice(0, 32);

        const config = await getMonetizationConfig();
        const sponsor = config.directSponsorsEnabled
          ? await matchActiveSponsor({ category, language })
          : null;

        res.json({
          isPaidAdFree: false,
          plan: userPlan,
          config: {
            directSponsorsEnabled: config.directSponsorsEnabled,
            adsenseEnabled:
              config.adsenseEnabled &&
              isValidAdsenseClientId(config.adsenseClientId) &&
              isValidAdsenseSlotId(config.adsenseSlotId) &&
              Boolean(config.adsenseClientId && config.adsenseSlotId),
            adsenseClientId: isValidAdsenseClientId(config.adsenseClientId)
              ? config.adsenseClientId
              : "",
            adsenseSlotId: isValidAdsenseSlotId(config.adsenseSlotId)
              ? config.adsenseSlotId
              : "",
          },
          sponsor,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load sponsor placement";
        res.status(500).json({ error: message });
      }
    }
  );

  // Rate-Limited Aggregate Impression / Click Counter (zero PII logged)
  app.post("/api/sponsors/track", async (req, res) => {
    try {
      const campaignId =
        typeof req.body?.campaignId === "string"
          ? req.body.campaignId.trim().slice(0, 80)
          : "";
      const event = req.body?.event;
      if (!campaignId || (event !== "impression" && event !== "click")) {
        res
          .status(400)
          .json({ error: "Valid campaignId and event ('impression' | 'click') required." });
        return;
      }
      const ip = getClientIp(req);
      const allowed = await checkSharedRateLimit(
        `sponsor:${event}:${ip}:${campaignId}`,
        25,
        60_000
      );
      if (!allowed.allowed) {
        res.status(429).json({ error: "Rate limit exceeded." });
        return;
      }
      const ok = await recordSponsorEvent(campaignId, event);
      res.json({ tracked: ok });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to track sponsor event";
      res.status(500).json({ error: message });
    }
  });

  // Founder-Only Sponsor Campaign & AdSense Config Manager
  app.get(
    "/api/admin/sponsors",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const [config, campaigns] = await Promise.all([
          getMonetizationConfig(),
          listAdminSponsorCampaigns(),
        ]);
        res.json({ config, campaigns });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load sponsor console";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/sponsors/config",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const directSponsorsEnabled = Boolean(req.body?.directSponsorsEnabled);
        const adsenseEnabled = Boolean(req.body?.adsenseEnabled);
        const adsenseClientId = String(req.body?.adsenseClientId || "").trim();
        const adsenseSlotId = String(req.body?.adsenseSlotId || "").trim();

        if (!isValidAdsenseClientId(adsenseClientId)) {
          res.status(400).json({
            error:
              "AdSense Client ID must match 'ca-pub-XXXXXXXXXXXXXXXX' (10–20 digits) or be empty.",
          });
          return;
        }
        if (!isValidAdsenseSlotId(adsenseSlotId)) {
          res.status(400).json({
            error: "AdSense Slot ID must be 6–16 digits or empty.",
          });
          return;
        }
        if (adsenseEnabled && (!adsenseClientId || !adsenseSlotId)) {
          res.status(400).json({
            error:
              "Provide both a valid AdSense Client ID and Slot ID before enabling Google AdSense.",
          });
          return;
        }

        const config = await updateMonetizationConfig({
          directSponsorsEnabled,
          adsenseEnabled,
          adsenseClientId,
          adsenseSlotId,
          updatedByEmail: req.user?.email || "founder@wurieai.com",
        });
        res.json({ config });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save ad settings";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/admin/sponsors",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const sponsorName = String(req.body?.sponsorName || "").trim();
        const headline = String(req.body?.headline || "").trim();
        const bodyText = String(req.body?.bodyText || "").trim();
        const ctaLabel =
          String(req.body?.ctaLabel || "Learn more").trim().slice(0, 32) ||
          "Learn more";
        const targetUrl = sanitizeSponsorTargetUrl(req.body?.targetUrl);
        const rawCat = String(req.body?.categoryTag || "general")
          .trim()
          .toLowerCase();
        const categoryTag = ALLOWED_SPONSOR_CATEGORIES.has(rawCat)
          ? rawCat
          : "general";
        const languageTag =
          String(req.body?.languageTag || "all").trim().slice(0, 32) || "all";
        const priority = Math.min(
          1000,
          Math.max(1, Number(req.body?.priority) || 10)
        );
        const active = req.body?.active !== false;

        if (sponsorName.length < 2 || sponsorName.length > 60) {
          res
            .status(400)
            .json({ error: "Sponsor name must be 2–60 characters." });
          return;
        }
        if (headline.length < 5 || headline.length > 120) {
          res.status(400).json({ error: "Headline must be 5–120 characters." });
          return;
        }
        if (bodyText.length < 10 || bodyText.length > 280) {
          res
            .status(400)
            .json({ error: "Description must be 10–280 characters." });
          return;
        }
        if (!targetUrl) {
          res.status(400).json({
            error: "Target URL must be a valid http:// or https:// URL.",
          });
          return;
        }

        const campaign = await createAdminSponsorCampaign({
          sponsorName,
          headline,
          bodyText,
          ctaLabel,
          targetUrl,
          categoryTag,
          languageTag,
          priority,
          active,
        });
        res.status(201).json({ campaign });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to create sponsor";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/sponsors/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        const patch: Parameters<typeof updateAdminSponsorCampaign>[1] = {};

        if (typeof req.body?.active === "boolean") {
          patch.active = req.body.active;
        }
        if (typeof req.body?.sponsorName === "string") {
          const val = req.body.sponsorName.trim();
          if (val.length < 2 || val.length > 60) {
            res.status(400).json({ error: "Sponsor name must be 2–60 characters." });
            return;
          }
          patch.sponsorName = val;
        }
        if (typeof req.body?.headline === "string") {
          const val = req.body.headline.trim();
          if (val.length < 5 || val.length > 120) {
            res.status(400).json({ error: "Headline must be 5–120 characters." });
            return;
          }
          patch.headline = val;
        }
        if (typeof req.body?.bodyText === "string") {
          const val = req.body.bodyText.trim();
          if (val.length < 10 || val.length > 280) {
            res.status(400).json({ error: "Description must be 10–280 characters." });
            return;
          }
          patch.bodyText = val;
        }
        if (typeof req.body?.targetUrl === "string") {
          const url = sanitizeSponsorTargetUrl(req.body.targetUrl);
          if (!url) {
            res.status(400).json({ error: "Invalid target URL." });
            return;
          }
          patch.targetUrl = url;
        }

        const updated = await updateAdminSponsorCampaign(id, patch);
        if (!updated) {
          res.status(404).json({ error: "Sponsor campaign not found." });
          return;
        }
        res.json({ campaign: updated });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to update sponsor";
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/admin/sponsors/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const ok = await deleteAdminSponsorCampaign(String(req.params.id));
        if (!ok) {
          res.status(404).json({ error: "Sponsor campaign not found." });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to delete sponsor";
        res.status(500).json({ error: message });
      }
    }
  );

  // Guinea Mobile Money (*144# / *146# USSD, CinetPay, PayCard & Orange Money WebPay)
  app.get(
    "/api/payments/orange-money/config",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const [config, orders] = await Promise.all([
          getMonetizationConfig(),
          req.user?.uid
            ? listUserPaymentOrders(req.user.uid)
            : Promise.resolve([]),
        ]);
        const providers = getPaymentProvidersStatus();
        res.json({
          packs: Object.values(ORANGE_MONEY_PACKS),
          merchantCode: config.orangeMerchantCode,
          merchantName: config.orangeMerchantName,
          webpayConfigured: providers.orangeWebpay,
          providers,
          orders,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load Guinea payment options";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/payments/orange-money/initiate",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const uid = req.user!.uid;
        const limit = await checkSharedRateLimit(
          `om-init:${uid}`,
          12,
          10 * 60_000
        );
        if (!limit.allowed) {
          res.status(429).json({
            error: "Too many payment attempts. Please wait a few minutes.",
          });
          return;
        }

        const rawPackId = String(req.body?.packId || "").trim();
        if (!(rawPackId in ORANGE_MONEY_PACKS)) {
          res.status(400).json({ error: "Invalid prepaid token pack." });
          return;
        }
        const packId = rawPackId as OrangeMoneyPack["id"];
        const pack = ORANGE_MONEY_PACKS[packId];

        const phoneCheck = validateGuineaOrangePhone(req.body?.phoneNumber);
        if (!phoneCheck.valid) {
          res.status(400).json({ error: phoneCheck.error });
          return;
        }

        const rawMethod = String(req.body?.preferredMethod || "auto").trim();
        const ALLOWED_METHODS = new Set<CheckoutChannelPreference>([
          "auto",
          "ussd_direct",
          "cinetpay",
          "paycard",
          "orange_webpay",
        ]);
        const preferredMethod: CheckoutChannelPreference = ALLOWED_METHODS.has(
          rawMethod as CheckoutChannelPreference
        )
          ? (rawMethod as CheckoutChannelPreference)
          : "auto";

        const orderRef = `WR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
        const rawHost = String(req.get("host") || "wurieai.com").trim();
        const safeHost = /^[a-zA-Z0-9.-]+(:[0-9]{1,5})?$/.test(rawHost)
          ? rawHost
          : "wurieai.com";
        const appBaseUrl =
          process.env.APP_URL?.trim() || `${req.protocol}://${safeHost}`;

        const checkout = await initiateGuineaCheckout({
          preferredMethod,
          orderRef,
          amountGnf: pack.amountGnf,
          packName: pack.name,
          phoneNormalized: phoneCheck.normalized,
          userEmail: req.user?.email || null,
          appBaseUrl,
        });

        const order = await createOrangeMoneyOrder({
          userUid: uid,
          packId,
          phoneNormalized: phoneCheck.normalized,
          phoneMasked: phoneCheck.masked,
          provider: checkout.provider,
          mode: checkout.mode,
          orderRef,
          payToken: checkout.payToken ?? null,
          notifToken: checkout.notifToken ?? null,
        });

        const config = await getMonetizationConfig();
        res.status(201).json({
          order,
          paymentUrl: checkout.paymentUrl ?? null,
          merchantCode: config.orangeMerchantCode,
          merchantName: config.orangeMerchantName,
          ussdMenuCode: "*144#",
          ussdConfirmCode: "*146#",
          ussdCode: "*146#",
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to initiate Guinea Mobile Money order";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/payments/orange-money/confirm-ussd",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orderId = String(req.body?.orderId || "").trim();
        const ussdReceiptRef = String(req.body?.ussdReceiptRef || "").trim();
        if (!orderId) {
          res.status(400).json({ error: "Order ID is required." });
          return;
        }
        if (!/^[A-Za-z0-9._-]{4,48}$/.test(ussdReceiptRef)) {
          res.status(400).json({
            error:
              "Enter the 4–48 character transaction ID from your Orange Money SMS receipt.",
          });
          return;
        }

        const updated = await submitUssdReceiptForOrder({
          orderId,
          userUid: req.user!.uid,
          ussdReceiptRef,
        });
        if (!updated) {
          res.status(404).json({
            error: "Pending payment order not found for your account.",
          });
          return;
        }
        res.json({ order: updated });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to submit USSD transaction reference";
        res.status(500).json({ error: message });
      }
    }
  );

  // Authenticated Server-to-Server Gateway Status Verification (CinetPay / PayCard)
  app.post(
    "/api/payments/verify-status",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orderRefOrId = String(
          req.body?.orderRef || req.body?.orderId || ""
        ).trim();
        if (!orderRefOrId) {
          res.status(400).json({ error: "orderRef or orderId is required." });
          return;
        }
        const row = await getPaymentOrderRowForUser(
          orderRefOrId,
          req.user!.uid
        );
        if (!row) {
          res.status(404).json({ error: "Order not found for your account." });
          return;
        }
        if (row.status === "paid") {
          const orders = await listUserPaymentOrders(req.user!.uid);
          const match = orders.find((o) => o.id === row.id);
          res.json({ verified: true, alreadyPaid: true, order: match ?? null });
          return;
        }

        if (row.provider === "cinetpay_gnf" || row.mode === "cinetpay") {
          const check = await verifyCinetPayTransaction({
            orderRef: row.orderRef,
            expectedAmountGnf: row.amountGnf,
          });
          if (!check.verified) {
            res.json({ verified: false, gatewayStatus: check.status });
            return;
          }
          const settled = await settlePaymentOrderAtomically({
            orderId: row.id,
            reviewedByEmail: "cinetpay-verified-api",
          });
          res.json({
            verified: true,
            alreadyPaid: settled?.alreadyPaid ?? false,
            order: settled?.order ?? null,
          });
          return;
        }

        if (row.provider === "paycard_gnf" || row.mode === "paycard") {
          const check = await verifyPayCardTransaction({
            operationRef: row.payToken || row.orderRef,
            expectedAmountGnf: row.amountGnf,
          });
          if (!check.verified) {
            res.json({ verified: false, gatewayStatus: check.status });
            return;
          }
          const settled = await settlePaymentOrderAtomically({
            orderId: row.id,
            reviewedByEmail: "paycard-verified-api",
          });
          res.json({
            verified: true,
            alreadyPaid: settled?.alreadyPaid ?? false,
            order: settled?.order ?? null,
          });
          return;
        }

        res.json({
          verified: false,
          gatewayStatus: row.status,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Status verification failed";
        res.status(500).json({ error: message });
      }
    }
  );

  // Cryptographically Authenticated Orange Money WebPay Webhook (Atomic Settlement)
  app.post("/api/payments/orange-money/webhook", async (req, res) => {
    try {
      const status = String(req.body?.status || "").trim().toUpperCase();
      const orderRef = String(req.body?.order_id || "").trim();
      const notifToken =
        typeof req.body?.notif_token === "string"
          ? req.body.notif_token.trim()
          : "";

      if (!orderRef || !notifToken) {
        res.status(400).json({ error: "order_id and notif_token required." });
        return;
      }

      if (status !== "SUCCESS") {
        res.status(200).json({ received: true, settled: false, status });
        return;
      }

      const settled = await settlePaymentOrderAtomically({
        orderRef,
        notifToken,
        reviewedByEmail: "orange-webpay-webhook",
      });
      if (!settled) {
        res.status(404).json({ error: "Order not found." });
        return;
      }
      res.json({
        received: true,
        settled: true,
        alreadyPaid: settled.alreadyPaid,
        orderRef: settled.order.orderRef,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "INVALID_WEBHOOK_TOKEN" || msg === "WEBHOOK_TOKEN_MISSING") {
        res.status(401).json({ error: "Invalid Orange Money webhook token." });
        return;
      }
      res.status(500).json({ error: "Failed to process payment webhook." });
    }
  });

  // CinetPay Guinea Webhook (HMAC X-TOKEN check + Authoritative Server-to-Server v2/payment/check)
  app.post(
    "/api/payments/cinetpay/webhook",
    express.urlencoded({ extended: false, limit: "64kb" }),
    async (req, res) => {
      try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const orderRef = String(
          body.cpm_trans_id || body.transaction_id || ""
        ).trim();
        if (!orderRef) {
          res.status(400).json({ error: "cpm_trans_id required." });
          return;
        }

        const headerToken = req.header("x-token") || req.header("X-TOKEN");
        if (!verifyCinetPayHmacSignature(body, headerToken)) {
          res.status(401).json({ error: "Invalid CinetPay HMAC signature." });
          return;
        }

        const existing = await getPaymentOrderRowByRef(orderRef);
        if (!existing) {
          res.status(404).json({ error: "Order not found." });
          return;
        }

        const check = await verifyCinetPayTransaction({
          orderRef: existing.orderRef,
          expectedAmountGnf: existing.amountGnf,
        });
        if (!check.verified) {
          res.status(200).json({
            received: true,
            settled: false,
            gatewayStatus: check.status,
          });
          return;
        }

        const settled = await settlePaymentOrderAtomically({
          orderId: existing.id,
          reviewedByEmail: "cinetpay-webhook-verified",
        });
        res.json({
          received: true,
          settled: true,
          alreadyPaid: settled?.alreadyPaid ?? false,
          orderRef: existing.orderRef,
        });
      } catch {
        res.status(500).json({ error: "Failed to process CinetPay webhook." });
      }
    }
  );

  // PayCard Guinea Webhook & Callback (Never trusts query/body alone; verifies /status server-side)
  app.post(
    "/api/payments/paycard/webhook",
    express.urlencoded({ extended: false, limit: "64kb" }),
    async (req, res) => {
      try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const orderRef = String(
          body.reference || body.order_ref || req.query.order_ref || ""
        ).trim();
        if (!orderRef) {
          res.status(400).json({ error: "reference required." });
          return;
        }

        const existing = await getPaymentOrderRowByRef(orderRef);
        if (!existing) {
          res.status(404).json({ error: "Order not found." });
          return;
        }

        const check = await verifyPayCardTransaction({
          operationRef: existing.payToken || existing.orderRef,
          expectedAmountGnf: existing.amountGnf,
        });
        if (!check.verified) {
          res.status(200).json({
            received: true,
            settled: false,
            gatewayStatus: check.status,
          });
          return;
        }

        const settled = await settlePaymentOrderAtomically({
          orderId: existing.id,
          reviewedByEmail: "paycard-webhook-verified",
        });
        res.json({
          received: true,
          settled: true,
          alreadyPaid: settled?.alreadyPaid ?? false,
          orderRef: existing.orderRef,
        });
      } catch {
        res.status(500).json({ error: "Failed to process PayCard webhook." });
      }
    }
  );

  app.get("/api/payments/paycard/callback", async (req, res) => {
    const orderRef = String(
      req.query.order_ref || req.query.reference || ""
    ).trim();
    if (orderRef) {
      try {
        const existing = await getPaymentOrderRowByRef(orderRef);
        if (existing && existing.status !== "paid") {
          const check = await verifyPayCardTransaction({
            operationRef: existing.payToken || existing.orderRef,
            expectedAmountGnf: existing.amountGnf,
          });
          if (check.verified) {
            await settlePaymentOrderAtomically({
              orderId: existing.id,
              reviewedByEmail: "paycard-callback-verified",
            });
          }
        }
      } catch {
        // redirect back safely even if gateway status check is transient
      }
    }
    const safeRef = encodeURIComponent(orderRef.slice(0, 32));
    res.redirect(
      `/platform?tab=pricing${safeRef ? `&paycard_order=${safeRef}` : ""}#orange-money`
    );
  });

  // Founder-Only Guinea Payment Reconciliation & Merchant Settings
  app.get(
    "/api/admin/payments",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const [config, orders] = await Promise.all([
          getMonetizationConfig(),
          listAdminPaymentOrders(),
        ]);
        const providers = getPaymentProvidersStatus();
        res.json({
          orders,
          merchantCode: config.orangeMerchantCode,
          merchantName: config.orangeMerchantName,
          webpayConfigured: providers.orangeWebpay,
          providers,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load Guinea payment orders";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/payments/merchant",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const merchantCode = String(req.body?.merchantCode || "")
          .trim()
          .replace(/[^0-9+*#A-Za-z -]/g, "")
          .slice(0, 32);
        const merchantName =
          String(req.body?.merchantName || "WurieGroup SAS")
            .trim()
            .slice(0, 60) || "WurieGroup SAS";

        const current = await getMonetizationConfig();
        const updated = await updateMonetizationConfig({
          directSponsorsEnabled: current.directSponsorsEnabled,
          adsenseEnabled: current.adsenseEnabled,
          adsenseClientId: current.adsenseClientId,
          adsenseSlotId: current.adsenseSlotId,
          orangeMerchantCode: merchantCode,
          orangeMerchantName: merchantName,
          updatedByEmail: req.user?.email || "founder@wurieai.com",
        });
        res.json({
          merchantCode: updated.orangeMerchantCode,
          merchantName: updated.orangeMerchantName,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to save Orange Money merchant settings";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/admin/payments/:id/approve",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const result = await settlePaymentOrderAtomically({
          orderId: String(req.params.id),
          reviewedByEmail: req.user?.email || "founder@wurieai.com",
        });
        if (!result) {
          res.status(404).json({ error: "Payment order not found." });
          return;
        }
        res.json({
          order: result.order,
          alreadyPaid: result.alreadyPaid,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to settle Orange Money order";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/admin/payments/:id/reject",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const order = await rejectPaymentOrderAdmin({
          orderId: String(req.params.id),
          reviewedByEmail: req.user?.email || "founder@wurieai.com",
        });
        if (!order) {
          res.status(404).json({
            error: "Unpaid payment order not found.",
          });
          return;
        }
        res.json({ order });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to reject Orange Money order";
        res.status(500).json({ error: message });
      }
    }
  );

  // Organizations & Multi-Seat Team Workspaces
  app.get("/api/orgs", requireAuth, async (req: AuthRequest, res) => {
    try {
      const orgs = await listUserOrganizations(req.user!.uid, req.user?.email);
      res.json({ orgs });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load organizations";
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/orgs", requireAuth, async (req: AuthRequest, res) => {
    try {
      const cleanName =
        typeof req.body?.name === "string" ? req.body.name.trim() : "";
      if (cleanName.length < 2 || cleanName.length > 80) {
        res.status(400).json({
          error: "Organization name must be between 2 and 80 characters.",
        });
        return;
      }
      const org = await createOrganization({
        userUid: req.user!.uid,
        userEmail: req.user?.email || `${req.user!.uid}@wurieai.com`,
        name: cleanName,
      });
      res.status(201).json({ org });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create organization";
      res.status(500).json({ error: message });
    }
  });

  app.post(
    "/api/orgs/:id/members",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orgId = String(req.params.id);
        const cleanEmail =
          typeof req.body?.email === "string"
            ? req.body.email.trim().toLowerCase()
            : "";
        const rawRole = String(req.body?.role || "member").trim();
        if (
          !cleanEmail ||
          cleanEmail.length > 200 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {
          res.status(400).json({ error: "Enter a valid teammate email address." });
          return;
        }
        if (
          rawRole !== "admin" &&
          rawRole !== "operator" &&
          rawRole !== "member"
        ) {
          res
            .status(400)
            .json({ error: "Role must be 'admin', 'operator', or 'member'." });
          return;
        }
        const result = await inviteOrganizationMember({
          orgId,
          actorUid: req.user!.uid,
          email: cleanEmail,
          role: rawRole,
        });
        if (!result.ok) {
          res.status(result.status).json({ error: result.error });
          return;
        }
        res.status(201).json({ member: result.member });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to invite member";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/orgs/:id/members/:memberId",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orgId = String(req.params.id);
        const memberId = String(req.params.memberId);
        const rawRole = String(req.body?.role || "").trim();
        if (
          rawRole !== "admin" &&
          rawRole !== "operator" &&
          rawRole !== "member"
        ) {
          res
            .status(400)
            .json({ error: "Role must be 'admin', 'operator', or 'member'." });
          return;
        }
        const result = await updateOrganizationMemberRole({
          orgId,
          memberId,
          actorUid: req.user!.uid,
          role: rawRole,
        });
        if (!result.ok) {
          res.status(result.status).json({ error: result.error });
          return;
        }
        res.json({ member: result.member });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to update member role";
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/orgs/:id/members/:memberId",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orgId = String(req.params.id);
        const memberId = String(req.params.memberId);
        const result = await removeOrganizationMember({
          orgId,
          memberId,
          actorUid: req.user!.uid,
        });
        if (!result.ok) {
          res.status(result.status).json({ error: result.error });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to remove member";
        res.status(500).json({ error: message });
      }
    }
  );

  // Autonomous Scheduled Multi-Agent Runs
  app.get(
    "/api/agents/schedules",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const schedules = await listUserAgentSchedules(req.user!.uid);
        res.json({ schedules });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load agent schedules";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/agents/schedules",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const cleanName =
          typeof req.body?.name === "string" ? req.body.name.trim() : "";
        const cleanGoal =
          typeof req.body?.goal === "string" ? req.body.goal.trim() : "";
        const cleanLang =
          typeof req.body?.language === "string" && req.body.language.trim()
            ? req.body.language.trim().slice(0, 40)
            : "Auto";
        const cadence = String(req.body?.cadence || "daily").trim();
        const runHourNum = Number(req.body?.runHourUtc ?? 8);
        const orgId =
          typeof req.body?.orgId === "string" && req.body.orgId.trim()
            ? req.body.orgId.trim()
            : null;

        if (cleanName.length < 2 || cleanName.length > 80) {
          res.status(400).json({
            error: "Schedule name must be between 2 and 80 characters.",
          });
          return;
        }
        if (cleanGoal.length < 8 || cleanGoal.length > 1500) {
          res.status(400).json({
            error: "Agent goal must be between 8 and 1,500 characters.",
          });
          return;
        }
        if (
          cadence !== "hourly" &&
          cadence !== "daily" &&
          cadence !== "weekly"
        ) {
          res.status(400).json({
            error: "Cadence must be 'hourly', 'daily', or 'weekly'.",
          });
          return;
        }
        if (
          !Number.isInteger(runHourNum) ||
          runHourNum < 0 ||
          runHourNum > 23
        ) {
          res.status(400).json({
            error: "Run hour (UTC) must be an integer between 0 and 23.",
          });
          return;
        }

        if (orgId) {
          const userOrgs = await listUserOrganizations(
            req.user!.uid,
            req.user?.email
          );
          if (!userOrgs.some((o) => o.id === orgId)) {
            res.status(403).json({
              error: "You do not have access to the selected organization.",
            });
            return;
          }
        }

        const schedule = await createUserAgentSchedule({
          userUid: req.user!.uid,
          orgId,
          name: cleanName,
          goal: cleanGoal,
          language: cleanLang,
          cadence,
          runHourUtc: runHourNum,
          deliverWhatsapp: Boolean(req.body?.deliverWhatsapp),
          deliverWebhook: req.body?.deliverWebhook !== false,
          useWebSearch: req.body?.useWebSearch !== false,
        });
        res.status(201).json({ schedule });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to create agent schedule";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/agents/schedules/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        if (typeof req.body?.enabled !== "boolean") {
          res.status(400).json({ error: "Boolean 'enabled' field required." });
          return;
        }
        const updated = await updateUserAgentSchedule(id, req.user!.uid, {
          enabled: req.body.enabled,
        });
        if (!updated) {
          res.status(404).json({ error: "Schedule not found." });
          return;
        }
        res.json({ schedule: updated });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to update agent schedule";
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/agents/schedules/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        const deleted = await deleteUserAgentSchedule(id, req.user!.uid);
        if (!deleted) {
          res.status(404).json({ error: "Schedule not found." });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to delete agent schedule";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/agents/schedules/:id/run",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        const sched = await getUserAgentScheduleById(id, req.user!.uid);
        if (!sched) {
          res.status(404).json({ error: "Schedule not found." });
          return;
        }
        const execution = await executeAgentSchedule(sched);
        res.json({ execution });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to execute agent schedule";
        res.status(502).json({ error: message });
      }
    }
  );

  app.post(
    "/api/pilot-requests",
    pilotWriteRateLimiter,
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const { fullName, organization, email, focus, deployment, notes } =
          req.body ?? {};
        const cleanName = typeof fullName === "string" ? fullName.trim() : "";
        const cleanOrg =
          typeof organization === "string" ? organization.trim() : "";
        const cleanEmail = typeof email === "string" ? email.trim() : "";
        const cleanFocus =
          typeof focus === "string" && focus.trim()
            ? focus.trim()
            : "Wurie Token Factory (Developer API)";
        const cleanDeployment =
          typeof deployment === "string" && deployment.trim()
            ? deployment.trim()
            : "Cloud Sovereign API";
        const cleanNotes = typeof notes === "string" ? notes.trim() : "";

        if (!cleanName || !cleanOrg || !cleanEmail) {
          res.status(400).json({
            error: "Full name, organization, and work email are required.",
          });
          return;
        }
        if (
          cleanName.length > 120 ||
          cleanOrg.length > 160 ||
          cleanEmail.length > 200 ||
          cleanFocus.length > 120 ||
          cleanDeployment.length > 120 ||
          cleanNotes.length > 2000
        ) {
          res.status(400).json({
            error: "One or more fields exceed the allowed character limit.",
          });
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          res.status(400).json({ error: "Invalid email address format." });
          return;
        }

        const created = await createPilotRequest({
          userUid: req.user?.uid ?? null,
          fullName: cleanName,
          organization: cleanOrg,
          email: cleanEmail,
          focus: cleanFocus,
          deployment: cleanDeployment,
          notes: cleanNotes,
        });
        res.status(201).json({ request: created });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save pilot request";
        res.status(500).json({ error: message });
      }
    }
  );

  // Authenticated Developer Token Factory API Keys
  app.get("/api/keys", requireAuth, async (req: AuthRequest, res) => {
    try {
      const keys = await listUserApiKeys(req.user!.uid);
      res.json({ keys });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load API keys";
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/keys", requireAuth, async (req: AuthRequest, res) => {
    try {
      const activeCount = await countUserActiveApiKeys(req.user!.uid);
      if (activeCount >= 10) {
        res.status(400).json({
          error:
            "Maximum of 10 active API keys reached. Revoke an unused key first.",
        });
        return;
      }
      const rawLabel =
        typeof req.body?.label === "string" ? req.body.label.trim() : "";
      const safeLabel = (rawLabel || "Production Key").slice(0, 64);
      const created = await createUserApiKey(
        req.user!.uid,
        safeLabel,
        req.body?.scopes
      );
      res.status(201).json(created);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to generate API key";
      res.status(500).json({ error: message });
    }
  });

  app.delete("/api/keys/:id", requireAuth, async (req: AuthRequest, res) => {
    try {
      const revoked = await revokeUserApiKey(
        String(req.params.id),
        req.user!.uid
      );
      res.json({ revoked });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to revoke API key";
      res.status(500).json({ error: message });
    }
  });

  // Authenticated Developer Usage & Latency Telemetry
  app.get("/api/usage", requireAuth, async (req: AuthRequest, res) => {
    try {
      const summary = await getUserUsageSummary(req.user!.uid);
      res.json(summary);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load usage summary";
      res.status(500).json({ error: message });
    }
  });

  // Authenticated Wuuri Chat Sessions & WurieDoc History
  app.get(
    "/api/playground/sessions",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const [sessions, extractions] = await Promise.all([
          listUserChatSessions(req.user!.uid),
          listUserDocExtractions(req.user!.uid),
        ]);
        res.json({ sessions, extractions });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load chat history";
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/playground/sessions/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const deleted = await deleteUserChatSession(
          String(req.params.id),
          req.user!.uid
        );
        res.json({ deleted });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to delete session";
        res.status(500).json({ error: message });
      }
    }
  );

  // Meta WhatsApp Cloud API Webhook Verification & Signed Event Receiver
  app.get("/api/webhooks/whatsapp", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (
      verifyWhatsappChallenge(mode, token) &&
      typeof challenge === "string"
    ) {
      res.status(200).type("text/plain").send(challenge);
      return;
    }
    res.sendStatus(403);
  });

  app.post("/api/webhooks/whatsapp", async (req, res) => {
    const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody;
    const signatureHeader = req.header("x-hub-signature-256");

    if (!verifyWhatsappSignature(rawBody, signatureHeader)) {
      res.status(401).json({ error: "Invalid WhatsApp webhook signature." });
      return;
    }

    // Keep Cloud Run request-based CPU active for normal inference while
    // guaranteeing Meta receives a timely 200 OK within webhook limits.
    try {
      await Promise.race([
        processInboundWhatsappPayload(req.body),
        new Promise<void>((resolve) => setTimeout(resolve, 11_000)),
      ]);
    } catch (err) {
      console.error("[WhatsApp Webhook Error]", err);
    }

    if (!res.headersSent) {
      res.status(200).type("text/plain").send("EVENT_RECEIVED");
    }
  });

  // Authenticated Platform WhatsApp Channel Management
  app.get("/api/whatsapp/status", requireAuth, async (req: AuthRequest, res) => {
    try {
      const config = getWhatsappConfigStatus();
      const userStatus = await getUserWhatsappStatus(req.user!.uid);
      const baseOrigin =
        process.env.APP_URL?.trim().replace(/\/$/, "") ||
        `${req.protocol}://${req.get("host")}`;

      res.json({
        config,
        webhookUrl: `${baseOrigin}/api/webhooks/whatsapp`,
        ...userStatus,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to load WhatsApp channel status";
      res.status(500).json({ error: message });
    }
  });

  app.post(
    "/api/whatsapp/link-code",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const pairing = await createWhatsappPairingCode(req.user!.uid);
        res.status(201).json(pairing);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to generate WhatsApp pairing code";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/whatsapp/preferences",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const { syncToWeb, voiceRepliesEnabled } = req.body ?? {};
        if (
          syncToWeb !== undefined &&
          typeof syncToWeb !== "boolean"
        ) {
          res.status(400).json({ error: "syncToWeb must be a boolean." });
          return;
        }
        if (
          voiceRepliesEnabled !== undefined &&
          typeof voiceRepliesEnabled !== "boolean"
        ) {
          res
            .status(400)
            .json({ error: "voiceRepliesEnabled must be a boolean." });
          return;
        }
        const updated = await updateWhatsappPreferences(req.user!.uid, {
          syncToWeb,
          voiceRepliesEnabled,
        });
        if (!updated) {
          res.status(404).json({ error: "No linked WhatsApp device found." });
          return;
        }
        res.json({
          link: {
            waPhoneMasked: updated.waPhoneMasked,
            syncToWeb: updated.syncToWeb,
            voiceRepliesEnabled: updated.voiceRepliesEnabled,
          },
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to update WhatsApp preferences";
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/whatsapp/link",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const unlinked = await unlinkWhatsappAccount(req.user!.uid);
        res.json({ unlinked });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to unlink WhatsApp";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/whatsapp/simulate",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const cleanPrompt =
          typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
        if (!cleanPrompt) {
          res.status(400).json({ error: "Message text is required." });
          return;
        }
        if (cleanPrompt.length > 2000) {
          res.status(400).json({
            error: "Preview message cannot exceed 2,000 characters.",
          });
          return;
        }
        const result = await simulateWhatsappTurn({
          userUid: req.user!.uid,
          prompt: cleanPrompt,
        });
        res.json(result);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "WhatsApp preview simulation failed";
        res.status(502).json({ error: message });
      }
    }
  );

  // Community Voice & Dialect Flywheel
  const ALLOWED_CONTRIB_LANGUAGES = new Set([
    "Pular",
    "Susu",
    "Maninka",
    "Krio",
    "French",
    "English",
    "Code-Switched",
  ]);

  app.get(
    "/api/community/contributions",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const now = Date.now();
        if (!req.user?.uid && anonCommunityCache && anonCommunityCache.expiresAt > now) {
          res.json(anonCommunityCache.payload);
          return;
        }
        const summary = await getLanguageContributionsSummary(
          req.user?.uid ?? null
        );
        if (!req.user?.uid) {
          anonCommunityCache = { expiresAt: now + 20_000, payload: summary };
        }
        res.json(summary);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load community language stats";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/community/contributions",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const {
          language,
          sourceText,
          correctedText,
          contextNotes = "",
          audioBase64,
          audioMimeType,
        } = req.body ?? {};

        const cleanLang = typeof language === "string" ? language.trim() : "";
        if (!ALLOWED_CONTRIB_LANGUAGES.has(cleanLang)) {
          res.status(400).json({
            error:
              "Language must be one of Pular, Susu, Maninka, Krio, French, English, or Code-Switched.",
          });
          return;
        }

        const cleanSource =
          typeof sourceText === "string" ? sourceText.trim() : "";
        const cleanCorrected =
          typeof correctedText === "string" ? correctedText.trim() : "";
        const cleanNotes =
          typeof contextNotes === "string" ? contextNotes.trim() : "";

        if (!cleanSource || !cleanCorrected) {
          res.status(400).json({
            error: "Both source phrase and native translation are required.",
          });
          return;
        }
        if (
          cleanSource.length > 1000 ||
          cleanCorrected.length > 1000 ||
          cleanNotes.length > 400
        ) {
          res.status(400).json({
            error: "Contribution text exceeds maximum character limits.",
          });
          return;
        }

        let validAudioBase64: string | null = null;
        let validAudioMime: string | null = null;
        if (audioBase64) {
          const cleanMime = normalizeMimeType(audioMimeType || "audio/webm");
          if (!ALLOWED_AUDIO_MIMES.has(cleanMime)) {
            res.status(400).json({ error: "Unsupported voice recording format." });
            return;
          }
          if (!isReasonableBase64(audioBase64, 1_500_000)) {
            res.status(400).json({
              error: "Voice contribution exceeds 1 MB limit.",
            });
            return;
          }
          validAudioBase64 = audioBase64;
          validAudioMime = cleanMime;
        }

        const rewardLimit = await checkSharedRateLimit(
          `contrib:day:${req.user!.uid}`,
          24 * 60 * 60 * 1000,
          5
        );
        const tokensAwarded = rewardLimit.allowed
          ? validAudioBase64
            ? 5000
            : 2500
          : 0;

        const created = await createLanguageContribution({
          userUid: req.user!.uid,
          language: cleanLang,
          sourceText: cleanSource,
          correctedText: cleanCorrected,
          contextNotes: cleanNotes,
          audioBase64: validAudioBase64,
          audioMimeType: validAudioMime,
          tokensAwarded,
        });
        anonCommunityCache = null;

        const quota = await getUserMonthlyQuotaStatus(req.user!.uid);
        res.status(201).json({
          contribution: created,
          tokensAwarded,
          dailyRewardCapReached: !rewardLimit.allowed,
          quota,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to save language contribution";
        res.status(500).json({ error: message });
      }
    }
  );

  // Community Dialect Peer-Review Queue (Authenticated, Anti-Self-Vote, PII-Stripped)
  app.get(
    "/api/community/review-queue",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const langFilter =
          typeof req.query.language === "string" ? req.query.language : undefined;
        const queue = await listCommunityReviewQueue(req.user!.uid, langFilter);
        res.json({ queue });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load peer review queue";
        res.status(500).json({ error: message });
      }
    }
  );

  app.get(
    "/api/community/contributions/:id/audio",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const audio = await getCommunityContributionAudio(String(req.params.id));
        if (!audio) {
          res.status(404).json({ error: "Contribution audio not available." });
          return;
        }
        res.json(audio);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load contribution audio";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/community/contributions/:id/review",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const contributionId = String(req.params.id);
        const vote = String(req.body?.vote || "").trim();
        const note = typeof req.body?.note === "string" ? req.body.note.trim() : "";

        if (vote !== "accurate" && vote !== "needs_fix") {
          res
            .status(400)
            .json({ error: "Vote must be 'accurate' or 'needs_fix'." });
          return;
        }
        if (note.length > 300) {
          res.status(400).json({ error: "Review note cannot exceed 300 characters." });
          return;
        }

        const rewardLimit = await checkSharedRateLimit(
          `review:day:${req.user!.uid}`,
          24 * 60 * 60 * 1000,
          12
        );
        const rewardTokens = rewardLimit.allowed ? 750 : 0;

        const updated = await submitDialectReviewVote({
          contributionId,
          reviewerUid: req.user!.uid,
          vote,
          note,
          rewardTokens,
        });

        res.json({
          review: updated,
          tokensAwarded: rewardTokens,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Review failed";
        if (msg === "CONTRIBUTION_NOT_FOUND") {
          res.status(404).json({ error: "Contribution not found." });
          return;
        }
        if (msg === "SELF_VOTE_FORBIDDEN") {
          res.status(403).json({
            error: "Contributors cannot vote on their own phrase submissions.",
          });
          return;
        }
        if (msg === "ALREADY_REVIEWED") {
          res.status(409).json({
            error: "You have already reviewed this dialect contribution.",
          });
          return;
        }
        res.status(500).json({ error: msg });
      }
    }
  );

  // Knowledge Bases (Workspace RAG) — Strict Ownership Isolation
  app.get(
    "/api/knowledge-bases",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const knowledgeBases = await listUserKnowledgeBases(req.user!.uid);
        res.json({ knowledgeBases });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load knowledge bases";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/knowledge-bases",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const name =
          typeof req.body?.name === "string" ? req.body.name.trim() : "";
        const description =
          typeof req.body?.description === "string"
            ? req.body.description.trim()
            : "";
        if (name.length < 2 || name.length > 80) {
          res.status(400).json({
            error: "Knowledge base name must be between 2 and 80 characters.",
          });
          return;
        }
        if (description.length > 300) {
          res.status(400).json({
            error: "Description cannot exceed 300 characters.",
          });
          return;
        }
        const kb = await createKnowledgeBase({
          userUid: req.user!.uid,
          name,
          description,
        });
        res.status(201).json({ knowledgeBase: kb });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to create knowledge base";
        if (message === "KNOWLEDGE_BASE_LIMIT_REACHED") {
          res.status(400).json({
            error: "Maximum of 12 knowledge bases reached per workspace.",
          });
          return;
        }
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/knowledge-bases/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const deleted = await deleteKnowledgeBase(
          String(req.params.id),
          req.user!.uid
        );
        if (!deleted) {
          res.status(404).json({ error: "Knowledge base not found." });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to delete knowledge base";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/knowledge-bases/:id/documents",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const kbId = String(req.params.id);
        const rawTitle =
          typeof req.body?.title === "string" ? req.body.title.trim() : "";
        const rawText =
          typeof req.body?.text === "string" ? req.body.text.trim() : "";
        const fileAttachment = req.body?.fileAttachment;

        let finalText = rawText;
        let finalMime = "text/plain";
        let finalTitle = rawTitle;

        if (fileAttachment?.base64Data && fileAttachment?.mimeType) {
          const cleanMime = normalizeMimeType(fileAttachment.mimeType);
          if (!ALLOWED_ATTACHMENT_MIMES.has(cleanMime)) {
            res.status(400).json({
              error: `Unsupported file type '${cleanMime || "unknown"}'. Allowed: PDF, PNG, JPG, WebP, TXT, MD, CSV, JSON.`,
            });
            return;
          }
          if (!isReasonableBase64(fileAttachment.base64Data, 8_400_000)) {
            res.status(400).json({
              error: "Uploaded file payload is invalid or exceeds 6 MB.",
            });
            return;
          }
          finalMime = cleanMime;
          if (!finalTitle) {
            finalTitle = String(fileAttachment.name || "Uploaded Document").slice(
              0,
              120
            );
          }

          if (
            cleanMime.startsWith("text/") ||
            cleanMime === "application/json"
          ) {
            finalText = Buffer.from(fileAttachment.base64Data, "base64")
              .toString("utf8")
              .trim();
          } else {
            const extracted = await extractStructuredDocument({
              rawText: rawText || undefined,
              documentHint: `Extract complete readable text & operational facts from ${finalTitle}`,
              fileAttachment: {
                name: finalTitle,
                mimeType: cleanMime,
                base64Data: fileAttachment.base64Data,
              },
            });
            finalText = JSON.stringify(extracted.extractedJson, null, 2);
          }
        }

        if (!finalTitle) finalTitle = "Untitled Knowledge Document";
        if (finalTitle.length > 120) {
          res.status(400).json({ error: "Document title max 120 characters." });
          return;
        }
        if (!finalText || finalText.length < 10) {
          res.status(400).json({
            error: "Provide at least 10 characters of document content or upload a file.",
          });
          return;
        }
        if (finalText.length > 150_000) {
          res.status(400).json({
            error: "Document content exceeds 150,000 character indexing cap.",
          });
          return;
        }

        const doc = await addKnowledgeDocumentWithChunks({
          kbId,
          userUid: req.user!.uid,
          title: finalTitle,
          mimeType: finalMime,
          text: finalText,
        });
        res.status(201).json({ document: doc });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to index document";
        if (message === "KNOWLEDGE_BASE_NOT_FOUND") {
          res.status(404).json({ error: "Knowledge base not found." });
          return;
        }
        if (message === "DOCUMENT_LIMIT_REACHED") {
          res.status(400).json({
            error: "Maximum of 25 documents reached in this knowledge base.",
          });
          return;
        }
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/knowledge-bases/:id/documents/:docId",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const deleted = await deleteKnowledgeDocument(
          String(req.params.id),
          String(req.params.docId),
          req.user!.uid
        );
        if (!deleted) {
          res.status(404).json({ error: "Document not found." });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to delete document";
        res.status(500).json({ error: message });
      }
    }
  );

  // Shareable Public Agent Links Management (Owner Authenticated)
  app.get(
    "/api/agents/public-links",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const links = await listUserPublicAgentLinks(req.user!.uid);
        res.json({ links });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load public agent links";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/agents/public-links",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const workflowId =
          typeof req.body?.workflowId === "string"
            ? req.body.workflowId.trim()
            : "";
        const title =
          typeof req.body?.title === "string" ? req.body.title.trim() : "";
        const welcomeMessage =
          typeof req.body?.welcomeMessage === "string"
            ? req.body.welcomeMessage.trim()
            : "Ask our autonomous intake desk in English, French, Pular, Susu, or Maninka.";
        const accentColor =
          typeof req.body?.accentColor === "string"
            ? req.body.accentColor.trim()
            : "#1E3A8A";
        const knowledgeBaseId =
          typeof req.body?.knowledgeBaseId === "string" &&
          req.body.knowledgeBaseId.trim()
            ? req.body.knowledgeBaseId.trim()
            : null;
        const enabled = req.body?.enabled !== false;

        const ALLOWED_WIDGET_LANGS = new Set([
          "Auto",
          "English",
          "French",
          "Pular",
          "Susu",
          "Maninka",
          "Krio",
        ]);
        const rawLangs = Array.isArray(req.body?.allowedLanguages)
          ? req.body.allowedLanguages
          : ["Auto", "English", "French", "Pular", "Susu", "Maninka"];
        const allowedLanguages = rawLangs
          .map((l: unknown) => String(l).trim())
          .filter((l: string) => ALLOWED_WIDGET_LANGS.has(l));
        if (allowedLanguages.length === 0) allowedLanguages.push("Auto");

        if (!workflowId) {
          res.status(400).json({ error: "Select a workflow to publish." });
          return;
        }
        if (title.length < 2 || title.length > 80) {
          res.status(400).json({
            error: "Public assistant title must be between 2 and 80 characters.",
          });
          return;
        }
        if (welcomeMessage.length < 4 || welcomeMessage.length > 300) {
          res.status(400).json({
            error: "Welcome message must be between 4 and 300 characters.",
          });
          return;
        }
        if (!/^#[0-9a-fA-F]{6}$/.test(accentColor)) {
          res.status(400).json({
            error: "Accent color must be a valid 6-digit hex color.",
          });
          return;
        }

        const link = await upsertPublicAgentLink({
          userUid: req.user!.uid,
          workflowId,
          title,
          welcomeMessage,
          allowedLanguages,
          accentColor,
          knowledgeBaseId,
          enabled,
        });
        res.status(201).json({ link });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save public agent link";
        if (message === "WORKFLOW_NOT_FOUND") {
          res.status(404).json({ error: "Workflow not found in your account." });
          return;
        }
        if (message === "KNOWLEDGE_BASE_NOT_FOUND") {
          res.status(404).json({
            error: "Selected knowledge base not found in your account.",
          });
          return;
        }
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/agents/public-links/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const deleted = await deletePublicAgentLink(
          String(req.params.id),
          req.user!.uid
        );
        if (!deleted) {
          res.status(404).json({ error: "Public agent link not found." });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to remove public link";
        res.status(500).json({ error: message });
      }
    }
  );

  // Public Agent Intake & Embeddable Widget Endpoints (Strictly Rate-Limited & Secret-Free)
  app.get("/api/public/agents/:slug", async (req, res) => {
    try {
      const clientIp = getClientIp(req);
      const getLimit = checkSlidingWindowLimit(`pubagent:get:${clientIp}`, 60_000, 60);
      res.setHeader("X-RateLimit-Remaining", String(getLimit.remaining));
      if (!getLimit.allowed) {
        res.setHeader("Retry-After", String(getLimit.retryAfterSeconds));
        res.status(429).json({ error: "Too many public agent lookups. Please retry shortly." });
        return;
      }

      const slug = String(req.params.slug || "").trim();
      if (!/^[a-z0-9-]{4,64}$/.test(slug)) {
        res.status(404).json({ error: "Agent link not found." });
        return;
      }
      const agent = await getPublicAgentConfigBySlug(slug);
      if (!agent) {
        res.status(404).json({
          error: "This public agent link is unavailable or paused.",
        });
        return;
      }
      res.json({ agent });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load public agent";
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/public/agents/:slug/chat", async (req, res) => {
    try {
      const slug = String(req.params.slug || "").trim();
      if (!/^[a-z0-9-]{4,64}$/.test(slug)) {
        res.status(404).json({ error: "Agent link not found." });
        return;
      }

      const clientIp = getClientIp(req);
      const ipLimit = await checkSharedRateLimit(
        `pubagent:ip:${clientIp}`,
        60_000,
        10
      );
      res.setHeader("X-RateLimit-Remaining", String(ipLimit.remaining));
      if (!ipLimit.allowed) {
        res.setHeader("Retry-After", String(ipLimit.retryAfterSeconds));
        res.status(429).json({
          error: "Too many requests from this network. Please wait a minute.",
        });
        return;
      }

      const slugLimit = await checkSharedRateLimit(
        `pubagent:slug:${slug}`,
        60 * 60 * 1000,
        120
      );
      if (!slugLimit.allowed) {
        res.setHeader("Retry-After", String(slugLimit.retryAfterSeconds));
        res.status(429).json({
          error: "This public agent has reached its hourly intake limit.",
        });
        return;
      }

      const cleanMessage =
        typeof req.body?.message === "string"
          ? req.body.message.replace(/[<>]/g, "").trim()
          : "";
      if (!cleanMessage || cleanMessage.length > 1500) {
        res.status(400).json({
          error: "Message must be between 1 and 1,500 characters.",
        });
        return;
      }

      const runtime = await getPublicAgentRuntimeBySlug(slug);
      if (!runtime) {
        res.status(404).json({
          error: "This public agent link is unavailable or paused.",
        });
        return;
      }

      const ownerQuota = await getUserMonthlyQuotaStatus(
        runtime.workflow.userUid
      );
      if (ownerQuota.quotaState === "Limit Reached") {
        res.status(429).json({
          error: "Owner workspace monthly token quota reached.",
        });
        return;
      }

      const allowedLangs = runtime.link.allowedLanguages
        .split(",")
        .map((l) => l.trim())
        .filter(Boolean);
      const requestedLang =
        typeof req.body?.language === "string" ? req.body.language.trim() : "Auto";
      const safeLanguage = allowedLangs.includes(requestedLang)
        ? requestedLang
        : allowedLangs[0] || "Auto";

      const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
      const sanitizedHistory = rawHistory
        .filter(
          (m: { role?: unknown; content?: unknown }) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
        .slice(-8)
        .map((m: { role: "user" | "assistant"; content: string }) => ({
          role: m.role,
          content: m.content.slice(0, 1500),
        }));

      let knowledgeContext: KnowledgePassageInput[] | undefined;
      if (runtime.link.knowledgeBaseId) {
        try {
          knowledgeContext = await searchKnowledgeChunksForUser({
            kbId: runtime.link.knowledgeBaseId,
            ownerUid: runtime.workflow.userUid,
            query: cleanMessage,
            limit: 4,
          });
        } catch {
          knowledgeContext = undefined;
        }
      }

      const result = await runWuuriMultiAgent({
        goal: cleanMessage,
        languageHint: safeLanguage,
        channel: "web",
        userUid: runtime.workflow.userUid,
        useWebSearch: false,
        knowledgeContext,
        history: sanitizedHistory,
      });

      void incrementPublicAgentLinkRuns(runtime.link.id);
      void recordApiUsage({
        userUid: runtime.workflow.userUid,
        apiKeyId: null,
        endpoint: `/public/agents/${slug}`,
        modelId: "wuuri-multi-agent",
        authMode: "public_widget",
        statusCode: 200,
        latencyMs: result.totalLatencyMs,
        promptTokens: result.promptTokens,
        completionTokens: result.completionTokens,
      });

      res.json({
        reply: result.fullText,
        detectedLanguage: result.detectedLanguage,
        steps: result.steps.map((s) => ({
          agent: s.agent,
          role: s.role,
          status: s.status,
          latencyMs: s.latencyMs,
        })),
        latencyMs: result.totalLatencyMs,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Public agent execution failed";
      res.status(502).json({ error: message });
    }
  });

  // Wuuri Multi-Agent Workflows & Run History
  app.get(
    "/api/agents/workflows",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const [workflows, runs] = await Promise.all([
          listUserAgentWorkflows(req.user!.uid),
          listUserAgentRuns(req.user!.uid),
        ]);
        res.json({ workflows, runs });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load agent workflows";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/agents/workflows",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const {
          name,
          triggerChannel = "all",
          webhookUrl = "",
          autoCanvasReport = true,
        } = req.body ?? {};
        const cleanName = typeof name === "string" ? name.trim() : "";
        if (!cleanName || cleanName.length > 80) {
          res.status(400).json({
            error: "Workflow name is required (up to 80 characters).",
          });
          return;
        }
        const channel =
          triggerChannel === "web" || triggerChannel === "whatsapp"
            ? triggerChannel
            : "all";

        let safeWebhookUrl: string | null = null;
        if (typeof webhookUrl === "string" && webhookUrl.trim()) {
          const check = await validateOutboundWebhookUrl(webhookUrl);
          if (!check.valid) {
            res.status(400).json({ error: check.reason });
            return;
          }
          safeWebhookUrl = check.url;
        }

        const existing = await listUserAgentWorkflows(req.user!.uid);
        if (existing.length >= 10) {
          res.status(400).json({
            error: "Maximum of 10 workflows reached. Delete an unused one first.",
          });
          return;
        }

        const created = await createUserAgentWorkflow({
          userUid: req.user!.uid,
          name: cleanName,
          triggerChannel: channel,
          webhookUrl: safeWebhookUrl,
          autoCanvasReport: Boolean(autoCanvasReport),
        });
        res.status(201).json(created);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to create agent workflow";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/agents/workflows/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const { enabled, autoCanvasReport, triggerChannel } = req.body ?? {};
        const updated = await updateUserAgentWorkflow(
          String(req.params.id),
          req.user!.uid,
          {
            enabled: typeof enabled === "boolean" ? enabled : undefined,
            autoCanvasReport:
              typeof autoCanvasReport === "boolean"
                ? autoCanvasReport
                : undefined,
            triggerChannel:
              triggerChannel === "all" ||
              triggerChannel === "web" ||
              triggerChannel === "whatsapp"
                ? triggerChannel
                : undefined,
          }
        );
        if (!updated) {
          res.status(404).json({ error: "Workflow not found." });
          return;
        }
        res.json({ workflow: updated });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to update agent workflow";
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/agents/workflows/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const deleted = await deleteUserAgentWorkflow(
          String(req.params.id),
          req.user!.uid
        );
        res.json({ deleted });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to delete agent workflow";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/agents/run",
    resolveApiCaller,
    requireApiScope("chat"),
    async (req: AuthRequest, res) => {
      try {
        const {
          goal,
          language = "Auto",
          useWebSearch = false,
          knowledgeBaseId,
        } = req.body ?? {};
        const cleanGoal = typeof goal === "string" ? goal.trim() : "";
        if (!cleanGoal) {
          res.status(400).json({ error: "Workflow goal is required." });
          return;
        }
        if (cleanGoal.length > 6000) {
          res.status(400).json({ error: "Workflow goal exceeds 6,000 chars." });
          return;
        }

        const ownerUid = req.user?.uid ?? req.apiKeyRecord?.userUid ?? null;
        let knowledgeContext: KnowledgePassageInput[] | undefined;
        if (typeof knowledgeBaseId === "string" && knowledgeBaseId.trim()) {
          if (!ownerUid) {
            res.status(401).json({
              error: "Authentication required to query a knowledge base.",
            });
            return;
          }
          try {
            knowledgeContext = await searchKnowledgeChunksForUser({
              kbId: knowledgeBaseId.trim(),
              ownerUid,
              query: cleanGoal,
              limit: 5,
            });
          } catch (kbErr) {
            const kbMsg = kbErr instanceof Error ? kbErr.message : "";
            if (kbMsg === "KNOWLEDGE_BASE_ACCESS_DENIED") {
              res.status(403).json({
                error: "Knowledge base not found or belongs to another workspace.",
              });
              return;
            }
            throw kbErr;
          }
        }

        const result = await runWuuriMultiAgent({
          goal: cleanGoal,
          languageHint: String(language),
          channel: "web",
          userUid: ownerUid,
          useWebSearch: Boolean(useWebSearch),
          knowledgeContext,
        });

        void recordApiUsage({
          userUid: ownerUid,
          apiKeyId: req.apiKeyRecord?.id ?? null,
          endpoint: "/agents/run",
          modelId: "wuuri-multi-agent",
          authMode: req.authMode ?? "web_sandbox",
          statusCode: 200,
          latencyMs: result.totalLatencyMs,
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
        });

        res.json(result);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Multi-agent execution failed.";
        res.status(502).json({ error: message });
      }
    }
  );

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

      let resolvedPrompt =
        typeof prompt === "string" ? prompt.trim() : "";
      let resolvedHistory: Array<{ role: "user" | "assistant"; content: string }> =
        Array.isArray(history) ? history : [];

      const isOpenAiPayload =
        !resolvedPrompt && Array.isArray(openAiMessages) && openAiMessages.length > 0;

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
        res.status(400).json({ error: "Prompt text or messages array is required." });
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
        .slice(-20)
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
            error: "Attachment payload is invalid or exceeds 6 MB binary limit.",
          });
          return;
        }
        validatedAttachments.push({
          name: String(att?.name || "attachment").slice(0, 120),
          mimeType: mime,
          base64Data: att.base64Data,
        });
      }

      const ownerUid =
        req.user?.uid ?? req.apiKeyRecord?.userUid ?? null;
      const apiKeyId = req.apiKeyRecord?.id ?? null;

      let knowledgeContext: KnowledgePassageInput[] | undefined;
      if (typeof body.knowledgeBaseId === "string" && body.knowledgeBaseId.trim()) {
        if (!ownerUid) {
          res.status(401).json({
            error: "Sign in or provide an API key to query a workspace Knowledge Base.",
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
              error: "Knowledge base not found or belongs to another workspace.",
            });
            return;
          }
          throw kbErr;
        }
      }

      const cleanLanguage = String(language || "Auto");
      const resolvedOutputScript = normalizeOutputScript(body.outputScript);

      const dialectLookupLangs = new Set([
        "pular",
        "susu",
        "maninka",
        "krio",
        "code-switched",
      ]);
      const promptHasWestAfricanCue =
        dialectLookupLangs.has(cleanLanguage.toLowerCase()) ||
        (cleanLanguage.toLowerCase() === "auto" &&
          /([ɓɗƴŋ\u{1E900}-\u{1E95F}\u{07C0}-\u{07FF}]|pular|fulfulde|susu|sosso|maninka|malinke|krio|adlam|n'ko|diallo|conakry|labé|kankan)/iu.test(
            resolvedPrompt
          ));

      let dialectContext: DialectExampleInput[] = [];
      if (promptHasWestAfricanCue) {
        try {
          dialectContext = await getVerifiedDialectExamples({
            language: cleanLanguage,
            queryText: resolvedPrompt,
            limit: 5,
          });
        } catch {
          dialectContext = [];
        }
      }

      // Standard non-streaming OpenAI-compatible JSON mode (for cURL / SDK calls with stream: false)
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
        if (dialectContext.length > 0 && !isOpenAiPayload) {
          safeWrite(
            `data: ${JSON.stringify({
              type: "dialect_grounding",
              count: dialectContext.length,
              languages: Array.from(new Set(dialectContext.map((d) => d.language))),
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
            history: sanitizedHistory,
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

          let savedSession = undefined;
          if (ownerUid) {
            savedSession = await upsertUserChatExchange({
              sessionId: String(sessionId).slice(0, 80),
              userUid: ownerUid,
              language: agentOut.detectedLanguage.slice(0, 40),
              modelId: "wuuri-multi-agent",
              userPrompt: resolvedPrompt,
              assistantReply: agentOut.fullText,
              model: "wuuri-multi-agent",
              latencyMs: agentOut.totalLatencyMs,
              tokensUsed: agentOut.promptTokens + agentOut.completionTokens,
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

        const {
          fullText,
          latencyMs,
          model,
          promptTokens,
          completionTokens,
          sources,
        } = await streamWurieChat({
          prompt: resolvedPrompt,
          language: cleanLanguage,
          modelId: resolvedModelId,
          outputScript: resolvedOutputScript,
          useWebSearch: Boolean(useWebSearch),
          attachments: validatedAttachments,
          knowledgeContext,
          dialectContext,
          history: sanitizedHistory,
          signal: streamAbort.signal,
          onChunk: (chunkText) => {
            if (isOpenAiPayload) {
              safeWrite(
                `data: ${JSON.stringify({
                  id: `chatcmpl-${Date.now()}`,
                  object: "chat.completion.chunk",
                  model: resolvedModelId,
                  choices: [
                    { index: 0, delta: { content: chunkText }, finish_reason: null },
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

        let savedSession = undefined;
        if (ownerUid) {
          savedSession = await upsertUserChatExchange({
            sessionId: String(sessionId).slice(0, 80),
            userUid: ownerUid,
            language: cleanLanguage.slice(0, 40),
            modelId: model,
            userPrompt: resolvedPrompt,
            assistantReply: fullText,
            model,
            latencyMs,
            tokensUsed: promptTokens + completionTokens,
          });
        }

        if (sources.length > 0) {
          safeWrite(
            `data: ${JSON.stringify({
              type: "sources",
              sources,
            })}\n\n`
          );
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

  // West African Script Transliteration API (Latin <-> Adlam <-> N'Ko)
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
            error: "Text for script transliteration must be between 1 and 4,000 characters.",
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

        const out = await transliterateWestAfricanScript({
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
        const { base64Audio, mimeType = "audio/webm", languageHint } =
          req.body ?? {};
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

  // Audio & Dubbing Studio Endpoint (Transcribe, Translate, Subtitle & Synthesize)
  const ALLOWED_DUB_LANGUAGES = new Set([
    "English",
    "French",
    "Pular",
    "Susu",
    "Maninka",
    "Krio",
    "Arabic",
    "Wolof",
  ]);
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

  // Live Document Extraction Endpoint (WurieDoc — supports text + image/PDF scans)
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

        const {
          extractedJson,
          latencyMs,
          promptTokens,
          completionTokens,
        } = await extractStructuredDocument({
          rawText: cleanText || undefined,
          documentHint: documentHint
            ? String(documentHint).slice(0, 200)
            : undefined,
          fileAttachment: validatedFile,
        });

        const ownerUid =
          req.user?.uid ?? req.apiKeyRecord?.userUid ?? null;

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
            title: String(title || validatedFile?.name || "Custom Document").slice(
              0,
              160
            ),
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

  // AI Search & Crawler Discovery Files (always served directly with clean headers)
  const publicDir = path.resolve(process.cwd(), "public");
  app.get("/llms.txt", (_req, res) => {
    const filePath = path.join(publicDir, "llms.txt");
    if (fs.existsSync(filePath)) {
      res.type("text/plain; charset=utf-8").sendFile(filePath);
    } else {
      res.status(404).type("text/plain").send("Not found");
    }
  });
  app.get("/robots.txt", (_req, res) => {
    const filePath = path.join(publicDir, "robots.txt");
    if (fs.existsSync(filePath)) {
      res.type("text/plain; charset=utf-8").sendFile(filePath);
    } else {
      res.status(404).type("text/plain").send("Not found");
    }
  });
  app.get("/sitemap.xml", (_req, res) => {
    const filePath = path.join(publicDir, "sitemap.xml");
    if (fs.existsSync(filePath)) {
      res.type("application/xml; charset=utf-8").sendFile(filePath);
    } else {
      res.status(404).type("text/plain").send("Not found");
    }
  });

  // Dev Vite Middleware vs Production Static Assets
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    // Serve a clean WebSocket-free @vite/client shim so Cloud Run iframe previews
    // never fail trying to open wss://<host>:24678 when HMR is disabled.
    app.get("/@vite/client", (_req, res) => {
      res.type("application/javascript");
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    accept() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
    data: {}
  };
}
export function injectQuery(url) { return url; }
export class ErrorOverlay extends HTMLElement {}
if (typeof customElements !== "undefined" && !customElements.get("vite-error-overlay")) {
  customElements.define("vite-error-overlay", ErrorOverlay);
}
`);
    });

    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`WurieAI full-stack server running on http://0.0.0.0:${port}`);
    startAgentScheduler();
  });
}

startServer().catch((err) => {
  console.error("Failed to start WurieAI server:", err);
  process.exit(1);
});
