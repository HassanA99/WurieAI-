import express from "express";
import {
  draftProEscalationBrief,
  testStandardFulaTranslation,
} from "../ai.ts";
import { sanitizeSponsorTargetUrl } from "../utils/validation.ts";
import { getVerifiedDialectExamples } from "../../src/db/repository.ts";
import {
  applyAsVettedProfessional,
  createOrUpdateLocalTruthEntry,
  createProEscalation,
  createTruthUpdateProposal,
  getUserPreferences,
  getUserProfessionalApplication,
  isUserDialectExpert,
  listDialectExpertsForAdmin,
  listLocalTruthEntries,
  listPendingTruthProposalsForQueue,
  listProEscalations,
  listTruthUpdateProposals,
  listVerifiedProfessionals,
  PRO_SPECIALTIES,
  setUserDialectExpertStatus,
  stampExpertSignOffOnContribution,
  SUPPORTED_COUNTRIES,
  TRUTH_CATEGORIES,
  updateProEscalationAdmin,
  updateProfessionalVerificationAdmin,
  updateUserPreferences,
  voteTruthUpdateProposal,
} from "../../src/db/groundedRepository.ts";
import {
  type AuthRequest,
  optionalFirebaseUser,
  requireAdmin,
  requireAuth,
} from "../../src/middleware/auth.ts";

const COUNTRY_SET = new Set<string>(SUPPORTED_COUNTRIES);
const CATEGORY_SET = new Set<string>(TRUTH_CATEGORIES);
const SPECIALTY_SET = new Set<string>(PRO_SPECIALTIES);

