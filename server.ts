import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import {
  runWuuriMultiAgent,
  validateOutboundWebhookUrl,
} from "./server/agents.ts";
import {
  extractStructuredDocument,
  streamWurieChat,
  synthesizeWurieSpeech,
  transcribeWurieAudio,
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
  ALLOWED_PILOT_STATUSES,
  checkSharedRateLimit,
  countUserActiveApiKeys,
  createLanguageContribution,
  createOrganization,
  createPilotRequest,
  createUserAgentSchedule,
  createUserAgentWorkflow,
  createUserApiKey,
  createWhatsappPairingCode,
  deleteUserAgentSchedule,
  deleteUserAgentWorkflow,
  deleteUserChatSession,
  exportApprovedDialectDataset,
  getAdminContributionAudio,
  getAdminPlatformOverview,
  getLanguageContributionsSummary,
  getLiveBenchmarkTelemetry,
  getPublicPilotPipelineSummary,
  getUserAgentScheduleById,
  getUserMonthlyQuotaStatus,
  getUserUsageSummary,
  getUserWhatsappStatus,
  inviteOrganizationMember,
  listAdminLanguageContributions,
  listAllPilotRequestsForAdmin,
  listUserAgentRuns,
  listUserAgentSchedules,
  listUserAgentWorkflows,
  listUserApiKeys,
  listUserChatSessions,
  listUserDocExtractions,
  listUserOrganizations,
  listUserOwnPilotRequests,
  type PilotStatus,
  recordApiUsage,
  removeOrganizationMember,
  revokeUserApiKey,
  saveDocExtraction,
  unlinkWhatsappAccount,
  updateAdminContributionStatus,
  updateOrganizationMemberRole,
  updatePilotRequestAdmin,
  updateUserAgentSchedule,
  updateUserAgentWorkflow,
  updateWhatsappPreferences,
  upsertUserChatExchange,
} from "./src/db/repository.ts";
import { getUserByUid, updateUserPlanTier } from "./src/db/users.ts";
import {
  type AuthRequest,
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
  updatedAt: "2026-11-15",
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
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com https://*.run.app",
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
    "/api/v1/documents/extract",
    "/api/community/contributions",
    "/api/agents/run",
  ]);
  app.use((req, res, next) => {
    if (req.path === "/api/webhooks/whatsapp") {
      return whatsappJsonParser(req, res, next);
    }
    return (MULTIMODAL_ROUTES.has(req.path)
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

  // Evaluation Benchmarks + Live Cloud SQL Route Telemetry
  app.get("/api/benchmarks", async (_req, res) => {
    try {
      const liveTelemetry = await getLiveBenchmarkTelemetry();
      res.json({
        ...BENCHMARK_DATA,
        liveTelemetry,
        customWorkers: {
          sttConfigured: Boolean(process.env.WURIE_CUSTOM_STT_URL),
          ttsConfigured: Boolean(process.env.WURIE_CUSTOM_TTS_URL),
          llmConfigured: Boolean(process.env.WURIE_CUSTOM_LLM_URL),
        },
      });
    } catch {
      res.json(BENCHMARK_DATA);
    }
  });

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
        const summary = await getLanguageContributionsSummary(
          req.user?.uid ?? null
        );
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
        const { goal, language = "Auto", useWebSearch = false } = req.body ?? {};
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
        const result = await runWuuriMultiAgent({
          goal: cleanGoal,
          languageHint: String(language),
          channel: "web",
          userUid: ownerUid,
          useWebSearch: Boolean(useWebSearch),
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

      // Standard non-streaming OpenAI-compatible JSON mode (for cURL / SDK calls with stream: false)
      if (isOpenAiPayload && stream === false) {
        try {
          const result = await streamWurieChat({
            prompt: resolvedPrompt,
            language: String(language),
            modelId: resolvedModelId,
            useWebSearch: Boolean(useWebSearch),
            attachments: validatedAttachments,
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
        if (Boolean(agentMode) && !isOpenAiPayload) {
          const agentOut = await runWuuriMultiAgent({
            goal: resolvedPrompt,
            languageHint: String(language),
            channel: "web",
            userUid: ownerUid,
            useWebSearch: Boolean(useWebSearch),
            attachments: validatedAttachments,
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
          language: String(language),
          modelId: resolvedModelId,
          useWebSearch: Boolean(useWebSearch),
          attachments: validatedAttachments,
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
            language: String(language).slice(0, 40),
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

  // Dev Vite Middleware vs Production Static Assets
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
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
