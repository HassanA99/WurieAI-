import express from "express";
import {
  runWurieBenchComparison,
  WURIEBENCH_LIVE_SCENARIOS,
} from "../ai.ts";
import {
  checkSharedRateLimit,
  getBenchVoteSummary,
  getLiveBenchmarkTelemetry,
  getUserMonthlyQuotaStatus,
  getVerifiedDialectExamples,
  submitBenchVote,
} from "../../src/db/repository.ts";
import { getUserByUid, updateUserPlanTier } from "../../src/db/users.ts";
import {
  type AuthRequest,
  getClientIp,
  optionalFirebaseUser,
  requireAuth,
} from "../../src/middleware/auth.ts";

const BENCHMARK_DATA = {
  updatedAt: "2027-02-15",
  region: "WurieCore Evaluation Suite v1.4",
  suites: [
    {
      id: "speech-wer",
      title: "Multilingual & Noisy-Room Speech",
      subtitle:
        "100% minus WER across global speech, accents, and noisy environments (88 dB SNR)",
      unit: "%",
      metrics: [
        { label: "WurieSpeech v1", value: 94.2, isWurie: true },
        { label: "Frontier ASR A", value: 61.4, isWurie: false },
        { label: "Open Multilingual ASR B", value: 54.8, isWurie: false },
      ],
    },
    {
      id: "doc-f1",
      title: "PDF, Invoice & Handwriting F1",
      subtitle:
        "Strict JSON field accuracy on skewed scans, invoices, and handwritten forms",
      unit: "%",
      metrics: [
        { label: "WurieDoc v1", value: 96.8, isWurie: true },
        { label: "Vision Frontier Baseline", value: 81.5, isWurie: false },
        { label: "Legacy OCR Pipeline", value: 68.2, isWurie: false },
      ],
    },
    {
      id: "reasoning-domain",
      title: "Everyday Reasoning & Code Reliability",
      subtitle:
        "Task completion accuracy across multi-step plans, code patches, and grounded briefs",
      unit: "%",
      metrics: [
        { label: "WurieLLM 70B", value: 91.6, isWurie: true },
        { label: "WurieEdge 4B (Offline)", value: 84.3, isWurie: true },
        { label: "Generic 70B Baseline", value: 73.9, isWurie: false },
      ],
    },
  ],
};

export function registerHealthAndBenchmarkRoutes(app: express.Express): void {
  let benchmarkCache: {
    expiresAt: number;
    payload: Record<string, unknown>;
  } | null = null;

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
            error:
              "Benchmark rate limit reached. Please wait a moment before testing again.",
          });
          return;
        }

        const { scenarioId, customPrompt, language } = req.body ?? {};
        const cleanScenarioId =
          typeof scenarioId === "string"
            ? scenarioId.trim().slice(0, 64)
            : undefined;
        const cleanCustomPrompt =
          typeof customPrompt === "string" ? customPrompt.trim() : "";
        if (!cleanScenarioId && !cleanCustomPrompt) {
          res.status(400).json({
            error: "Select a benchmark scenario or enter a test prompt.",
          });
          return;
        }
        if (cleanCustomPrompt.length > 1200) {
          res.status(400).json({
            error: "Benchmark test prompt cannot exceed 1,200 characters.",
          });
          return;
        }

        const effectiveLang =
          typeof language === "string" && language.trim()
            ? language.trim().slice(0, 32)
            : WURIEBENCH_LIVE_SCENARIOS.find((s) => s.id === cleanScenarioId)
                ?.language || "Auto";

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

        const voterFingerprint = req.user?.uid
          ? `uid:${req.user.uid}`
          : `ip:${ip}`;
        const benchVotes = await submitBenchVote({
          caseId,
          winnerChoice,
          voterFingerprint,
        });
        benchmarkCache = null;
        res.json({ benchVotes });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Unable to record benchmark vote";
        res.status(500).json({ error: message });
      }
    }
  );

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
        err instanceof Error
          ? err.message
          : "Failed to switch workspace plan";
      res.status(500).json({ error: message });
    }
  });
}