export function registerGroundedRoutes(app: express.Express): void {
  // ── User Preferences / Settings ───────────────────────────────────────
  app.get(
    "/api/user/preferences",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const prefs = await getUserPreferences(req.user!.uid);
        if (!prefs) {
          res.status(404).json({ error: "User profile not found." });
          return;
        }
        const proApplication = await getUserProfessionalApplication(req.user!.uid);
        res.json({ preferences: prefs, proApplication });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to load preferences.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.patch(
    "/api/user/preferences",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body ?? {};
        const uiLanguage =
          body.uiLanguage === "fr"
            ? "fr"
            : body.uiLanguage === "en"
            ? "en"
            : undefined;
        const defaultCountry =
          typeof body.defaultCountry === "string" &&
          COUNTRY_SET.has(body.defaultCountry.trim())
            ? body.defaultCountry.trim()
            : undefined;
        const defaultChatLanguage =
          typeof body.defaultChatLanguage === "string"
            ? body.defaultChatLanguage.trim().slice(0, 48)
            : undefined;
        const defaultScript =
          body.defaultScript === "Adlam" ||
          body.defaultScript === "N'Ko" ||
          body.defaultScript === "Latin"
            ? body.defaultScript
            : undefined;
        const displayName =
          typeof body.displayName === "string"
            ? body.displayName.trim().slice(0, 80)
            : undefined;
        const voiceRepliesEnabled =
          typeof body.voiceRepliesEnabled === "boolean"
            ? body.voiceRepliesEnabled
            : undefined;

        const updated = await updateUserPreferences(req.user!.uid, {
          displayName,
          uiLanguage,
          defaultCountry,
          defaultChatLanguage,
          defaultScript,
          voiceRepliesEnabled,
        });
        res.json({ preferences: updated });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to update preferences.";
        res.status(500).json({ error: msg });
      }
    }
  );

  // ── Grounded Local Truth Packs & Proposals ────────────────────────────
  app.get("/api/local-truth", async (req, res) => {
    try {
      const country =
        typeof req.query.country === "string" ? req.query.country.trim() : "All";
      const category =
        typeof req.query.category === "string"
          ? req.query.category.trim()
          : "all";
      const search =
        typeof req.query.search === "string" ? req.query.search.trim() : "";

      const entries = await listLocalTruthEntries({
        country: COUNTRY_SET.has(country) ? country : "All",
        category: CATEGORY_SET.has(category) ? category : "all",
        search,
      });
      res.json({ entries });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load local truth packs.";
      res.status(500).json({ error: msg });
    }
  });

  app.get(
    "/api/local-truth/proposals/queue",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const queue = await listPendingTruthProposalsForQueue(req.user!.uid);
        res.json({ queue });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to load update proposals queue.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post(
    "/api/local-truth/proposals",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body ?? {};
        const country = String(body.country || "").trim();
        const category = String(body.category || "").trim();
        const title = String(body.title || "").trim();
        const proposedSummary = String(body.proposedSummary || "").trim();
        const sourceName =
          String(body.sourceName || "Community Field Report").trim() ||
          "Community Field Report";
        const rawUrl = String(body.sourceUrl || "").trim();
        const safeUrl = rawUrl ? sanitizeSponsorTargetUrl(rawUrl) : "";

        if (!COUNTRY_SET.has(country) || country === "All") {
          res.status(400).json({ error: "Select a valid target country." });
          return;
        }
        if (!CATEGORY_SET.has(category)) {
          res.status(400).json({ error: "Select a valid reference category." });
          return;
        }
        if (title.length < 4 || title.length > 160) {
          res.status(400).json({ error: "Title must be 4 to 160 characters." });
          return;
        }
        if (proposedSummary.length < 10 || proposedSummary.length > 1500) {
          res
            .status(400)
            .json({ error: "Summary must be 10 to 1,500 characters." });
          return;
        }
        if (rawUrl && !safeUrl) {
          res.status(400).json({ error: "Source URL must use http or https." });
          return;
        }

        const metrics = Array.isArray(body.metrics)
          ? body.metrics
              .slice(0, 5)
              .map((m: { label?: unknown; value?: unknown }) => ({
                label: String(m?.label || "").trim().slice(0, 60),
                value: String(m?.value || "").trim().slice(0, 80),
              }))
              .filter((m: { label: string; value: string }) => m.label && m.value)
          : [];

        const proposal = await createTruthUpdateProposal({
          entryId: typeof body.entryId === "string" ? body.entryId : null,
          country,
          category,
          title,
          proposedSummary,
          proposedMetrics: metrics,
          sourceName: sourceName.slice(0, 120),
          sourceUrl: safeUrl || "",
          proposerUid: req.user!.uid,
        });
        res.status(201).json({ proposal });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to submit update.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post(
    "/api/local-truth/proposals/:id/review",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const vote = String(req.body?.vote || "").trim();
        if (vote !== "accurate" && vote !== "needs_fix") {
          res
            .status(400)
            .json({ error: "Vote must be 'accurate' or 'needs_fix'." });
          return;
        }
        const isExpert = await isUserDialectExpert(req.user!.uid);
        const proposal = await voteTruthUpdateProposal({
          proposalId: String(req.params.id),
          reviewerUid: req.user!.uid,
          reviewerEmail: req.user!.email,
          isAdminOrExpert: isExpert,
          vote,
          note:
            typeof req.body?.note === "string" ? req.body.note.slice(0, 300) : "",
        });
        res.json({ proposal, expertAutoPromoted: isExpert && vote === "accurate" });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Review failed.";
        if (msg === "PROPOSAL_NOT_FOUND") {
          res.status(404).json({ error: "Proposal not found." });
          return;
        }
        if (msg === "SELF_VOTE_FORBIDDEN") {
          res
            .status(403)
            .json({ error: "You cannot review your own proposed update." });
          return;
        }
        if (msg === "ALREADY_REVIEWED") {
          res.status(409).json({ error: "Already reviewed this update." });
          return;
        }
        res.status(500).json({ error: msg });
      }
    }
  );

  // ── Vetted Professionals Directory & Onboarding ───────────────────────
  app.get("/api/professionals", async (req, res) => {
    try {
      const country =
        typeof req.query.country === "string" ? req.query.country.trim() : "All";
      const specialty =
        typeof req.query.specialty === "string"
          ? req.query.specialty.trim()
          : "All";
      const search =
        typeof req.query.search === "string" ? req.query.search.trim() : "";

      const professionals = await listVerifiedProfessionals({
        country: COUNTRY_SET.has(country) ? country : "All",
        specialty:
          specialty === "All" || SPECIALTY_SET.has(specialty) ? specialty : "All",
        search,
      });
      res.json({ professionals });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load directory.";
      res.status(500).json({ error: msg });
    }
  });

  app.get(
    "/api/professionals/my-application",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const application = await getUserProfessionalApplication(req.user!.uid);
        res.json({ application });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to load application status.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post(
    "/api/professionals/apply",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body ?? {};
        const fullName = String(body.fullName || "").trim();
        const headline = String(body.headline || "").trim();
        const specialty = String(body.specialty || "").trim();
        const country = String(body.country || "").trim();
        const city = String(body.city || "").trim();
        const licenseRef = String(body.licenseRef || "").trim();
        const consultationModel = String(body.consultationModel || "").trim();
        const contactEmail =
          String(body.contactEmail || req.user!.email || "").trim();
        const whatsappNumber = String(body.whatsappNumber || "").trim();
        const bio = String(body.bio || "").trim();
        const languages = Array.isArray(body.languages)
          ? body.languages
              .slice(0, 8)
              .map((l: unknown) => String(l || "").trim().slice(0, 40))
              .filter(Boolean)
          : ["Standard Fula", "French"];

        if (
          fullName.length < 3 ||
          headline.length < 4 ||
          !SPECIALTY_SET.has(specialty) ||
          !COUNTRY_SET.has(country) ||
          country === "All" ||
          licenseRef.length < 3 ||
          consultationModel.length < 3
        ) {
          res.status(400).json({
            error:
              "Name, headline, valid specialty, country, license reference, and consultation model are required.",
          });
          return;
        }

        const application = await applyAsVettedProfessional({
          userUid: req.user!.uid,
          fullName: fullName.slice(0, 100),
          headline: headline.slice(0, 120),
          specialty,
          country,
          city: city.slice(0, 80),
          languages: languages.length > 0 ? languages : ["Standard Fula"],
          licenseRef: licenseRef.slice(0, 120),
          consultationModel: consultationModel.slice(0, 120),
          contactEmail: contactEmail.slice(0, 160),
          whatsappNumber: whatsappNumber.slice(0, 40),
          bio: bio.slice(0, 800),
        });
        res.status(201).json({ application });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to submit professional application.";
        res.status(500).json({ error: msg });
      }
    }
  );

  // ── Chat-to-Pro Escalation Handoff ────────────────────────────────────
  app.post(
    "/api/escalations/draft-brief",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const threadText = String(req.body?.threadText || "").trim();
        if (!threadText) {
          res.status(400).json({ error: "Thread text is required." });
          return;
        }
        const brief = await draftProEscalationBrief({
          threadText,
          countryHint:
            typeof req.body?.countryHint === "string"
              ? req.body.countryHint
              : undefined,
          languageHint:
            typeof req.body?.languageHint === "string"
              ? req.body.languageHint
              : undefined,
        });
        res.json({ brief });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to prepare brief.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.get(
    "/api/escalations/mine",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const escalations = await listProEscalations({
          requesterUid: req.user!.uid,
          forAdmin: false,
        });
        res.json({ escalations });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to load escalations.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post("/api/escalations", requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body ?? {};
      const country = String(body.country || "Guinea").trim();
      const specialty = String(body.specialty || "Legal").trim();
      const language = String(body.language || "Standard Fula").trim();
      const threadSummary = String(body.threadSummary || "").trim();
      const contactChannel =
        body.contactChannel === "whatsapp" ? "whatsapp" : "email";
      const contactInfo = String(
        body.contactInfo || req.user!.email || ""
      ).trim();

      if (!COUNTRY_SET.has(country) || country === "All") {
        res.status(400).json({ error: "Please select a valid country." });
        return;
      }
      if (!SPECIALTY_SET.has(specialty)) {
        res.status(400).json({ error: "Please select a valid specialty." });
        return;
      }
      if (threadSummary.length < 10 || threadSummary.length > 2000) {
        res.status(400).json({
          error: "Case summary must be between 10 and 2,000 characters.",
        });
        return;
      }
      if (contactInfo.length < 4 || contactInfo.length > 160) {
        res
          .status(400)
          .json({ error: "Provide a valid return email or WhatsApp number." });
        return;
      }

      const escalation = await createProEscalation({
        requesterUid: req.user!.uid,
        professionalId:
          typeof body.professionalId === "string" && body.professionalId.trim()
            ? body.professionalId.trim()
            : null,
        sessionId:
          typeof body.sessionId === "string"
            ? body.sessionId.slice(0, 80)
            : "",
        country,
        specialty,
        language: language.slice(0, 48),
        threadSummary,
        extractedContextJson:
          body.extractedContextJson &&
          typeof body.extractedContextJson === "object"
            ? (body.extractedContextJson as Record<string, unknown>)
            : null,
        contactChannel,
        contactInfo,
      });

      res.status(201).json({ escalation });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to submit escalation.";
      res.status(500).json({ error: msg });
    }
  });

  // ── Standard Fula Studio Orthography Check ────────────────────────────
  app.post("/api/studio/fula-test", async (req, res) => {
    try {
      const sourceText = String(req.body?.sourceText || "").trim();
      if (sourceText.length < 2 || sourceText.length > 1000) {
        res.status(400).json({
          error: "Enter 2 to 1,000 characters to test in Standard Fula.",
        });
        return;
      }
      const glossary = await getVerifiedDialectExamples({
        language: "Standard Fula",
        queryText: sourceText,
        limit: 5,
      }).catch(() => []);

      const result = await testStandardFulaTranslation({
        sourceText,
        glossary,
      });
      res.json({ result });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Standard Fula test failed.";
      res.status(502).json({ error: msg });
    }
  });

  // ── Admin Verification & Curation Desk ────────────────────────────────
  app.get(
    "/api/admin/local-truth",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const [entries, proposals] = await Promise.all([
          listLocalTruthEntries({ includeArchived: true }),
          listTruthUpdateProposals("all"),
        ]);
        res.json({ entries, proposals });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to load admin local truth desk.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post(
    "/api/admin/local-truth",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body ?? {};
        const country = String(body.country || "").trim();
        const category = String(body.category || "").trim();
        const title = String(body.title || "").trim();
        const summary = String(body.summary || "").trim();
        const sourceName = String(body.sourceName || "").trim();
        const rawUrl = String(body.sourceUrl || "").trim();
        const safeUrl = rawUrl ? sanitizeSponsorTargetUrl(rawUrl) : "";
        const effectiveDate =
          String(body.effectiveDate || "").trim() ||
          new Date().toISOString().slice(0, 7);

        if (!COUNTRY_SET.has(country) || country === "All") {
          res.status(400).json({ error: "Valid country is required." });
          return;
        }
        if (!CATEGORY_SET.has(category)) {
          res.status(400).json({ error: "Valid category is required." });
          return;
        }
        if (title.length < 4 || summary.length < 10 || !sourceName) {
          res.status(400).json({
            error: "Title, summary, and source attribution are required.",
          });
          return;
        }
        if (rawUrl && !safeUrl) {
          res.status(400).json({ error: "Source URL must use http or https." });
          return;
        }

        const metrics = Array.isArray(body.metrics)
          ? body.metrics
              .slice(0, 6)
              .map((m: { label?: unknown; value?: unknown }) => ({
                label: String(m?.label || "").trim().slice(0, 60),
                value: String(m?.value || "").trim().slice(0, 80),
              }))
              .filter((m: { label: string; value: string }) => m.label && m.value)
          : [];

        const entry = await createOrUpdateLocalTruthEntry({
          id: typeof body.id === "string" ? body.id : undefined,
          country,
          category,
          title: title.slice(0, 160),
          summary: summary.slice(0, 2000),
          metrics,
          sourceName: sourceName.slice(0, 120),
          sourceUrl: safeUrl || "",
          effectiveDate: effectiveDate.slice(0, 20),
          verificationTier:
            body.verificationTier === "expert_verified"
              ? "expert_verified"
              : "curated",
          status: body.status === "archived" ? "archived" : "published",
          adminEmail: req.user?.email || "founder@wurieai.com",
        });

        res.json({ entry });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to save reference entry.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.get(
    "/api/admin/professionals",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const [professionals, escalations] = await Promise.all([
          listVerifiedProfessionals({ includePendingForAdmin: true }),
          listProEscalations({ forAdmin: true }),
        ]);
        res.json({ professionals, escalations });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : "Failed to load professionals queue.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.patch(
    "/api/admin/professionals/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const status = String(req.body?.verificationStatus || "").trim();
        if (
          status !== "pending" &&
          status !== "verified" &&
          status !== "suspended"
        ) {
          res.status(400).json({
            error:
              "verificationStatus must be 'pending', 'verified', or 'suspended'.",
          });
          return;
        }
        const professional = await updateProfessionalVerificationAdmin({
          id: String(req.params.id),
          verificationStatus: status,
          adminEmail: req.user?.email || "founder@wurieai.com",
        });
        if (!professional) {
          res.status(404).json({ error: "Professional record not found." });
          return;
        }
        res.json({ professional });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to update verification.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.patch(
    "/api/admin/escalations/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body ?? {};
        const allowedStatuses = new Set([
          "submitted",
          "matched",
          "in_progress",
          "completed",
          "declined",
        ]);
        const nextStatus =
          typeof body.status === "string" && allowedStatuses.has(body.status)
            ? body.status
            : undefined;
        const updated = await updateProEscalationAdmin({
          id: String(req.params.id),
          status: nextStatus,
          professionalId:
            body.professionalId !== undefined
              ? (body.professionalId as string | null)
              : undefined,
          proNotes:
            typeof body.proNotes === "string" ? body.proNotes : undefined,
          adminEmail: req.user?.email || "founder@wurieai.com",
        });
        if (!updated) {
          res.status(404).json({ error: "Escalation not found." });
          return;
        }
        res.json({ escalation: updated });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to update escalation.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.get(
    "/api/admin/dialect-experts",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const members = await listDialectExpertsForAdmin();
        res.json({ members });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to load experts list.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.patch(
    "/api/admin/dialect-experts/:uid",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const isDialectExpert = Boolean(req.body?.isDialectExpert);
        const updated = await setUserDialectExpertStatus({
          uid: String(req.params.uid),
          isDialectExpert,
        });
        if (!updated) {
          res.status(404).json({ error: "User not found." });
          return;
        }
        res.json({ member: updated });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to update expert badge.";
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post(
    "/api/admin/contributions/:id/expert-signoff",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const allowed = await isUserDialectExpert(req.user!.uid);
        if (!allowed) {
          res.status(403).json({
            error: "Expert sign-off requires Dialect Expert or Admin status.",
          });
          return;
        }
        const updated = await stampExpertSignOffOnContribution({
          contributionId: String(req.params.id),
          expertEmail: req.user?.email || req.user!.uid,
        });
        if (!updated) {
          res.status(404).json({ error: "Contribution not found." });
          return;
        }
        res.json({ contribution: updated });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Expert sign-off failed.";
        res.status(500).json({ error: msg });
      }
    }
  );
}
