import express from "express";
import {
  runWuuriMultiAgent,
  validateOutboundWebhookUrl,
} from "../agents.ts";
import {
  extractStructuredDocument,
  type KnowledgePassageInput,
} from "../ai.ts";
import { executeAgentSchedule } from "../scheduler.ts";
import {
  ALLOWED_ATTACHMENT_MIMES,
  isReasonableBase64,
  normalizeMimeType,
} from "../utils/validation.ts";
import {
  getWhatsappConfigStatus,
  processInboundWhatsappPayload,
  simulateWhatsappTurn,
  verifyWhatsappChallenge,
  verifyWhatsappSignature,
} from "../whatsapp.ts";
import {
  addKnowledgeDocumentWithChunks,
  checkSharedRateLimit,
  countUserActiveApiKeys,
  createKnowledgeBase,
  createOrganization,
  createUserAgentSchedule,
  createUserAgentWorkflow,
  createUserApiKey,
  createWhatsappPairingCode,
  deleteKnowledgeBase,
  deleteKnowledgeDocument,
  deletePublicAgentLink,
  deleteUserAgentSchedule,
  deleteUserAgentWorkflow,
  deleteUserChatSession,
  forkUserChatSession,
  getPublicAgentConfigBySlug,
  getPublicAgentRuntimeBySlug,
  getUserAgentScheduleById,
  getUserMonthlyQuotaStatus,
  getUserUsageSummary,
  getUserWhatsappStatus,
  incrementPublicAgentLinkRuns,
  inviteOrganizationMember,
  listUserAgentRuns,
  listUserAgentSchedules,
  listUserAgentWorkflows,
  listUserApiKeys,
  listUserChatSessions,
  listUserDocExtractions,
  listUserKnowledgeBases,
  listUserOrganizations,
  listUserPublicAgentLinks,
  recordApiUsage,
  removeOrganizationMember,
  renameUserChatSession,
  revokeUserApiKey,
  searchKnowledgeChunksForUser,
  setUserMessageFeedback,
  truncateUserSessionFromMessage,
  unlinkWhatsappAccount,
  updateOrganizationMemberRole,
  updateUserAgentSchedule,
  updateUserAgentWorkflow,
  updateWhatsappPreferences,
  upsertPublicAgentLink,
} from "../../src/db/repository.ts";
import {
  type AuthRequest,
  checkSlidingWindowLimit,
  getClientIp,
  requireApiScope,
  requireAuth,
  resolveApiCaller,
} from "../../src/middleware/auth.ts";

export function registerPlatformRoutes(app: express.Express): void {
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
          res
            .status(400)
            .json({ error: "Enter a valid teammate email address." });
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
          err instanceof Error
            ? err.message
            : "Failed to load agent schedules";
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

  app.patch(
    "/api/playground/sessions/:id",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const title =
          typeof req.body?.title === "string" ? req.body.title.trim() : undefined;
        const mode =
          req.body?.mode === "work" || req.body?.mode === "chat"
            ? req.body.mode
            : undefined;
        if (!title && !mode) {
          res.status(400).json({ error: "Provide a title or mode to update." });
          return;
        }
        const session = await renameUserChatSession({
          sessionId: String(req.params.id),
          userUid: req.user!.uid,
          title,
          mode,
        });
        if (!session) {
          res.status(404).json({ error: "Session not found." });
          return;
        }
        res.json({ session });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to update session";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/playground/sessions/:id/fork",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const upToMessageId =
          typeof req.body?.upToMessageId === "string"
            ? req.body.upToMessageId.trim()
            : undefined;
        const customTitle =
          typeof req.body?.title === "string" ? req.body.title.trim() : undefined;
        const session = await forkUserChatSession({
          sourceSessionId: String(req.params.id),
          upToMessageId,
          userUid: req.user!.uid,
          customTitle,
        });
        if (!session) {
          res.status(404).json({ error: "Source session not found." });
          return;
        }
        res.status(201).json({ session });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to branch session";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/playground/sessions/:id/truncate",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const fromMessageId =
          typeof req.body?.fromMessageId === "string"
            ? req.body.fromMessageId.trim()
            : "";
        if (!fromMessageId) {
          res.status(400).json({ error: "fromMessageId is required." });
          return;
        }
        const ok = await truncateUserSessionFromMessage({
          sessionId: String(req.params.id),
          fromMessageId,
          userUid: req.user!.uid,
        });
        res.json({ ok });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to edit session history";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/playground/messages/:id/feedback",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const raw = req.body?.feedback;
        const feedback =
          raw === "up" || raw === "down" ? raw : raw === null ? null : undefined;
        if (feedback === undefined) {
          res
            .status(400)
            .json({ error: "feedback must be 'up', 'down', or null." });
          return;
        }
        const ok = await setUserMessageFeedback({
          messageId: String(req.params.id),
          userUid: req.user!.uid,
          feedback,
          note:
            typeof req.body?.note === "string" ? req.body.note : undefined,
        });
        if (!ok) {
          res.status(404).json({ error: "Message not found." });
          return;
        }
        res.json({ ok: true, feedback });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save feedback";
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
        if (syncToWeb !== undefined && typeof syncToWeb !== "boolean") {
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
          err instanceof Error
            ? err.message
            : "Failed to create knowledge base";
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
          err instanceof Error
            ? err.message
            : "Failed to delete knowledge base";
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
            error:
              "Provide at least 10 characters of document content or upload a file.",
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

  // Shareable Public Agent Links Management
  app.get(
    "/api/agents/public-links",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const links = await listUserPublicAgentLinks(req.user!.uid);
        res.json({ links });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load public agent links";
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
            : "Ask our intake assistant in English, French, Pular, Susu, or Maninka.";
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
          err instanceof Error
            ? err.message
            : "Failed to save public agent link";
        if (message === "WORKFLOW_NOT_FOUND") {
          res
            .status(404)
            .json({ error: "Workflow not found in your account." });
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
      const getLimit = checkSlidingWindowLimit(
        `pubagent:get:${clientIp}`,
        60_000,
        60
      );
      res.setHeader("X-RateLimit-Remaining", String(getLimit.remaining));
      if (!getLimit.allowed) {
        res.setHeader("Retry-After", String(getLimit.retryAfterSeconds));
        res.status(429).json({
          error: "Too many public agent lookups. Please retry shortly.",
        });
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
        typeof req.body?.language === "string"
          ? req.body.language.trim()
          : "Auto";
      const safeLanguage = allowedLangs.includes(requestedLang)
        ? requestedLang
        : allowedLangs[0] || "Auto";

      const rawHistory = Array.isArray(req.body?.history)
        ? req.body.history
        : [];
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
                error:
                  "Knowledge base not found or belongs to another workspace.",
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
}
