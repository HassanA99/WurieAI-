import express from "express";
import {
  ALLOWED_AUDIO_MIMES,
  ALLOWED_CONTRIB_LANGUAGES,
  isReasonableBase64,
  normalizeMimeType,
} from "../utils/validation.ts";
import {
  ALLOWED_PILOT_STATUSES,
  checkSharedRateLimit,
  createLanguageContribution,
  createPilotRequest,
  exportApprovedDialectDataset,
  getAdminContributionAudio,
  getAdminPlatformOverview,
  getCommunityContributionAudio,
  getLanguageContributionsSummary,
  getPublicPilotPipelineSummary,
  getUserMonthlyQuotaStatus,
  listAdminLanguageContributions,
  listAllPilotRequestsForAdmin,
  listCommunityReviewQueue,
  listUserOwnPilotRequests,
  type PilotStatus,
  submitDialectReviewVote,
  updateAdminContributionStatus,
  updatePilotRequestAdmin,
} from "../../src/db/repository.ts";
import {
  type AuthRequest,
  optionalFirebaseUser,
  pilotWriteRateLimiter,
  requireAdmin,
  requireAuth,
} from "../../src/middleware/auth.ts";

export function registerAdminAndCommunityRoutes(app: express.Express): void {
  let anonCommunityCache: {
    expiresAt: number;
    payload: Record<string, unknown>;
  } | null = null;

  // Privacy-Hardened Pilot Summary & Submission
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
            : "Managed Cloud API";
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

  // Operator-Only Pilot Triage & Founder Command Console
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
        const allowedStatuses = new Set([
          "all",
          "verified",
          "approved",
          "flagged",
        ]);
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
          res
            .status(404)
            .json({ error: "Audio clip not found for this entry." });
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

  // Community Voice & Dialect Flywheel
  app.get(
    "/api/community/contributions",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const now = Date.now();
        if (
          !req.user?.uid &&
          anonCommunityCache &&
          anonCommunityCache.expiresAt > now
        ) {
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
              "Language must be one of Standard Fula, Susu, Maninka, Krio, French, English, or Code-Switched.",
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
            res
              .status(400)
              .json({ error: "Unsupported voice recording format." });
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

  app.get(
    "/api/community/review-queue",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const langFilter =
          typeof req.query.language === "string"
            ? req.query.language
            : undefined;
        const queue = await listCommunityReviewQueue(req.user!.uid, langFilter);
        res.json({ queue });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load peer review queue";
        res.status(500).json({ error: message });
      }
    }
  );

  app.get(
    "/api/community/contributions/:id/audio",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const audio = await getCommunityContributionAudio(
          String(req.params.id)
        );
        if (!audio) {
          res.status(404).json({ error: "Contribution audio not available." });
          return;
        }
        res.json(audio);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load contribution audio";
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
        const note =
          typeof req.body?.note === "string" ? req.body.note.trim() : "";

        if (vote !== "accurate" && vote !== "needs_fix") {
          res
            .status(400)
            .json({ error: "Vote must be 'accurate' or 'needs_fix'." });
          return;
        }
        if (note.length > 300) {
          res
            .status(400)
            .json({ error: "Review note cannot exceed 300 characters." });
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
}
