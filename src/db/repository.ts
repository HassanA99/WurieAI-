import crypto from "node:crypto";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  lt,
  lte,
  ne,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import { db } from "./index.ts";
import {
  getDbMatchValuesForLanguage,
  resolveFulaVariantFromLabel,
} from "../../server/fulaDialects.ts";
import {
  agentRuns,
  agentSchedules,
  agentWorkflows,
  apiKeys,
  benchVotes,
  chatMessages,
  chatSessions,
  dialectReviews,
  docExtractions,
  knowledgeBases,
  knowledgeChunks,
  knowledgeDocuments,
  languageContributions,
  monetizationConfig,
  organizations,
  orgMembers,
  paymentOrders,
  pilotRequests,
  publicAgentLinks,
  rateLimitBuckets,
  sponsorCampaigns,
  usageLogs,
  users,
  whatsappEvents,
  whatsappLinks,
  whatsappPairingCodes,
} from "./schema.ts";
import { PLAN_QUOTAS } from "./users.ts";

export const ALLOWED_PILOT_STATUSES = [
  "Queued",
  "Technical Scoping",
  "Active Pilot",
  "Deployed",
  "Archived",
] as const;

export type PilotStatus = (typeof ALLOWED_PILOT_STATUSES)[number];

export interface PilotRequestDTO {
  id: string;
  fullName: string;
  organization: string;
  email: string;
  focus: string;
  deployment: string;
  notes: string;
  status: string;
  operatorNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicPilotSummaryDTO {
  totalRequests: number;
  activeCount: number;
  byFocus: Array<{ focus: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
}

export interface QuotaStatusDTO {
  plan: string;
  monthlyQuotaTokens: number;
  bonusQuotaTokens: number;
  paidTokensBalance: number;
  monthlyTokensUsed: number;
  remainingTokens: number;
  percentUsed: number;
  resetDate: string;
  quotaState: "Nominal" | "Approaching Cap" | "Limit Reached";
}

export interface WorkspaceFileDTO {
  name: string;
  mimeType: string;
  extractedJson?: Record<string, unknown> | null;
  addedAt: string;
}

export interface ChatMessageDTO {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: string;
  model?: string;
  latencyMs?: number;
  feedback?: "up" | "down" | null;
  followUps?: string[];
  extractedJson?: Record<string, unknown> | null;
  agentSteps?: Array<{
    agent: string;
    role: string;
    status: "completed" | "skipped" | "failed";
    summary: string;
    latencyMs: number;
  }>;
  attachments?: Array<{ name: string; mimeType: string }>;
  quotedMessageId?: string;
  createdAt: string;
}

export interface ChatSessionDTO {
  id: string;
  title: string;
  language: string;
  modelId: string;
  channel: string;
  mode: "work" | "chat";
  compactedSummary?: string;
  compactedTurnCount?: number;
  workspaceFiles?: WorkspaceFileDTO[];
  messages: ChatMessageDTO[];
  updatedAt: string;
}

export interface ApiKeyDTO {
  id: string;
  label: string;
  prefix: string;
  keyPreview: string;
  scope: string;
  status: string;
  requestCount: number;
  tokensConsumed: number;
  lastUsedAt: string | null;
  createdAt: string;
}

function hashSecret(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function mapPilotRow(row: typeof pilotRequests.$inferSelect): PilotRequestDTO {
  return {
    id: row.id,
    fullName: row.fullName,
    organization: row.organization,
    email: row.email,
    focus: row.focus,
    deployment: row.deployment,
    notes: row.notes,
    status: row.status,
    operatorNotes: row.operatorNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getPublicPilotPipelineSummary(): Promise<PublicPilotSummaryDTO> {
  try {
    const [focusRows, statusRows] = await Promise.all([
      db
        .select({
          focus: pilotRequests.focus,
          count: sql<number>`count(*)::int`,
        })
        .from(pilotRequests)
        .groupBy(pilotRequests.focus),
      db
        .select({
          status: pilotRequests.status,
          count: sql<number>`count(*)::int`,
        })
        .from(pilotRequests)
        .groupBy(pilotRequests.status),
    ]);

    let totalRequests = 0;
    let activeCount = 0;
    for (const row of statusRows) {
      const count = Number(row.count);
      totalRequests += count;
      if (row.status !== "Archived") {
        activeCount += count;
      }
    }

    return {
      totalRequests,
      activeCount,
      byFocus: focusRows
        .map((row) => ({ focus: row.focus, count: Number(row.count) }))
        .sort((a, b) => b.count - a.count),
      byStatus: statusRows.map((row) => ({
        status: row.status,
        count: Number(row.count),
      })),
    };
  } catch (error) {
    console.error("Failed to load pilot summary:", error);
    throw new Error("Unable to load pilot pipeline summary.", { cause: error });
  }
}

export async function listUserOwnPilotRequests(
  userUid: string
): Promise<PilotRequestDTO[]> {
  try {
    const rows = await db
      .select()
      .from(pilotRequests)
      .where(eq(pilotRequests.userUid, userUid))
      .orderBy(desc(pilotRequests.createdAt))
      .limit(20);
    return rows.map(mapPilotRow);
  } catch (error) {
    console.error("Failed to list user pilot requests:", error);
    throw new Error("Unable to load your pilot requests.", { cause: error });
  }
}

export async function listAllPilotRequestsForAdmin(): Promise<PilotRequestDTO[]> {
  try {
    const rows = await db
      .select()
      .from(pilotRequests)
      .orderBy(desc(pilotRequests.createdAt))
      .limit(50);

    return rows.map(mapPilotRow);
  } catch (error) {
    console.error("Failed to list admin pilot requests:", error);
    throw new Error("Unable to load pilot intake queue.", { cause: error });
  }
}

export async function updatePilotRequestAdmin(
  id: string,
  patch: { status?: PilotStatus; operatorNotes?: string }
): Promise<PilotRequestDTO | null> {
  try {
    const updates: Partial<typeof pilotRequests.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (patch.status && ALLOWED_PILOT_STATUSES.includes(patch.status)) {
      updates.status = patch.status;
    }
    if (typeof patch.operatorNotes === "string") {
      updates.operatorNotes = patch.operatorNotes.trim();
    }

    const updated = await db
      .update(pilotRequests)
      .set(updates)
      .where(eq(pilotRequests.id, id))
      .returning();

    return updated[0] ? mapPilotRow(updated[0]) : null;
  } catch (error) {
    console.error("Failed to update pilot request:", error);
    throw new Error("Unable to update pilot request.", { cause: error });
  }
}

export async function createPilotRequest(input: {
  userUid?: string | null;
  fullName: string;
  organization: string;
  email: string;
  focus: string;
  deployment: string;
  notes: string;
}): Promise<PilotRequestDTO> {
  try {
    const id = `WR-2027-${crypto.randomInt(1000, 9999)}`;
    const inserted = await db
      .insert(pilotRequests)
      .values({
        id,
        userUid: input.userUid ?? null,
        fullName: input.fullName,
        organization: input.organization,
        email: input.email,
        focus: input.focus,
        deployment: input.deployment,
        notes: input.notes,
        status: "Queued",
        operatorNotes: "",
      })
      .returning();

    return mapPilotRow(inserted[0]);
  } catch (error) {
    console.error("Failed to create pilot request:", error);
    throw new Error("Unable to submit pilot request.", { cause: error });
  }
}

export async function getUserMonthlyQuotaStatus(
  userUid: string
): Promise<QuotaStatusDTO> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const nextMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)
  );

  try {
    const [userRows, usageRows] = await Promise.all([
      db
        .select({
          plan: users.plan,
          monthlyQuotaTokens: users.monthlyQuotaTokens,
          bonusQuotaTokens: users.bonusQuotaTokens,
          paidTokensBalance: users.paidTokensBalance,
        })
        .from(users)
        .where(eq(users.uid, userUid))
        .limit(1),
      db
        .select({
          tokens: sql<number>`coalesce(sum(${usageLogs.totalTokens}), 0)::int`,
        })
        .from(usageLogs)
        .where(
          and(
            eq(usageLogs.userUid, userUid),
            gte(usageLogs.createdAt, monthStart)
          )
        ),
    ]);

    const userRow = userRows[0];
    const plan = userRow?.plan || "developer";
    const bonusQuotaTokens = Number(userRow?.bonusQuotaTokens ?? 0);
    const paidTokensBalance = Number(userRow?.paidTokensBalance ?? 0);
    const monthlyQuotaTokens =
      (userRow?.monthlyQuotaTokens ?? PLAN_QUOTAS.developer) +
      bonusQuotaTokens +
      paidTokensBalance;
    const monthlyTokensUsed = Number(usageRows[0]?.tokens ?? 0);
    const remainingTokens = Math.max(0, monthlyQuotaTokens - monthlyTokensUsed);
    const percentUsed =
      monthlyQuotaTokens > 0
        ? Math.min(100, Math.round((monthlyTokensUsed / monthlyQuotaTokens) * 100))
        : 0;

    let quotaState: QuotaStatusDTO["quotaState"] = "Nominal";
    if (monthlyTokensUsed >= monthlyQuotaTokens) {
      quotaState = "Limit Reached";
    } else if (percentUsed >= 80) {
      quotaState = "Approaching Cap";
    }

    return {
      plan,
      monthlyQuotaTokens,
      bonusQuotaTokens,
      paidTokensBalance,
      monthlyTokensUsed,
      remainingTokens,
      percentUsed,
      resetDate: nextMonthStart.toISOString().slice(0, 10),
      quotaState,
    };
  } catch (error) {
    console.error("Failed to compute user quota status:", error);
    return {
      plan: "developer",
      monthlyQuotaTokens: PLAN_QUOTAS.developer,
      bonusQuotaTokens: 0,
      paidTokensBalance: 0,
      monthlyTokensUsed: 0,
      remainingTokens: PLAN_QUOTAS.developer,
      percentUsed: 0,
      resetDate: nextMonthStart.toISOString().slice(0, 10),
      quotaState: "Nominal",
    };
  }
}

function mapChatMessageRow(
  msg: typeof chatMessages.$inferSelect
): ChatMessageDTO {
  return {
    id: msg.id,
    role: msg.role === "assistant" ? "assistant" : "user",
    content: msg.content,
    language: msg.language,
    model: msg.model ?? undefined,
    latencyMs: msg.latencyMs ?? undefined,
    feedback:
      msg.feedback === "up" || msg.feedback === "down" ? msg.feedback : null,
    followUps: Array.isArray(msg.followUpsJson) ? msg.followUpsJson : undefined,
    extractedJson: msg.extractedJson ?? undefined,
    agentSteps: Array.isArray(msg.traceStepsJson)
      ? msg.traceStepsJson
      : undefined,
    attachments: Array.isArray(msg.attachmentsJson)
      ? msg.attachmentsJson
      : undefined,
    quotedMessageId: msg.quotedMessageId ?? undefined,
    createdAt: msg.createdAt.toISOString(),
  };
}

function mapChatSessionRow(
  s: typeof chatSessions.$inferSelect,
  messages: ChatMessageDTO[]
): ChatSessionDTO {
  return {
    id: s.id,
    title: s.title,
    language: s.language,
    modelId: s.modelId,
    channel: s.channel || "web",
    mode: s.mode === "work" ? "work" : "chat",
    compactedSummary: s.compactedSummary ?? undefined,
    compactedTurnCount: s.compactedTurnCount ?? 0,
    workspaceFiles: Array.isArray(s.workspaceFilesJson)
      ? s.workspaceFilesJson
      : [],
    messages,
    updatedAt: s.updatedAt.toISOString(),
  };
}

export async function listUserChatSessions(
  userUid: string
): Promise<ChatSessionDTO[]> {
  try {
    const sessions = await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.userUid, userUid))
      .orderBy(desc(chatSessions.updatedAt))
      .limit(30);

    if (sessions.length === 0) return [];

    const sessionIds = sessions.map((s) => s.id);
    const messages = await db
      .select()
      .from(chatMessages)
      .where(inArray(chatMessages.sessionId, sessionIds))
      .orderBy(asc(chatMessages.createdAt));

    const msgMap = new Map<string, ChatMessageDTO[]>();
    for (const msg of messages) {
      const list = msgMap.get(msg.sessionId) ?? [];
      list.push(mapChatMessageRow(msg));
      msgMap.set(msg.sessionId, list);
    }

    return sessions.map((s) => mapChatSessionRow(s, msgMap.get(s.id) ?? []));
  } catch (error) {
    console.error("Failed to load user chat sessions:", error);
    throw new Error("Unable to load conversation history.", { cause: error });
  }
}

export async function upsertUserChatExchange(params: {
  sessionId: string;
  userUid: string;
  language: string;
  modelId: string;
  channel?: "web" | "whatsapp";
  mode?: "work" | "chat";
  userPrompt: string;
  assistantReply: string;
  model: string;
  latencyMs: number;
  tokensUsed: number;
  compactedSummary?: string;
  compactedTurnCount?: number;
  followUps?: string[];
  extractedJson?: Record<string, unknown> | null;
  traceSteps?: Array<{
    agent: string;
    role: string;
    status: "completed" | "skipped" | "failed";
    summary: string;
    latencyMs: number;
  }>;
  attachments?: Array<{ name: string; mimeType: string }>;
  quotedMessageId?: string;
}): Promise<ChatSessionDTO> {
  try {
    const now = new Date();
    const channel = params.channel ?? "web";
    const resolvedMode: "work" | "chat" =
      params.mode === "work" ? "work" : "chat";
    const existing = await db
      .select()
      .from(chatSessions)
      .where(
        and(
          eq(chatSessions.id, params.sessionId),
          eq(chatSessions.userUid, params.userUid)
        )
      )
      .limit(1);

    const cleanTitle =
      params.userPrompt.length > 44
        ? `${params.userPrompt.slice(0, 44).trim()}...`
        : params.userPrompt;

    const existingFiles: WorkspaceFileDTO[] = Array.isArray(
      existing[0]?.workspaceFilesJson
    )
      ? existing[0].workspaceFilesJson
      : [];

    const incomingFiles: WorkspaceFileDTO[] = (params.attachments ?? []).map(
      (att, idx) => ({
        name: att.name,
        mimeType: att.mimeType,
        extractedJson: idx === 0 ? params.extractedJson ?? null : null,
        addedAt: now.toISOString(),
      })
    );

    const mergedFilesMap = new Map<string, WorkspaceFileDTO>();
    for (const f of [...existingFiles, ...incomingFiles]) {
      mergedFilesMap.set(f.name, {
        ...f,
        extractedJson:
          f.extractedJson ?? mergedFilesMap.get(f.name)?.extractedJson ?? null,
      });
    }
    const nextWorkspaceFiles = Array.from(mergedFilesMap.values()).slice(-20);

    const nextCompactedSummary =
      params.compactedSummary ?? existing[0]?.compactedSummary ?? null;
    const nextCompactedTurnCount =
      typeof params.compactedTurnCount === "number"
        ? params.compactedTurnCount
        : existing[0]?.compactedTurnCount ?? 0;

    if (existing.length === 0) {
      await db.insert(chatSessions).values({
        id: params.sessionId,
        userUid: params.userUid,
        title: cleanTitle,
        language: params.language,
        modelId: params.modelId,
        channel,
        mode: resolvedMode,
        compactedSummary: nextCompactedSummary,
        compactedTurnCount: nextCompactedTurnCount,
        workspaceFilesJson: nextWorkspaceFiles,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      await db
        .update(chatSessions)
        .set({
          language: params.language,
          modelId: params.modelId,
          mode: resolvedMode,
          compactedSummary: nextCompactedSummary,
          compactedTurnCount: nextCompactedTurnCount,
          workspaceFilesJson: nextWorkspaceFiles,
          updatedAt: now,
        })
        .where(eq(chatSessions.id, params.sessionId));
    }

    const userMsgId = `u-${crypto.randomUUID()}`;
    const assistantMsgId = `a-${crypto.randomUUID()}`;

    await db.insert(chatMessages).values([
      {
        id: userMsgId,
        sessionId: params.sessionId,
        role: "user",
        content: params.userPrompt,
        language: params.language,
        attachmentsJson:
          params.attachments && params.attachments.length > 0
            ? params.attachments
            : null,
        quotedMessageId: params.quotedMessageId ?? null,
        createdAt: now,
      },
      {
        id: assistantMsgId,
        sessionId: params.sessionId,
        role: "assistant",
        content: params.assistantReply,
        language: params.language,
        model: params.model,
        latencyMs: params.latencyMs,
        tokensUsed: params.tokensUsed,
        followUpsJson:
          params.followUps && params.followUps.length > 0
            ? params.followUps
            : null,
        extractedJson: params.extractedJson ?? null,
        traceStepsJson:
          params.traceSteps && params.traceSteps.length > 0
            ? params.traceSteps
            : null,
        createdAt: new Date(now.getTime() + 10),
      },
    ]);

    const [updatedSession] = await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.id, params.sessionId))
      .limit(1);

    const sessionMessages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, params.sessionId))
      .orderBy(asc(chatMessages.createdAt));

    if (updatedSession) {
      return mapChatSessionRow(
        updatedSession,
        sessionMessages.map(mapChatMessageRow)
      );
    }

    return {
      id: params.sessionId,
      title: existing[0]?.title ?? cleanTitle,
      language: params.language,
      modelId: params.modelId,
      channel: existing[0]?.channel || channel,
      mode: resolvedMode,
      compactedSummary: nextCompactedSummary ?? undefined,
      compactedTurnCount: nextCompactedTurnCount,
      workspaceFiles: nextWorkspaceFiles,
      messages: sessionMessages.map(mapChatMessageRow),
      updatedAt: now.toISOString(),
    };
  } catch (error) {
    console.error("Failed to save chat exchange:", error);
    throw new Error("Unable to save conversation message.", { cause: error });
  }
}

export async function deleteUserChatSession(
  sessionId: string,
  userUid: string
): Promise<boolean> {
  try {
    const deleted = await db
      .delete(chatSessions)
      .where(
        and(
          eq(chatSessions.id, sessionId),
          eq(chatSessions.userUid, userUid)
        )
      )
      .returning({ id: chatSessions.id });
    return deleted.length > 0;
  } catch (error) {
    console.error("Failed to delete chat session:", error);
    throw new Error("Unable to delete conversation.", { cause: error });
  }
}

export async function renameUserChatSession(params: {
  sessionId: string;
  userUid: string;
  title?: string;
  mode?: "work" | "chat";
}): Promise<ChatSessionDTO | null> {
  try {
    const updates: Partial<typeof chatSessions.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (typeof params.title === "string" && params.title.trim()) {
      updates.title = params.title.trim().slice(0, 80);
    }
    if (params.mode === "work" || params.mode === "chat") {
      updates.mode = params.mode;
    }
    const updated = await db
      .update(chatSessions)
      .set(updates)
      .where(
        and(
          eq(chatSessions.id, params.sessionId),
          eq(chatSessions.userUid, params.userUid)
        )
      )
      .returning();
    if (!updated[0]) return null;
    const msgs = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, params.sessionId))
      .orderBy(asc(chatMessages.createdAt));
    return mapChatSessionRow(updated[0], msgs.map(mapChatMessageRow));
  } catch (error) {
    console.error("Failed to rename chat session:", error);
    throw new Error("Unable to update conversation.", { cause: error });
  }
}

export async function forkUserChatSession(params: {
  sourceSessionId: string;
  upToMessageId?: string;
  userUid: string;
  customTitle?: string;
}): Promise<ChatSessionDTO | null> {
  try {
    const [sourceSession] = await db
      .select()
      .from(chatSessions)
      .where(
        and(
          eq(chatSessions.id, params.sourceSessionId),
          eq(chatSessions.userUid, params.userUid)
        )
      )
      .limit(1);
    if (!sourceSession) return null;

    const allMsgs = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, sourceSession.id))
      .orderBy(asc(chatMessages.createdAt));

    let sliceEnd = allMsgs.length;
    if (params.upToMessageId) {
      const idx = allMsgs.findIndex((m) => m.id === params.upToMessageId);
      if (idx !== -1) {
        sliceEnd = idx + 1;
      }
    }
    const copiedMsgs = allMsgs.slice(0, sliceEnd);
    const now = new Date();
    const newSessionId = `sess-${crypto.randomUUID().slice(0, 12)}`;
    const baseTitle = (params.customTitle || "").trim() || sourceSession.title;
    const branchTitle = baseTitle.includes("(branch)")
      ? baseTitle.slice(0, 80)
      : `${baseTitle.slice(0, 68)} (branch)`;

    await db.insert(chatSessions).values({
      id: newSessionId,
      userUid: params.userUid,
      title: branchTitle,
      language: sourceSession.language,
      modelId: sourceSession.modelId,
      channel: sourceSession.channel,
      mode: sourceSession.mode,
      compactedSummary: sourceSession.compactedSummary,
      compactedTurnCount: sourceSession.compactedTurnCount,
      workspaceFilesJson: sourceSession.workspaceFilesJson,
      createdAt: now,
      updatedAt: now,
    });

    if (copiedMsgs.length > 0) {
      await db.insert(chatMessages).values(
        copiedMsgs.map((m, idx) => ({
          id: `${m.role === "user" ? "u" : "a"}-${crypto.randomUUID()}`,
          sessionId: newSessionId,
          role: m.role,
          content: m.content,
          language: m.language,
          model: m.model,
          latencyMs: m.latencyMs,
          tokensUsed: m.tokensUsed,
          feedback: m.feedback,
          followUpsJson: m.followUpsJson,
          extractedJson: m.extractedJson,
          traceStepsJson: m.traceStepsJson,
          attachmentsJson: m.attachmentsJson,
          quotedMessageId: m.quotedMessageId,
          createdAt: new Date(now.getTime() + idx * 10),
        }))
      );
    }

    const [createdSession] = await db
      .select()
      .from(chatSessions)
      .where(eq(chatSessions.id, newSessionId))
      .limit(1);
    const createdMessages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, newSessionId))
      .orderBy(asc(chatMessages.createdAt));

    return createdSession
      ? mapChatSessionRow(
          createdSession,
          createdMessages.map(mapChatMessageRow)
        )
      : null;
  } catch (error) {
    console.error("Failed to fork chat session:", error);
    throw new Error("Unable to branch conversation.", { cause: error });
  }
}

export async function truncateUserSessionFromMessage(params: {
  sessionId: string;
  fromMessageId: string;
  userUid: string;
}): Promise<boolean> {
  try {
    const [sess] = await db
      .select()
      .from(chatSessions)
      .where(
        and(
          eq(chatSessions.id, params.sessionId),
          eq(chatSessions.userUid, params.userUid)
        )
      )
      .limit(1);
    if (!sess) return false;

    const msgs = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, params.sessionId))
      .orderBy(asc(chatMessages.createdAt));
    const idx = msgs.findIndex((m) => m.id === params.fromMessageId);
    if (idx === -1) return false;

    const toDeleteIds = msgs.slice(idx).map((m) => m.id);
    if (toDeleteIds.length > 0) {
      await db
        .delete(chatMessages)
        .where(inArray(chatMessages.id, toDeleteIds));
    }
    return true;
  } catch (error) {
    console.error("Failed to truncate chat session:", error);
    throw new Error("Unable to edit conversation history.", { cause: error });
  }
}

export async function setUserMessageFeedback(params: {
  messageId: string;
  userUid: string;
  feedback: "up" | "down" | null;
  note?: string;
}): Promise<boolean> {
  try {
    const [row] = await db
      .select({
        id: chatMessages.id,
        ownerUid: chatSessions.userUid,
      })
      .from(chatMessages)
      .innerJoin(chatSessions, eq(chatMessages.sessionId, chatSessions.id))
      .where(eq(chatMessages.id, params.messageId))
      .limit(1);
    if (!row || row.ownerUid !== params.userUid) {
      return false;
    }

    await db
      .update(chatMessages)
      .set({
        feedback: params.feedback,
        feedbackNote:
          typeof params.note === "string" ? params.note.trim().slice(0, 400) : null,
      })
      .where(eq(chatMessages.id, params.messageId));
    return true;
  } catch (error) {
    console.error("Failed to save message feedback:", error);
    throw new Error("Unable to save feedback.", { cause: error });
  }
}

export async function saveDocExtraction(input: {
  userUid?: string | null;
  title: string;
  rawText: string;
  extractedJson: Record<string, unknown>;
  latencyMs: number;
  model: string;
}) {
  try {
    const id = `doc-${crypto.randomUUID()}`;
    const inserted = await db
      .insert(docExtractions)
      .values({
        id,
        userUid: input.userUid ?? null,
        title: input.title,
        rawText: input.rawText,
        extractedJson: input.extractedJson,
        latencyMs: input.latencyMs,
        model: input.model,
      })
      .returning();

    const row = inserted[0];
    return {
      id: row.id,
      title: row.title,
      rawText: row.rawText,
      extractedJson: row.extractedJson,
      latencyMs: row.latencyMs,
      model: row.model,
      createdAt: row.createdAt.toISOString(),
    };
  } catch (error) {
    console.error("Failed to save document extraction:", error);
    throw new Error("Unable to save document extraction.", { cause: error });
  }
}

export async function listUserDocExtractions(userUid: string) {
  try {
    const rows = await db
      .select()
      .from(docExtractions)
      .where(eq(docExtractions.userUid, userUid))
      .orderBy(desc(docExtractions.createdAt))
      .limit(15);

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      rawText: row.rawText,
      extractedJson: row.extractedJson,
      latencyMs: row.latencyMs,
      model: row.model,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("Failed to list document extractions:", error);
    throw new Error("Unable to load document extraction history.", {
      cause: error,
    });
  }
}

export async function listUserApiKeys(userUid: string): Promise<ApiKeyDTO[]> {
  try {
    const rows = await db
      .select({
        id: apiKeys.id,
        label: apiKeys.label,
        prefix: apiKeys.prefix,
        keyPreview: apiKeys.keyPreview,
        scope: apiKeys.scope,
        status: apiKeys.status,
        requestCount: apiKeys.requestCount,
        tokensConsumed: apiKeys.tokensConsumed,
        lastUsedAt: apiKeys.lastUsedAt,
        createdAt: apiKeys.createdAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.userUid, userUid))
      .orderBy(desc(apiKeys.createdAt));

    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      prefix: row.prefix,
      keyPreview: row.keyPreview,
      scope: row.scope,
      status: row.status,
      requestCount: row.requestCount,
      tokensConsumed: row.tokensConsumed,
      lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error("Failed to list API keys:", error);
    throw new Error("Unable to load API keys.", { cause: error });
  }
}

export async function countUserActiveApiKeys(
  userUid: string
): Promise<number> {
  try {
    const rows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(apiKeys)
      .where(and(eq(apiKeys.userUid, userUid), eq(apiKeys.status, "active")));
    return Number(rows[0]?.count ?? 0);
  } catch (error) {
    console.error("Failed to count active API keys:", error);
    return 0;
  }
}

const ALLOWED_KEY_SCOPES = ["chat", "audio", "documents"] as const;

export function normalizeApiKeyScopes(rawScopes: unknown): string {
  if (!Array.isArray(rawScopes) || rawScopes.length === 0) {
    return "chat · audio · documents";
  }
  const picked = ALLOWED_KEY_SCOPES.filter((s) =>
    rawScopes.some((item) => String(item).trim().toLowerCase() === s)
  );
  return picked.length > 0 ? picked.join(" · ") : "chat · audio · documents";
}

export async function createUserApiKey(
  userUid: string,
  label: string,
  scopes?: unknown
): Promise<{ key: ApiKeyDTO; plainToken: string }> {
  try {
    const secretHex = crypto.randomBytes(16).toString("hex");
    const plainToken = `wurie_sk_live_${secretHex}`;
    const prefix = plainToken.slice(0, 18);
    const keyPreview = `${prefix}••••${plainToken.slice(-4)}`;
    const id = `key-${crypto.randomUUID()}`;
    const scopeStr = normalizeApiKeyScopes(scopes);

    const inserted = await db
      .insert(apiKeys)
      .values({
        id,
        userUid,
        label: label.trim() || "Production Key",
        prefix,
        keyHash: hashSecret(plainToken),
        keyPreview,
        scope: scopeStr,
        status: "active",
      })
      .returning();

    const row = inserted[0];
    return {
      key: {
        id: row.id,
        label: row.label,
        prefix: row.prefix,
        keyPreview: row.keyPreview,
        scope: row.scope,
        status: row.status,
        requestCount: row.requestCount,
        tokensConsumed: row.tokensConsumed,
        lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
        createdAt: row.createdAt.toISOString(),
      },
      plainToken,
    };
  } catch (error) {
    console.error("Failed to mint API key:", error);
    throw new Error("Unable to mint API key.", { cause: error });
  }
}

export async function revokeUserApiKey(
  keyId: string,
  userUid: string
): Promise<boolean> {
  try {
    const updated = await db
      .update(apiKeys)
      .set({ status: "revoked" })
      .where(and(eq(apiKeys.id, keyId), eq(apiKeys.userUid, userUid)))
      .returning({ id: apiKeys.id });
    return updated.length > 0;
  } catch (error) {
    console.error("Failed to revoke API key:", error);
    throw new Error("Unable to revoke API key.", { cause: error });
  }
}

export async function verifyBearerApiKey(rawToken: string) {
  try {
    const hash = hashSecret(rawToken);
    const rows = await db
      .select({
        id: apiKeys.id,
        userUid: apiKeys.userUid,
        label: apiKeys.label,
        prefix: apiKeys.prefix,
        scope: apiKeys.scope,
      })
      .from(apiKeys)
      .where(and(eq(apiKeys.keyHash, hash), eq(apiKeys.status, "active")))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error("API key lookup error:", error);
    throw new Error("Unable to verify API key.", { cause: error });
  }
}

export async function recordApiUsage(input: {
  userUid?: string | null;
  apiKeyId?: string | null;
  endpoint: string;
  modelId: string;
  authMode: "firebase_session" | "api_key" | "web_sandbox" | "public_widget";
  statusCode: number;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
}) {
  const totalTokens = Math.max(0, input.promptTokens + input.completionTokens);
  try {
    await db.insert(usageLogs).values({
      userUid: input.userUid ?? null,
      apiKeyId: input.apiKeyId ?? null,
      endpoint: input.endpoint,
      modelId: input.modelId,
      authMode: input.authMode,
      statusCode: input.statusCode,
      latencyMs: Math.max(1, Math.round(input.latencyMs)),
      promptTokens: input.promptTokens,
      completionTokens: input.completionTokens,
      totalTokens,
    });

    if (input.apiKeyId) {
      await db
        .update(apiKeys)
        .set({
          requestCount: sql`${apiKeys.requestCount} + 1`,
          tokensConsumed: sql`${apiKeys.tokensConsumed} + ${totalTokens}`,
          lastUsedAt: new Date(),
        })
        .where(eq(apiKeys.id, input.apiKeyId));
    }
  } catch (error) {
    console.error("Failed to record usage log:", error);
  }
}

export async function getUserUsageSummary(userUid: string) {
  try {
    const [logs, keys, quota] = await Promise.all([
      db
        .select()
        .from(usageLogs)
        .where(eq(usageLogs.userUid, userUid))
        .orderBy(desc(usageLogs.createdAt))
        .limit(200),
      db
        .select({ id: apiKeys.id, status: apiKeys.status })
        .from(apiKeys)
        .where(eq(apiKeys.userUid, userUid)),
      getUserMonthlyQuotaStatus(userUid),
    ]);

    const totalRequests = logs.length;
    const totalTokens = logs.reduce((acc, l) => acc + l.totalTokens, 0);
    const avgLatencyMs =
      totalRequests > 0
        ? Math.round(
            logs.reduce((acc, l) => acc + l.latencyMs, 0) / totalRequests
          )
        : 0;
    const activeKeys = keys.filter((k) => k.status === "active").length;

    const endpointMap = new Map<
      string,
      { endpoint: string; requests: number; tokens: number; latencySum: number }
    >();
    const modelMap = new Map<
      string,
      { modelId: string; requests: number; tokens: number; latencySum: number }
    >();

    for (const log of logs) {
      const cur = endpointMap.get(log.endpoint) ?? {
        endpoint: log.endpoint,
        requests: 0,
        tokens: 0,
        latencySum: 0,
      };
      cur.requests += 1;
      cur.tokens += log.totalTokens;
      cur.latencySum += log.latencyMs;
      endpointMap.set(log.endpoint, cur);

      const mod = modelMap.get(log.modelId) ?? {
        modelId: log.modelId,
        requests: 0,
        tokens: 0,
        latencySum: 0,
      };
      mod.requests += 1;
      mod.tokens += log.totalTokens;
      mod.latencySum += log.latencyMs;
      modelMap.set(log.modelId, mod);
    }

    const byEndpoint = Array.from(endpointMap.values()).map((item) => ({
      endpoint: item.endpoint,
      requests: item.requests,
      tokens: item.tokens,
      avgLatencyMs: Math.round(item.latencySum / Math.max(1, item.requests)),
    }));

    const byModel = Array.from(modelMap.values()).map((item) => ({
      modelId: item.modelId,
      requests: item.requests,
      tokens: item.tokens,
      avgLatencyMs: Math.round(item.latencySum / Math.max(1, item.requests)),
    }));

    const dayBuckets = new Map<
      string,
      { date: string; requests: number; tokens: number; avgLatencyMs: number; latencySum: number }
    >();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      dayBuckets.set(iso, {
        date: iso,
        requests: 0,
        tokens: 0,
        avgLatencyMs: 0,
        latencySum: 0,
      });
    }

    for (const log of logs) {
      const iso = log.createdAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(iso);
      if (bucket) {
        bucket.requests += 1;
        bucket.tokens += log.totalTokens;
        bucket.latencySum += log.latencyMs;
      }
    }

    const dailySeries = Array.from(dayBuckets.values()).map((b) => ({
      date: b.date,
      label: b.date.slice(5),
      requests: b.requests,
      tokens: b.tokens,
      avgLatencyMs:
        b.requests > 0 ? Math.round(b.latencySum / b.requests) : 0,
    }));

    const recentLogs = logs.slice(0, 12).map((l) => ({
      id: l.id,
      endpoint: l.endpoint,
      modelId: l.modelId,
      authMode: l.authMode,
      statusCode: l.statusCode,
      latencyMs: l.latencyMs,
      totalTokens: l.totalTokens,
      createdAt: l.createdAt.toISOString(),
    }));

    return {
      quota,
      totals: {
        totalRequests,
        totalTokens,
        avgLatencyMs,
        activeKeys,
      },
      byEndpoint,
      byModel,
      dailySeries,
      recentLogs,
    };
  } catch (error) {
    console.error("Failed to compute usage telemetry:", error);
    throw new Error("Unable to load usage telemetry.", { cause: error });
  }
}

export async function getLiveBenchmarkTelemetry() {
  const since = new Date(Date.now() - 30 * 86400000);
  try {
    const rows = await db
      .select({
        modelId: usageLogs.modelId,
        requests: sql<number>`count(*)::int`,
        avgLatencyMs: sql<number>`coalesce(round(avg(${usageLogs.latencyMs})), 0)::int`,
        successCount: sql<number>`sum(case when ${usageLogs.statusCode} < 400 then 1 else 0 end)::int`,
      })
      .from(usageLogs)
      .where(gte(usageLogs.createdAt, since))
      .groupBy(usageLogs.modelId);

    const totalCalls = rows.reduce((acc, r) => acc + Number(r.requests), 0);
    return {
      windowDays: 30,
      totalCalls,
      routes: rows.map((r) => ({
        modelId: r.modelId,
        requests: Number(r.requests),
        avgLatencyMs: Number(r.avgLatencyMs),
        successRatePct:
          Number(r.requests) > 0
            ? Math.round((Number(r.successCount) / Number(r.requests)) * 1000) /
              10
            : 100,
      })),
    };
  } catch (error) {
    console.error("Failed to aggregate live benchmark telemetry:", error);
    return {
      windowDays: 30,
      totalCalls: 0,
      routes: [],
    };
  }
}

export function normalizeWaPhone(raw: string): string {
  return String(raw || "").replace(/[^\d]/g, "").slice(0, 15);
}

export function hashWaPhone(digits: string): string {
  return crypto.createHash("sha256").update(`wa:${digits}`).digest("hex");
}

export function maskWaPhone(digits: string): string {
  if (digits.length <= 4) return `+••• ${digits}`;
  return `+${digits.slice(0, 2)} ••• ••${digits.slice(-4)}`;
}

export async function createWhatsappPairingCode(userUid: string): Promise<{
  code: string;
  expiresAt: string;
}> {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  const codeHash = hashSecret(`pair:${code}`);
  const expiresAt = new Date(Date.now() + 10 * 60_000);

  await db
    .delete(whatsappPairingCodes)
    .where(eq(whatsappPairingCodes.userUid, userUid));

  await db.insert(whatsappPairingCodes).values({
    id: `pair-${crypto.randomUUID()}`,
    userUid,
    codeHash,
    expiresAt,
  });

  return { code, expiresAt: expiresAt.toISOString() };
}

export async function redeemWhatsappPairingCode(
  rawCode: string,
  rawPhone: string
): Promise<
  | { ok: true; userUid: string; waPhoneMasked: string }
  | { ok: false; reason: string }
> {
  const cleanCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const digits = normalizeWaPhone(rawPhone);
  if (!cleanCode || cleanCode.length !== 6) {
    return { ok: false, reason: "Invalid pairing code format." };
  }
  if (digits.length < 7) {
    return { ok: false, reason: "Invalid sender phone number." };
  }

  const codeHash = hashSecret(`pair:${cleanCode}`);
  const rows = await db
    .select()
    .from(whatsappPairingCodes)
    .where(eq(whatsappPairingCodes.codeHash, codeHash))
    .limit(1);

  const record = rows[0];
  if (!record || record.usedAt) {
    return { ok: false, reason: "This pairing code was not found or already used." };
  }
  if (record.expiresAt.getTime() < Date.now()) {
    return {
      ok: false,
      reason: "This pairing code expired. Generate a fresh code in WurieAI Platform.",
    };
  }

  const waPhoneHash = hashWaPhone(digits);
  const waPhoneMasked = maskWaPhone(digits);
  const now = new Date();

  await db
    .update(whatsappPairingCodes)
    .set({ usedAt: now })
    .where(eq(whatsappPairingCodes.id, record.id));

  await db
    .delete(whatsappLinks)
    .where(eq(whatsappLinks.waPhoneHash, waPhoneHash));

  await db
    .insert(whatsappLinks)
    .values({
      id: `walink-${crypto.randomUUID()}`,
      userUid: record.userUid,
      waPhoneHash,
      waPhoneMasked,
      activeSessionId: `wa-${crypto.randomUUID()}`,
      syncToWeb: true,
      voiceRepliesEnabled: true,
      linkedAt: now,
      lastMessageAt: now,
    })
    .onConflictDoUpdate({
      target: whatsappLinks.userUid,
      set: {
        waPhoneHash,
        waPhoneMasked,
        linkedAt: now,
        lastMessageAt: now,
      },
    });

  return { ok: true, userUid: record.userUid, waPhoneMasked };
}

export async function getWhatsappLinkByPhoneHash(waPhoneHash: string) {
  const rows = await db
    .select()
    .from(whatsappLinks)
    .where(eq(whatsappLinks.waPhoneHash, waPhoneHash))
    .limit(1);
  return rows[0] ?? null;
}

export async function touchWhatsappLinkSession(
  waPhoneHash: string,
  activeSessionId: string
) {
  await db
    .update(whatsappLinks)
    .set({
      activeSessionId,
      lastMessageAt: new Date(),
    })
    .where(eq(whatsappLinks.waPhoneHash, waPhoneHash));
}

export async function getUserWhatsappStatus(userUid: string) {
  const [links, pairingRows, events] = await Promise.all([
    db
      .select()
      .from(whatsappLinks)
      .where(eq(whatsappLinks.userUid, userUid))
      .limit(1),
    db
      .select()
      .from(whatsappPairingCodes)
      .where(eq(whatsappPairingCodes.userUid, userUid))
      .orderBy(desc(whatsappPairingCodes.createdAt))
      .limit(1),
    db
      .select()
      .from(whatsappEvents)
      .where(eq(whatsappEvents.userUid, userUid))
      .orderBy(desc(whatsappEvents.createdAt))
      .limit(15),
  ]);

  const link = links[0];
  const latestPairing = pairingRows[0];
  const activePairing =
    latestPairing &&
    !latestPairing.usedAt &&
    latestPairing.expiresAt.getTime() > Date.now()
      ? { expiresAt: latestPairing.expiresAt.toISOString() }
      : null;

  return {
    linked: Boolean(link),
    link: link
      ? {
          waPhoneMasked: link.waPhoneMasked,
          activeSessionId: link.activeSessionId,
          syncToWeb: link.syncToWeb,
          voiceRepliesEnabled: link.voiceRepliesEnabled,
          linkedAt: link.linkedAt.toISOString(),
          lastMessageAt: link.lastMessageAt
            ? link.lastMessageAt.toISOString()
            : null,
        }
      : null,
    activePairing,
    recentEvents: events.map((ev) => ({
      messageId: ev.messageId,
      waPhoneMasked: ev.waPhoneMasked,
      messageType: ev.messageType,
      status: ev.status,
      latencyMs: ev.latencyMs,
      errorDetail: ev.errorDetail,
      createdAt: ev.createdAt.toISOString(),
    })),
  };
}

export async function updateWhatsappPreferences(
  userUid: string,
  patch: { syncToWeb?: boolean; voiceRepliesEnabled?: boolean }
) {
  const updates: Partial<typeof whatsappLinks.$inferInsert> = {};
  if (typeof patch.syncToWeb === "boolean") {
    updates.syncToWeb = patch.syncToWeb;
  }
  if (typeof patch.voiceRepliesEnabled === "boolean") {
    updates.voiceRepliesEnabled = patch.voiceRepliesEnabled;
  }
  if (Object.keys(updates).length === 0) return null;

  const updated = await db
    .update(whatsappLinks)
    .set(updates)
    .where(eq(whatsappLinks.userUid, userUid))
    .returning();
  return updated[0] ?? null;
}

export async function unlinkWhatsappAccount(userUid: string): Promise<boolean> {
  const deleted = await db
    .delete(whatsappLinks)
    .where(eq(whatsappLinks.userUid, userUid))
    .returning({ id: whatsappLinks.id });
  return deleted.length > 0;
}

export async function claimWhatsappWebhookMessage(input: {
  messageId: string;
  waPhoneHash: string;
  waPhoneMasked: string;
  userUid?: string | null;
  messageType: string;
}): Promise<boolean> {
  const inserted = await db
    .insert(whatsappEvents)
    .values({
      messageId: input.messageId,
      waPhoneHash: input.waPhoneHash,
      waPhoneMasked: input.waPhoneMasked,
      userUid: input.userUid ?? null,
      messageType: input.messageType,
      status: "processing",
    })
    .onConflictDoNothing({ target: whatsappEvents.messageId })
    .returning({ messageId: whatsappEvents.messageId });

  return inserted.length > 0;
}

export async function updateWhatsappWebhookEvent(
  messageId: string,
  patch: {
    status: "replied" | "linked" | "failed" | "ignored";
    userUid?: string | null;
    latencyMs?: number;
    errorDetail?: string | null;
  }
) {
  await db
    .update(whatsappEvents)
    .set({
      status: patch.status,
      ...(patch.userUid !== undefined ? { userUid: patch.userUid } : {}),
      ...(patch.latencyMs !== undefined ? { latencyMs: patch.latencyMs } : {}),
      ...(patch.errorDetail !== undefined
        ? { errorDetail: patch.errorDetail }
        : {}),
    })
    .where(eq(whatsappEvents.messageId, messageId));
}

export async function getSessionRecentHistory(
  sessionId: string,
  limit = 12
): Promise<Array<{ role: "user" | "assistant"; content: string }>> {
  const rows = await db
    .select({
      role: chatMessages.role,
      content: chatMessages.content,
    })
    .from(chatMessages)
    .where(eq(chatMessages.sessionId, sessionId))
    .orderBy(desc(chatMessages.createdAt))
    .limit(limit);

  return rows.reverse().map((r) => ({
    role: r.role === "assistant" ? "assistant" : "user",
    content: r.content,
  }));
}

export async function checkSharedRateLimit(
  bucketKey: string,
  windowMs: number,
  maxRequests: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowMs);

  const rows = await db
    .insert(rateLimitBuckets)
    .values({
      bucketKey,
      count: 1,
      windowResetAt: nextReset,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: rateLimitBuckets.bucketKey,
      set: {
        count: sql`CASE WHEN ${rateLimitBuckets.windowResetAt} <= ${now} THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
        windowResetAt: sql`CASE WHEN ${rateLimitBuckets.windowResetAt} <= ${now} THEN ${nextReset} ELSE ${rateLimitBuckets.windowResetAt} END`,
        updatedAt: now,
      },
    })
    .returning({
      count: rateLimitBuckets.count,
      windowResetAt: rateLimitBuckets.windowResetAt,
    });

  if (Math.random() < 0.025) {
    const staleBefore = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    void db
      .delete(rateLimitBuckets)
      .where(lt(rateLimitBuckets.windowResetAt, staleBefore))
      .catch(() => {});
  }

  const row = rows[0];
  if (!row) {
    return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSeconds: 0 };
  }

  const count = Number(row.count);
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((row.windowResetAt.getTime() - now.getTime()) / 1000)
  );

  if (count > maxRequests) {
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - count),
    retryAfterSeconds: 0,
  };
}

export async function createLanguageContribution(input: {
  userUid: string;
  language: string;
  sourceText: string;
  correctedText: string;
  contextNotes?: string;
  audioBase64?: string | null;
  audioMimeType?: string | null;
  tokensAwarded: number;
}) {
  const id = `contrib-${crypto.randomUUID()}`;
  const hasAudio = Boolean(input.audioBase64 && input.audioMimeType);

  const inserted = await db
    .insert(languageContributions)
    .values({
      id,
      userUid: input.userUid,
      language: input.language,
      sourceText: input.sourceText,
      correctedText: input.correctedText,
      contextNotes: input.contextNotes ?? "",
      audioBase64: hasAudio ? input.audioBase64 ?? null : null,
      audioMimeType: hasAudio ? input.audioMimeType ?? null : null,
      hasAudio,
      tokensAwarded: input.tokensAwarded,
      status: "verified",
    })
    .returning({
      id: languageContributions.id,
      language: languageContributions.language,
      sourceText: languageContributions.sourceText,
      correctedText: languageContributions.correctedText,
      hasAudio: languageContributions.hasAudio,
      tokensAwarded: languageContributions.tokensAwarded,
      status: languageContributions.status,
      createdAt: languageContributions.createdAt,
    });

  if (input.tokensAwarded > 0) {
    await db
      .update(users)
      .set({
        bonusQuotaTokens: sql`${users.bonusQuotaTokens} + ${input.tokensAwarded}`,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, input.userUid));
  }

  const row = inserted[0];
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getLanguageContributionsSummary(userUid?: string | null) {
  const [byLangRows, myRows, userRows, reviewTotals] = await Promise.all([
    db
      .select({
        language: languageContributions.language,
        totalCount: sql<number>`count(*)::int`,
        audioCount: sql<number>`sum(case when ${languageContributions.hasAudio} then 1 else 0 end)::int`,
        approvedCount: sql<number>`sum(case when ${languageContributions.status} = 'approved' then 1 else 0 end)::int`,
        reviewVotesCount: sql<number>`coalesce(sum(${languageContributions.upvotesCount} + ${languageContributions.flagsCount}), 0)::int`,
      })
      .from(languageContributions)
      .groupBy(languageContributions.language),
    userUid
      ? db
          .select({
            id: languageContributions.id,
            language: languageContributions.language,
            sourceText: languageContributions.sourceText,
            correctedText: languageContributions.correctedText,
            hasAudio: languageContributions.hasAudio,
            tokensAwarded: languageContributions.tokensAwarded,
            status: languageContributions.status,
            upvotesCount: languageContributions.upvotesCount,
            flagsCount: languageContributions.flagsCount,
            createdAt: languageContributions.createdAt,
          })
          .from(languageContributions)
          .where(eq(languageContributions.userUid, userUid))
          .orderBy(desc(languageContributions.createdAt))
          .limit(15)
      : Promise.resolve([]),
    userUid
      ? db
          .select({ bonusQuotaTokens: users.bonusQuotaTokens })
          .from(users)
          .where(eq(users.uid, userUid))
          .limit(1)
      : Promise.resolve([]),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(dialectReviews),
  ]);

  const totalCount = byLangRows.reduce((acc, r) => acc + Number(r.totalCount), 0);
  const totalAudioCount = byLangRows.reduce(
    (acc, r) => acc + Number(r.audioCount),
    0
  );
  const totalApprovedCount = byLangRows.reduce(
    (acc, r) => acc + Number(r.approvedCount),
    0
  );

  return {
    totalCount,
    totalAudioCount,
    totalApprovedCount,
    totalReviewVotes: Number(reviewTotals[0]?.count ?? 0),
    byLanguage: byLangRows
      .map((r) => ({
        language: r.language,
        totalCount: Number(r.totalCount),
        audioCount: Number(r.audioCount),
        approvedCount: Number(r.approvedCount),
        reviewVotesCount: Number(r.reviewVotesCount),
      }))
      .sort((a, b) => b.totalCount - a.totalCount),
    bonusQuotaTokens: Number(userRows[0]?.bonusQuotaTokens ?? 0),
    myContributions: myRows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function listUserAgentWorkflows(userUid: string) {
  const rows = await db
    .select({
      id: agentWorkflows.id,
      name: agentWorkflows.name,
      triggerChannel: agentWorkflows.triggerChannel,
      webhookUrl: agentWorkflows.webhookUrl,
      webhookSecretHint: agentWorkflows.webhookSecretHint,
      autoCanvasReport: agentWorkflows.autoCanvasReport,
      enabled: agentWorkflows.enabled,
      createdAt: agentWorkflows.createdAt,
      updatedAt: agentWorkflows.updatedAt,
    })
    .from(agentWorkflows)
    .where(eq(agentWorkflows.userUid, userUid))
    .orderBy(desc(agentWorkflows.createdAt))
    .limit(20);

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function createUserAgentWorkflow(input: {
  userUid: string;
  name: string;
  triggerChannel: "all" | "web" | "whatsapp";
  webhookUrl?: string | null;
  autoCanvasReport?: boolean;
}) {
  const id = `wf-${crypto.randomUUID()}`;
  const cleanUrl = input.webhookUrl?.trim() || null;
  const plainSecret = cleanUrl
    ? `whsec_${crypto.randomBytes(18).toString("hex")}`
    : null;
  const secretHint = plainSecret ? `••••${plainSecret.slice(-4)}` : null;

  const inserted = await db
    .insert(agentWorkflows)
    .values({
      id,
      userUid: input.userUid,
      name: input.name,
      triggerChannel: input.triggerChannel,
      webhookUrl: cleanUrl,
      webhookSecret: plainSecret,
      webhookSecretHint: secretHint,
      autoCanvasReport: input.autoCanvasReport ?? true,
      enabled: true,
    })
    .returning({
      id: agentWorkflows.id,
      name: agentWorkflows.name,
      triggerChannel: agentWorkflows.triggerChannel,
      webhookUrl: agentWorkflows.webhookUrl,
      webhookSecretHint: agentWorkflows.webhookSecretHint,
      autoCanvasReport: agentWorkflows.autoCanvasReport,
      enabled: agentWorkflows.enabled,
      createdAt: agentWorkflows.createdAt,
      updatedAt: agentWorkflows.updatedAt,
    });

  const row = inserted[0];
  return {
    workflow: {
      ...row,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    },
    signingSecret: plainSecret,
  };
}

export async function updateUserAgentWorkflow(
  id: string,
  userUid: string,
  patch: {
    enabled?: boolean;
    autoCanvasReport?: boolean;
    triggerChannel?: "all" | "web" | "whatsapp";
  }
) {
  const updates: Partial<typeof agentWorkflows.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (typeof patch.enabled === "boolean") updates.enabled = patch.enabled;
  if (typeof patch.autoCanvasReport === "boolean") {
    updates.autoCanvasReport = patch.autoCanvasReport;
  }
  if (patch.triggerChannel) updates.triggerChannel = patch.triggerChannel;

  const updated = await db
    .update(agentWorkflows)
    .set(updates)
    .where(and(eq(agentWorkflows.id, id), eq(agentWorkflows.userUid, userUid)))
    .returning({
      id: agentWorkflows.id,
      name: agentWorkflows.name,
      triggerChannel: agentWorkflows.triggerChannel,
      webhookUrl: agentWorkflows.webhookUrl,
      webhookSecretHint: agentWorkflows.webhookSecretHint,
      autoCanvasReport: agentWorkflows.autoCanvasReport,
      enabled: agentWorkflows.enabled,
      createdAt: agentWorkflows.createdAt,
      updatedAt: agentWorkflows.updatedAt,
    });

  const row = updated[0];
  return row
    ? {
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }
    : null;
}

export async function deleteUserAgentWorkflow(
  id: string,
  userUid: string
): Promise<boolean> {
  const deleted = await db
    .delete(agentWorkflows)
    .where(and(eq(agentWorkflows.id, id), eq(agentWorkflows.userUid, userUid)))
    .returning({ id: agentWorkflows.id });
  return deleted.length > 0;
}

export async function getMatchingActiveWorkflows(
  userUid: string,
  channel: "web" | "whatsapp"
) {
  const rows = await db
    .select()
    .from(agentWorkflows)
    .where(
      and(eq(agentWorkflows.userUid, userUid), eq(agentWorkflows.enabled, true))
    );

  return rows.filter(
    (wf) => wf.triggerChannel === "all" || wf.triggerChannel === channel
  );
}

export async function saveAgentRun(input: {
  id: string;
  userUid?: string | null;
  workflowId?: string | null;
  channel: "web" | "whatsapp";
  goal: string;
  detectedLanguage: string;
  stepsJson: Array<{
    agent: string;
    role: string;
    status: "completed" | "skipped" | "failed";
    summary: string;
    latencyMs: number;
  }>;
  extractedJson: Record<string, unknown> | null;
  canvasReportHtml: string | null;
  webhookStatus: string;
  finalReply: string;
  totalLatencyMs: number;
}) {
  await db.insert(agentRuns).values({
    id: input.id,
    userUid: input.userUid ?? null,
    workflowId: input.workflowId ?? null,
    channel: input.channel,
    goal: input.goal.slice(0, 2000),
    detectedLanguage: input.detectedLanguage.slice(0, 40),
    stepsJson: input.stepsJson,
    extractedJson: input.extractedJson,
    canvasReportHtml: input.canvasReportHtml,
    webhookStatus: input.webhookStatus,
    finalReply: input.finalReply,
    totalLatencyMs: Math.max(1, Math.round(input.totalLatencyMs)),
  });
}

export async function listUserAgentRuns(userUid: string) {
  const rows = await db
    .select({
      id: agentRuns.id,
      workflowId: agentRuns.workflowId,
      channel: agentRuns.channel,
      goal: agentRuns.goal,
      detectedLanguage: agentRuns.detectedLanguage,
      stepsJson: agentRuns.stepsJson,
      extractedJson: agentRuns.extractedJson,
      webhookStatus: agentRuns.webhookStatus,
      finalReply: agentRuns.finalReply,
      totalLatencyMs: agentRuns.totalLatencyMs,
      createdAt: agentRuns.createdAt,
    })
    .from(agentRuns)
    .where(eq(agentRuns.userUid, userUid))
    .orderBy(desc(agentRuns.createdAt))
    .limit(15);

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));
}

// Founder Command & Dialect Dataset Console
export async function getAdminPlatformOverview() {
  const [
    userCounts,
    keyCounts,
    usageTotals,
    contribStats,
    agentRunCount,
    pilotCount,
    recentRuns,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(users),
    db
      .select({
        active: sql<number>`sum(case when ${apiKeys.status} = 'active' then 1 else 0 end)::int`,
        total: sql<number>`count(*)::int`,
      })
      .from(apiKeys),
    db
      .select({
        requests: sql<number>`count(*)::int`,
        tokens: sql<number>`coalesce(sum(${usageLogs.totalTokens}), 0)::int`,
      })
      .from(usageLogs),
    db
      .select({
        status: languageContributions.status,
        count: sql<number>`count(*)::int`,
        audioCount: sql<number>`sum(case when ${languageContributions.hasAudio} then 1 else 0 end)::int`,
      })
      .from(languageContributions)
      .groupBy(languageContributions.status),
    db.select({ count: sql<number>`count(*)::int` }).from(agentRuns),
    db.select({ count: sql<number>`count(*)::int` }).from(pilotRequests),
    db
      .select({
        id: agentRuns.id,
        channel: agentRuns.channel,
        goal: agentRuns.goal,
        detectedLanguage: agentRuns.detectedLanguage,
        webhookStatus: agentRuns.webhookStatus,
        totalLatencyMs: agentRuns.totalLatencyMs,
        createdAt: agentRuns.createdAt,
      })
      .from(agentRuns)
      .orderBy(desc(agentRuns.createdAt))
      .limit(15),
  ]);

  const contribByStatus = contribStats.reduce<Record<string, number>>(
    (acc, row) => {
      acc[row.status] = Number(row.count);
      return acc;
    },
    {}
  );
  const totalContributions = contribStats.reduce(
    (acc, row) => acc + Number(row.count),
    0
  );
  const totalAudioClips = contribStats.reduce(
    (acc, row) => acc + Number(row.audioCount),
    0
  );

  return {
    usersCount: Number(userCounts[0]?.count ?? 0),
    activeApiKeys: Number(keyCounts[0]?.active ?? 0),
    totalApiKeys: Number(keyCounts[0]?.total ?? 0),
    totalRequests: Number(usageTotals[0]?.requests ?? 0),
    totalTokens: Number(usageTotals[0]?.tokens ?? 0),
    totalContributions,
    totalAudioClips,
    contribByStatus,
    totalAgentRuns: Number(agentRunCount[0]?.count ?? 0),
    totalPilotRequests: Number(pilotCount[0]?.count ?? 0),
    recentAgentRuns: recentRuns.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function listAdminLanguageContributions(statusFilter?: string) {
  const cleanFilter =
    statusFilter && statusFilter !== "all" ? statusFilter.trim() : null;

  const baseQuery = db
    .select({
      id: languageContributions.id,
      language: languageContributions.language,
      sourceText: languageContributions.sourceText,
      correctedText: languageContributions.correctedText,
      contextNotes: languageContributions.contextNotes,
      hasAudio: languageContributions.hasAudio,
      audioMimeType: languageContributions.audioMimeType,
      tokensAwarded: languageContributions.tokensAwarded,
      status: languageContributions.status,
      reviewedBy: languageContributions.reviewedBy,
      reviewedAt: languageContributions.reviewedAt,
      expertSignedBy: languageContributions.expertSignedBy,
      createdAt: languageContributions.createdAt,
      contributorEmail: users.email,
      contributorName: users.displayName,
    })
    .from(languageContributions)
    .leftJoin(users, eq(languageContributions.userUid, users.uid));

  const rows = cleanFilter
    ? await baseQuery
        .where(eq(languageContributions.status, cleanFilter))
        .orderBy(desc(languageContributions.createdAt))
        .limit(100)
    : await baseQuery.orderBy(desc(languageContributions.createdAt)).limit(100);

  return rows.map((r) => ({
    ...r,
    reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getAdminContributionAudio(id: string) {
  const rows = await db
    .select({
      id: languageContributions.id,
      audioBase64: languageContributions.audioBase64,
      audioMimeType: languageContributions.audioMimeType,
      hasAudio: languageContributions.hasAudio,
    })
    .from(languageContributions)
    .where(eq(languageContributions.id, id))
    .limit(1);

  return rows[0] ?? null;
}

export async function updateAdminContributionStatus(
  id: string,
  status: "approved" | "flagged" | "verified",
  reviewerEmail: string
) {
  const updated = await db
    .update(languageContributions)
    .set({
      status,
      reviewedBy: reviewerEmail,
      reviewedAt: new Date(),
    })
    .where(eq(languageContributions.id, id))
    .returning({
      id: languageContributions.id,
      status: languageContributions.status,
      reviewedBy: languageContributions.reviewedBy,
      reviewedAt: languageContributions.reviewedAt,
    });

  const row = updated[0];
  return row
    ? {
        ...row,
        reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      }
    : null;
}

export async function exportApprovedDialectDataset(languageFilter?: string) {
  const whereCond =
    languageFilter && languageFilter !== "all"
      ? and(
          inArray(languageContributions.status, ["approved", "verified"]),
          eq(languageContributions.language, languageFilter)
        )
      : inArray(languageContributions.status, ["approved", "verified"]);

  const rows = await db
    .select({
      id: languageContributions.id,
      language: languageContributions.language,
      sourceText: languageContributions.sourceText,
      correctedText: languageContributions.correctedText,
      contextNotes: languageContributions.contextNotes,
      hasAudio: languageContributions.hasAudio,
      status: languageContributions.status,
      createdAt: languageContributions.createdAt,
    })
    .from(languageContributions)
    .where(whereCond)
    .orderBy(desc(languageContributions.createdAt))
    .limit(2000);

  return rows.map((r) => ({
    id: r.id,
    language: r.language,
    source_text: r.sourceText,
    target_text: r.correctedText,
    context_notes: r.contextNotes,
    has_audio: r.hasAudio,
    status: r.status,
    created_at: r.createdAt.toISOString(),
  }));
}

// Organizations & Multi-Seat Team Workspaces
function slugifyOrgName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "wurie-org"}-${suffix}`;
}

export async function listUserOrganizations(
  userUid: string,
  userEmail?: string | null
) {
  const cleanEmail = userEmail?.trim().toLowerCase() || "";
  const memberRows = await db
    .select({ orgId: orgMembers.orgId })
    .from(orgMembers)
    .where(
      cleanEmail
        ? or(
            eq(orgMembers.userUid, userUid),
            sql`lower(${orgMembers.email}) = ${cleanEmail}`
          )
        : eq(orgMembers.userUid, userUid)
    );

  const memberOrgIds = Array.from(new Set(memberRows.map((m) => m.orgId)));

  const orgRows =
    memberOrgIds.length > 0
      ? await db
          .select()
          .from(organizations)
          .where(
            or(
              eq(organizations.ownerUid, userUid),
              inArray(organizations.id, memberOrgIds)
            )
          )
          .orderBy(desc(organizations.createdAt))
      : await db
          .select()
          .from(organizations)
          .where(eq(organizations.ownerUid, userUid))
          .orderBy(desc(organizations.createdAt));

  if (orgRows.length === 0) return [];

  const orgIds = orgRows.map((o) => o.id);
  const allMembers = await db
    .select({
      id: orgMembers.id,
      orgId: orgMembers.orgId,
      userUid: orgMembers.userUid,
      email: orgMembers.email,
      role: orgMembers.role,
      status: orgMembers.status,
      createdAt: orgMembers.createdAt,
      displayName: users.displayName,
    })
    .from(orgMembers)
    .leftJoin(users, eq(orgMembers.userUid, users.uid))
    .where(inArray(orgMembers.orgId, orgIds))
    .orderBy(asc(orgMembers.createdAt));

  return orgRows.map((org) => {
    const members = allMembers
      .filter((m) => m.orgId === org.id)
      .map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      }));
    const myMembership = members.find(
      (m) =>
        m.userUid === userUid ||
        (cleanEmail && m.email.toLowerCase() === cleanEmail)
    );
    const myRole =
      org.ownerUid === userUid ? "admin" : myMembership?.role || "member";

    return {
      id: org.id,
      name: org.name,
      slug: org.slug,
      ownerUid: org.ownerUid,
      plan: org.plan,
      monthlyQuotaTokens: org.monthlyQuotaTokens,
      myRole,
      members,
      createdAt: org.createdAt.toISOString(),
    };
  });
}

export async function createOrganization(input: {
  userUid: string;
  userEmail: string;
  name: string;
}) {
  const orgId = `org-${crypto.randomUUID()}`;
  const memberId = `mem-${crypto.randomUUID()}`;
  const slug = slugifyOrgName(input.name);

  await db.transaction(async (tx) => {
    await tx.insert(organizations).values({
      id: orgId,
      name: input.name,
      slug,
      ownerUid: input.userUid,
      plan: "developer",
      monthlyQuotaTokens: 500000,
    });

    await tx.insert(orgMembers).values({
      id: memberId,
      orgId,
      userUid: input.userUid,
      email: input.userEmail.toLowerCase(),
      role: "admin",
      status: "active",
      invitedByUid: input.userUid,
    });
  });

  const orgs = await listUserOrganizations(input.userUid, input.userEmail);
  return orgs.find((o) => o.id === orgId) ?? null;
}

async function assertUserCanAdminOrg(
  orgId: string,
  actorUid: string
): Promise<typeof organizations.$inferSelect | null> {
  const orgRows = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, orgId))
    .limit(1);
  const org = orgRows[0];
  if (!org) return null;
  if (org.ownerUid === actorUid) return org;

  const memberRows = await db
    .select()
    .from(orgMembers)
    .where(
      and(
        eq(orgMembers.orgId, orgId),
        eq(orgMembers.userUid, actorUid),
        eq(orgMembers.role, "admin"),
        eq(orgMembers.status, "active")
      )
    )
    .limit(1);
  return memberRows[0] ? org : null;
}

export async function inviteOrganizationMember(input: {
  orgId: string;
  actorUid: string;
  email: string;
  role: "admin" | "operator" | "member";
}) {
  const org = await assertUserCanAdminOrg(input.orgId, input.actorUid);
  if (!org) {
    return { ok: false as const, status: 403, error: "Organization admin access required." };
  }

  const cleanEmail = input.email.trim().toLowerCase();
  const existingMember = await db
    .select()
    .from(orgMembers)
    .where(
      and(
        eq(orgMembers.orgId, input.orgId),
        sql`lower(${orgMembers.email}) = ${cleanEmail}`
      )
    )
    .limit(1);

  if (existingMember[0]) {
    return {
      ok: false as const,
      status: 400,
      error: "This teammate is already a member or invited.",
    };
  }

  const existingUsers = await db
    .select({ uid: users.uid })
    .from(users)
    .where(sql`lower(${users.email}) = ${cleanEmail}`)
    .limit(1);
  const matchedUid = existingUsers[0]?.uid ?? null;

  const memberId = `mem-${crypto.randomUUID()}`;
  const inserted = await db
    .insert(orgMembers)
    .values({
      id: memberId,
      orgId: input.orgId,
      userUid: matchedUid,
      email: cleanEmail,
      role: input.role,
      status: matchedUid ? "active" : "invited",
      invitedByUid: input.actorUid,
    })
    .returning();

  const row = inserted[0];
  return {
    ok: true as const,
    member: {
      ...row,
      createdAt: row.createdAt.toISOString(),
    },
  };
}

export async function updateOrganizationMemberRole(input: {
  orgId: string;
  memberId: string;
  actorUid: string;
  role: "admin" | "operator" | "member";
}) {
  const org = await assertUserCanAdminOrg(input.orgId, input.actorUid);
  if (!org) {
    return { ok: false as const, status: 403, error: "Organization admin access required." };
  }

  const targetRows = await db
    .select()
    .from(orgMembers)
    .where(
      and(eq(orgMembers.id, input.memberId), eq(orgMembers.orgId, input.orgId))
    )
    .limit(1);
  const target = targetRows[0];
  if (!target) {
    return { ok: false as const, status: 404, error: "Member not found." };
  }
  if (target.userUid === org.ownerUid && input.role !== "admin") {
    return {
      ok: false as const,
      status: 400,
      error: "Organization owner must retain admin role.",
    };
  }

  const updated = await db
    .update(orgMembers)
    .set({ role: input.role, updatedAt: new Date() })
    .where(eq(orgMembers.id, input.memberId))
    .returning();

  return { ok: true as const, member: updated[0] };
}

export async function removeOrganizationMember(input: {
  orgId: string;
  memberId: string;
  actorUid: string;
}) {
  const org = await assertUserCanAdminOrg(input.orgId, input.actorUid);
  if (!org) {
    return { ok: false as const, status: 403, error: "Organization admin access required." };
  }

  const targetRows = await db
    .select()
    .from(orgMembers)
    .where(
      and(eq(orgMembers.id, input.memberId), eq(orgMembers.orgId, input.orgId))
    )
    .limit(1);
  const target = targetRows[0];
  if (!target) {
    return { ok: false as const, status: 404, error: "Member not found." };
  }
  if (target.userUid === org.ownerUid) {
    return {
      ok: false as const,
      status: 400,
      error: "Cannot remove the organization owner.",
    };
  }

  await db.delete(orgMembers).where(eq(orgMembers.id, input.memberId));
  return { ok: true as const };
}

// Autonomous Scheduled Agents
export function computeNextScheduleRun(
  cadence: "hourly" | "daily" | "weekly",
  runHourUtc: number,
  fromDate = new Date()
): Date {
  const safeHour = Math.min(23, Math.max(0, Math.floor(runHourUtc)));
  if (cadence === "hourly") {
    return new Date(fromDate.getTime() + 60 * 60 * 1000);
  }
  const next = new Date(
    Date.UTC(
      fromDate.getUTCFullYear(),
      fromDate.getUTCMonth(),
      fromDate.getUTCDate(),
      safeHour,
      0,
      0,
      0
    )
  );
  const stepDays = cadence === "weekly" ? 7 : 1;
  while (next.getTime() <= fromDate.getTime() + 30_000) {
    next.setUTCDate(next.getUTCDate() + stepDays);
  }
  return next;
}

export async function listUserAgentSchedules(userUid: string) {
  const rows = await db
    .select()
    .from(agentSchedules)
    .where(eq(agentSchedules.userUid, userUid))
    .orderBy(desc(agentSchedules.createdAt))
    .limit(20);

  return rows.map((r) => ({
    ...r,
    lastRunAt: r.lastRunAt ? r.lastRunAt.toISOString() : null,
    nextRunAt: r.nextRunAt.toISOString(),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function createUserAgentSchedule(input: {
  userUid: string;
  orgId?: string | null;
  name: string;
  goal: string;
  language: string;
  cadence: "hourly" | "daily" | "weekly";
  runHourUtc: number;
  deliverWhatsapp: boolean;
  deliverWebhook: boolean;
  useWebSearch: boolean;
}) {
  const id = `sched-${crypto.randomUUID()}`;
  const nextRunAt = computeNextScheduleRun(input.cadence, input.runHourUtc);

  const inserted = await db
    .insert(agentSchedules)
    .values({
      id,
      userUid: input.userUid,
      orgId: input.orgId ?? null,
      name: input.name,
      goal: input.goal,
      language: input.language,
      cadence: input.cadence,
      runHourUtc: Math.min(23, Math.max(0, Math.floor(input.runHourUtc))),
      deliverWhatsapp: input.deliverWhatsapp,
      deliverWebhook: input.deliverWebhook,
      useWebSearch: input.useWebSearch,
      enabled: true,
      nextRunAt,
      lastStatus: "scheduled",
    })
    .returning();

  const r = inserted[0];
  return {
    ...r,
    lastRunAt: null,
    nextRunAt: r.nextRunAt.toISOString(),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function getUserAgentScheduleById(id: string, userUid: string) {
  const rows = await db
    .select()
    .from(agentSchedules)
    .where(and(eq(agentSchedules.id, id), eq(agentSchedules.userUid, userUid)))
    .limit(1);
  return rows[0] ?? null;
}

export async function updateUserAgentSchedule(
  id: string,
  userUid: string,
  patch: { enabled?: boolean }
) {
  const existing = await getUserAgentScheduleById(id, userUid);
  if (!existing) return null;

  const updates: Partial<typeof agentSchedules.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (typeof patch.enabled === "boolean") {
    updates.enabled = patch.enabled;
    if (patch.enabled) {
      updates.nextRunAt = computeNextScheduleRun(
        (existing.cadence as "hourly" | "daily" | "weekly") || "daily",
        existing.runHourUtc
      );
    }
  }

  const updated = await db
    .update(agentSchedules)
    .set(updates)
    .where(and(eq(agentSchedules.id, id), eq(agentSchedules.userUid, userUid)))
    .returning();

  const r = updated[0];
  return r
    ? {
        ...r,
        lastRunAt: r.lastRunAt ? r.lastRunAt.toISOString() : null,
        nextRunAt: r.nextRunAt.toISOString(),
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      }
    : null;
}

export async function deleteUserAgentSchedule(
  id: string,
  userUid: string
): Promise<boolean> {
  const deleted = await db
    .delete(agentSchedules)
    .where(and(eq(agentSchedules.id, id), eq(agentSchedules.userUid, userUid)))
    .returning({ id: agentSchedules.id });
  return deleted.length > 0;
}

export async function claimDueAgentSchedules(limit = 4) {
  const now = new Date();
  const dueRows = await db
    .select()
    .from(agentSchedules)
    .where(
      and(eq(agentSchedules.enabled, true), lte(agentSchedules.nextRunAt, now))
    )
    .orderBy(asc(agentSchedules.nextRunAt))
    .limit(limit);

  const claimed: Array<typeof agentSchedules.$inferSelect> = [];
  for (const row of dueRows) {
    const cadence =
      row.cadence === "hourly" || row.cadence === "weekly"
        ? row.cadence
        : "daily";
    const nextRunAt = computeNextScheduleRun(cadence, row.runHourUtc, now);
    const updated = await db
      .update(agentSchedules)
      .set({
        nextRunAt,
        lastRunAt: now,
        lastStatus: "running",
        updatedAt: now,
      })
      .where(
        and(
          eq(agentSchedules.id, row.id),
          eq(agentSchedules.enabled, true),
          lte(agentSchedules.nextRunAt, now)
        )
      )
      .returning();
    if (updated[0]) {
      claimed.push(updated[0]);
    }
  }
  return claimed;
}

export async function markAgentScheduleResult(
  id: string,
  lastStatus: string
) {
  await db
    .update(agentSchedules)
    .set({
      lastRunAt: new Date(),
      lastStatus: lastStatus.slice(0, 40),
      updatedAt: new Date(),
    })
    .where(eq(agentSchedules.id, id));
}

export async function getWhatsappLinkByUserUid(userUid: string) {
  const rows = await db
    .select()
    .from(whatsappLinks)
    .where(eq(whatsappLinks.userUid, userUid))
    .limit(1);
  return rows[0] ?? null;
}

// =========================================================================
// Knowledge Bases (Workspace RAG): Strictly Ownership-Scoped
// =========================================================================

function extractChunkKeywords(text: string): string {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9àâäçéèêëîïôöùûüÿñɓɗƴŋ\s-]/gi, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  const unique = Array.from(new Set(tokens)).slice(0, 60);
  return unique.join(" ");
}

export function chunkTextWithOverlap(
  rawText: string,
  maxChunkChars = 900,
  overlapChars = 140
): string[] {
  const cleaned = rawText.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < cleaned.length && chunks.length < 180) {
    let end = Math.min(cleaned.length, cursor + maxChunkChars);
    if (end < cleaned.length) {
      const lastBreak = Math.max(
        cleaned.lastIndexOf("\n\n", end),
        cleaned.lastIndexOf(". ", end),
        cleaned.lastIndexOf(" ", end)
      );
      if (lastBreak > cursor + Math.floor(maxChunkChars * 0.45)) {
        end = lastBreak + 1;
      }
    }
    const slice = cleaned.slice(cursor, end).trim();
    if (slice) chunks.push(slice);
    if (end >= cleaned.length) break;
    cursor = Math.max(end - overlapChars, cursor + 1);
  }
  return chunks;
}

export async function listUserKnowledgeBases(userUid: string) {
  const kbs = await db
    .select()
    .from(knowledgeBases)
    .where(eq(knowledgeBases.userUid, userUid))
    .orderBy(desc(knowledgeBases.updatedAt))
    .limit(20);

  if (kbs.length === 0) return [];
  const kbIds = kbs.map((k) => k.id);
  const docs = await db
    .select({
      id: knowledgeDocuments.id,
      kbId: knowledgeDocuments.kbId,
      title: knowledgeDocuments.title,
      mimeType: knowledgeDocuments.mimeType,
      charCount: knowledgeDocuments.charCount,
      chunkCount: knowledgeDocuments.chunkCount,
      createdAt: knowledgeDocuments.createdAt,
    })
    .from(knowledgeDocuments)
    .where(
      and(
        eq(knowledgeDocuments.userUid, userUid),
        inArray(knowledgeDocuments.kbId, kbIds)
      )
    )
    .orderBy(desc(knowledgeDocuments.createdAt));

  return kbs.map((kb) => ({
    id: kb.id,
    name: kb.name,
    description: kb.description,
    docCount: kb.docCount,
    createdAt: kb.createdAt.toISOString(),
    updatedAt: kb.updatedAt.toISOString(),
    documents: docs
      .filter((d) => d.kbId === kb.id)
      .map((d) => ({
        ...d,
        createdAt: d.createdAt.toISOString(),
      })),
  }));
}

export async function getUserKnowledgeBaseById(kbId: string, userUid: string) {
  const rows = await db
    .select()
    .from(knowledgeBases)
    .where(and(eq(knowledgeBases.id, kbId), eq(knowledgeBases.userUid, userUid)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createKnowledgeBase(input: {
  userUid: string;
  name: string;
  description: string;
}) {
  const existing = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(knowledgeBases)
    .where(eq(knowledgeBases.userUid, input.userUid));

  if (Number(existing[0]?.count ?? 0) >= 12) {
    throw new Error("KNOWLEDGE_BASE_LIMIT_REACHED");
  }

  const id = `kb-${crypto.randomUUID()}`;
  const inserted = await db
    .insert(knowledgeBases)
    .values({
      id,
      userUid: input.userUid,
      name: input.name,
      description: input.description,
      docCount: 0,
    })
    .returning();
  const row = inserted[0];
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    docCount: row.docCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    documents: [],
  };
}

export async function deleteKnowledgeBase(
  kbId: string,
  userUid: string
): Promise<boolean> {
  const deleted = await db
    .delete(knowledgeBases)
    .where(and(eq(knowledgeBases.id, kbId), eq(knowledgeBases.userUid, userUid)))
    .returning({ id: knowledgeBases.id });
  return deleted.length > 0;
}

export async function addKnowledgeDocumentWithChunks(input: {
  kbId: string;
  userUid: string;
  title: string;
  mimeType: string;
  text: string;
}) {
  const kb = await getUserKnowledgeBaseById(input.kbId, input.userUid);
  if (!kb) {
    throw new Error("KNOWLEDGE_BASE_NOT_FOUND");
  }

  const existingDocs = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(knowledgeDocuments)
    .where(
      and(
        eq(knowledgeDocuments.kbId, input.kbId),
        eq(knowledgeDocuments.userUid, input.userUid)
      )
    );
  if (Number(existingDocs[0]?.count ?? 0) >= 25) {
    throw new Error("DOCUMENT_LIMIT_REACHED");
  }

  const boundedText = input.text.trim().slice(0, 150_000);
  const chunks = chunkTextWithOverlap(boundedText);
  if (chunks.length === 0) {
    throw new Error("EMPTY_DOCUMENT");
  }

  const docId = `kbdoc-${crypto.randomUUID()}`;

  const docRow = await db.transaction(async (tx) => {
    const insertedDoc = await tx
      .insert(knowledgeDocuments)
      .values({
        id: docId,
        kbId: input.kbId,
        userUid: input.userUid,
        title: input.title,
        mimeType: input.mimeType,
        charCount: boundedText.length,
        chunkCount: chunks.length,
      })
      .returning();

    const chunkValues = chunks.map((chunkText, index) => ({
      id: `kbchk-${crypto.randomUUID()}`,
      kbId: input.kbId,
      docId,
      userUid: input.userUid,
      chunkIndex: index,
      content: chunkText,
      keywords: extractChunkKeywords(chunkText),
    }));

    await tx.insert(knowledgeChunks).values(chunkValues);

    await tx
      .update(knowledgeBases)
      .set({
        docCount: sql`${knowledgeBases.docCount} + 1`,
        updatedAt: new Date(),
      })
      .where(
        and(eq(knowledgeBases.id, input.kbId), eq(knowledgeBases.userUid, input.userUid))
      );

    return insertedDoc[0];
  });

  return {
    id: docRow.id,
    kbId: docRow.kbId,
    title: docRow.title,
    mimeType: docRow.mimeType,
    charCount: docRow.charCount,
    chunkCount: docRow.chunkCount,
    createdAt: docRow.createdAt.toISOString(),
  };
}

export async function deleteKnowledgeDocument(
  kbId: string,
  docId: string,
  userUid: string
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const deleted = await tx
      .delete(knowledgeDocuments)
      .where(
        and(
          eq(knowledgeDocuments.id, docId),
          eq(knowledgeDocuments.kbId, kbId),
          eq(knowledgeDocuments.userUid, userUid)
        )
      )
      .returning({ id: knowledgeDocuments.id });
    if (deleted.length === 0) return false;

    await tx
      .update(knowledgeBases)
      .set({
        docCount: sql`greatest(0, ${knowledgeBases.docCount} - 1)`,
        updatedAt: new Date(),
      })
      .where(and(eq(knowledgeBases.id, kbId), eq(knowledgeBases.userUid, userUid)));

    return true;
  });
}

export async function searchKnowledgeChunksForUser(input: {
  kbId: string;
  ownerUid: string;
  query: string;
  limit?: number;
}): Promise<
  Array<{
    docTitle: string;
    chunkIndex: number;
    content: string;
    score: number;
  }>
> {
  const kb = await getUserKnowledgeBaseById(input.kbId, input.ownerUid);
  if (!kb) {
    throw new Error("KNOWLEDGE_BASE_ACCESS_DENIED");
  }

  const rows = await db
    .select({
      chunkIndex: knowledgeChunks.chunkIndex,
      content: knowledgeChunks.content,
      keywords: knowledgeChunks.keywords,
      docTitle: knowledgeDocuments.title,
    })
    .from(knowledgeChunks)
    .innerJoin(
      knowledgeDocuments,
      eq(knowledgeChunks.docId, knowledgeDocuments.id)
    )
    .where(
      and(
        eq(knowledgeChunks.kbId, input.kbId),
        eq(knowledgeChunks.userUid, input.ownerUid)
      )
    )
    .orderBy(asc(knowledgeChunks.chunkIndex))
    .limit(400);

  if (rows.length === 0) return [];

  const queryClean = input.query.toLowerCase().trim();
  const terms = Array.from(
    new Set(
      queryClean
        .replace(/[^a-z0-9àâäçéèêëîïôöùûüÿñɓɗƴŋ\s-]/gi, " ")
        .split(/\s+/)
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 16);

  const scored = rows.map((row) => {
    const haystack = `${row.docTitle} ${row.content}`.toLowerCase();
    let score = 0;
    if (queryClean.length >= 6 && haystack.includes(queryClean.slice(0, 48))) {
      score += 8;
    }
    for (const term of terms) {
      if (row.docTitle.toLowerCase().includes(term)) score += 3;
      if (row.keywords.includes(term)) score += 2;
      if (haystack.includes(term)) score += 1.5;
    }
    return {
      docTitle: row.docTitle,
      chunkIndex: row.chunkIndex,
      content: row.content,
      score,
    };
  });

  const maxResults = Math.min(8, Math.max(1, input.limit ?? 5));
  const matched = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.chunkIndex - b.chunkIndex)
    .slice(0, maxResults);

  if (matched.length > 0) return matched;
  return scored.slice(0, Math.min(3, maxResults));
}

// =========================================================================
// Shareable Public Agent Links & Embeddable Widget
// =========================================================================

function slugifyTitle(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  return base || "agent";
}

export async function listUserPublicAgentLinks(userUid: string) {
  const rows = await db
    .select({
      id: publicAgentLinks.id,
      workflowId: publicAgentLinks.workflowId,
      slug: publicAgentLinks.slug,
      title: publicAgentLinks.title,
      welcomeMessage: publicAgentLinks.welcomeMessage,
      allowedLanguages: publicAgentLinks.allowedLanguages,
      accentColor: publicAgentLinks.accentColor,
      knowledgeBaseId: publicAgentLinks.knowledgeBaseId,
      enabled: publicAgentLinks.enabled,
      totalRuns: publicAgentLinks.totalRuns,
      createdAt: publicAgentLinks.createdAt,
      updatedAt: publicAgentLinks.updatedAt,
      workflowName: agentWorkflows.name,
      workflowEnabled: agentWorkflows.enabled,
    })
    .from(publicAgentLinks)
    .innerJoin(
      agentWorkflows,
      eq(publicAgentLinks.workflowId, agentWorkflows.id)
    )
    .where(eq(publicAgentLinks.userUid, userUid))
    .orderBy(desc(publicAgentLinks.updatedAt));

  return rows.map((r) => ({
    ...r,
    allowedLanguages: r.allowedLanguages
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export async function upsertPublicAgentLink(input: {
  userUid: string;
  workflowId: string;
  title: string;
  welcomeMessage: string;
  allowedLanguages: string[];
  accentColor: string;
  knowledgeBaseId?: string | null;
  enabled: boolean;
}) {
  const wf = await db
    .select()
    .from(agentWorkflows)
    .where(
      and(
        eq(agentWorkflows.id, input.workflowId),
        eq(agentWorkflows.userUid, input.userUid)
      )
    )
    .limit(1);

  if (!wf[0]) {
    throw new Error("WORKFLOW_NOT_FOUND");
  }

  let validatedKbId: string | null = null;
  if (input.knowledgeBaseId) {
    const kb = await getUserKnowledgeBaseById(
      input.knowledgeBaseId,
      input.userUid
    );
    if (!kb) {
      throw new Error("KNOWLEDGE_BASE_NOT_FOUND");
    }
    validatedKbId = kb.id;
  }

  const existing = await db
    .select()
    .from(publicAgentLinks)
    .where(
      and(
        eq(publicAgentLinks.workflowId, input.workflowId),
        eq(publicAgentLinks.userUid, input.userUid)
      )
    )
    .limit(1);

  const safeColor = /^#[0-9a-fA-F]{6}$/.test(input.accentColor)
    ? input.accentColor
    : "#2836D8";
  const langsCsv = input.allowedLanguages.join(",");

  if (existing[0]) {
    const updated = await db
      .update(publicAgentLinks)
      .set({
        title: input.title,
        welcomeMessage: input.welcomeMessage,
        allowedLanguages: langsCsv,
        accentColor: safeColor,
        knowledgeBaseId: validatedKbId,
        enabled: input.enabled,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(publicAgentLinks.id, existing[0].id),
          eq(publicAgentLinks.userUid, input.userUid)
        )
      )
      .returning();
    const r = updated[0];
    return {
      ...r,
      allowedLanguages: r.allowedLanguages
        .split(",")
        .map((l) => l.trim())
        .filter(Boolean),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  const randomSuffix = crypto.randomBytes(4).toString("hex");
  const slug = `${slugifyTitle(input.title)}-${randomSuffix}`;
  const inserted = await db
    .insert(publicAgentLinks)
    .values({
      id: `pag-${crypto.randomUUID()}`,
      workflowId: input.workflowId,
      userUid: input.userUid,
      slug,
      title: input.title,
      welcomeMessage: input.welcomeMessage,
      allowedLanguages: langsCsv,
      accentColor: safeColor,
      knowledgeBaseId: validatedKbId,
      enabled: input.enabled,
    })
    .returning();

  const r = inserted[0];
  return {
    ...r,
    allowedLanguages: r.allowedLanguages
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

export async function deletePublicAgentLink(
  id: string,
  userUid: string
): Promise<boolean> {
  const deleted = await db
    .delete(publicAgentLinks)
    .where(and(eq(publicAgentLinks.id, id), eq(publicAgentLinks.userUid, userUid)))
    .returning({ id: publicAgentLinks.id });
  return deleted.length > 0;
}

export async function getPublicAgentConfigBySlug(slug: string) {
  const rows = await db
    .select({
      slug: publicAgentLinks.slug,
      title: publicAgentLinks.title,
      welcomeMessage: publicAgentLinks.welcomeMessage,
      allowedLanguages: publicAgentLinks.allowedLanguages,
      accentColor: publicAgentLinks.accentColor,
      linkEnabled: publicAgentLinks.enabled,
      workflowEnabled: agentWorkflows.enabled,
      hasKnowledgeBase: sql<boolean>`${publicAgentLinks.knowledgeBaseId} is not null`,
    })
    .from(publicAgentLinks)
    .innerJoin(
      agentWorkflows,
      eq(publicAgentLinks.workflowId, agentWorkflows.id)
    )
    .where(eq(publicAgentLinks.slug, slug))
    .limit(1);

  const row = rows[0];
  if (!row || !row.linkEnabled || !row.workflowEnabled) {
    return null;
  }

  return {
    slug: row.slug,
    title: row.title,
    welcomeMessage: row.welcomeMessage,
    allowedLanguages: row.allowedLanguages
      .split(",")
      .map((l) => l.trim())
      .filter(Boolean),
    accentColor: row.accentColor,
    hasKnowledgeBase: Boolean(row.hasKnowledgeBase),
  };
}

export async function getPublicAgentRuntimeBySlug(slug: string) {
  const rows = await db
    .select({
      link: publicAgentLinks,
      workflow: agentWorkflows,
    })
    .from(publicAgentLinks)
    .innerJoin(
      agentWorkflows,
      eq(publicAgentLinks.workflowId, agentWorkflows.id)
    )
    .where(eq(publicAgentLinks.slug, slug))
    .limit(1);

  const row = rows[0];
  if (!row || !row.link.enabled || !row.workflow.enabled) {
    return null;
  }
  return row;
}

export async function incrementPublicAgentLinkRuns(linkId: string) {
  await db
    .update(publicAgentLinks)
    .set({
      totalRuns: sql`${publicAgentLinks.totalRuns} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(publicAgentLinks.id, linkId));
}

// =========================================================================
// Community Dialect Peer Review Queue (PII-Stripped & Anti-Self-Vote)
// =========================================================================

export async function listCommunityReviewQueue(
  reviewerUid: string,
  languageFilter?: string
) {
  const cleanLang =
    languageFilter && languageFilter !== "All" ? languageFilter.trim() : null;

  const baseCond = and(
    ne(languageContributions.userUid, reviewerUid),
    inArray(languageContributions.status, ["verified", "approved"]),
    notExists(
      db
        .select({ id: dialectReviews.id })
        .from(dialectReviews)
        .where(
          and(
            eq(dialectReviews.contributionId, languageContributions.id),
            eq(dialectReviews.reviewerUid, reviewerUid)
          )
        )
    )
  );

  const whereExpr = cleanLang
    ? and(baseCond, eq(languageContributions.language, cleanLang))
    : baseCond;

  const rows = await db
    .select({
      id: languageContributions.id,
      language: languageContributions.language,
      sourceText: languageContributions.sourceText,
      correctedText: languageContributions.correctedText,
      contextNotes: languageContributions.contextNotes,
      hasAudio: languageContributions.hasAudio,
      status: languageContributions.status,
      upvotesCount: languageContributions.upvotesCount,
      flagsCount: languageContributions.flagsCount,
      createdAt: languageContributions.createdAt,
    })
    .from(languageContributions)
    .where(whereExpr)
    .orderBy(asc(languageContributions.upvotesCount), desc(languageContributions.createdAt))
    .limit(24);

  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getCommunityContributionAudio(id: string) {
  const rows = await db
    .select({
      id: languageContributions.id,
      audioBase64: languageContributions.audioBase64,
      audioMimeType: languageContributions.audioMimeType,
      hasAudio: languageContributions.hasAudio,
      status: languageContributions.status,
    })
    .from(languageContributions)
    .where(eq(languageContributions.id, id))
    .limit(1);

  const row = rows[0];
  if (!row || !row.hasAudio || !row.audioBase64 || row.status === "flagged") {
    return null;
  }
  return {
    id: row.id,
    audioBase64: row.audioBase64,
    audioMimeType: row.audioMimeType || "audio/webm",
  };
}

export async function submitDialectReviewVote(input: {
  contributionId: string;
  reviewerUid: string;
  vote: "accurate" | "needs_fix";
  note?: string;
  rewardTokens: number;
}) {
  return db.transaction(async (tx) => {
    const contribRows = await tx
      .select({
        id: languageContributions.id,
        userUid: languageContributions.userUid,
        status: languageContributions.status,
        upvotesCount: languageContributions.upvotesCount,
        flagsCount: languageContributions.flagsCount,
      })
      .from(languageContributions)
      .where(eq(languageContributions.id, input.contributionId))
      .limit(1);

    const contrib = contribRows[0];
    if (!contrib) {
      throw new Error("CONTRIBUTION_NOT_FOUND");
    }
    if (contrib.userUid === input.reviewerUid) {
      throw new Error("SELF_VOTE_FORBIDDEN");
    }

    const existingVote = await tx
      .select({ id: dialectReviews.id })
      .from(dialectReviews)
      .where(
        and(
          eq(dialectReviews.contributionId, input.contributionId),
          eq(dialectReviews.reviewerUid, input.reviewerUid)
        )
      )
      .limit(1);

    if (existingVote[0]) {
      throw new Error("ALREADY_REVIEWED");
    }

    await tx.insert(dialectReviews).values({
      id: `rev-${crypto.randomUUID()}`,
      contributionId: input.contributionId,
      reviewerUid: input.reviewerUid,
      vote: input.vote,
      note: (input.note || "").slice(0, 300),
    });

    const newUpvotes =
      contrib.upvotesCount + (input.vote === "accurate" ? 1 : 0);
    const newFlags = contrib.flagsCount + (input.vote === "needs_fix" ? 1 : 0);

    let nextStatus = contrib.status;
    if (newFlags >= 3 && newFlags > newUpvotes) {
      nextStatus = "flagged";
    } else if (newUpvotes >= 3 && newFlags === 0 && contrib.status === "verified") {
      nextStatus = "approved";
    }

    const updated = await tx
      .update(languageContributions)
      .set({
        upvotesCount: newUpvotes,
        flagsCount: newFlags,
        status: nextStatus,
      })
      .where(eq(languageContributions.id, input.contributionId))
      .returning({
        id: languageContributions.id,
        status: languageContributions.status,
        upvotesCount: languageContributions.upvotesCount,
        flagsCount: languageContributions.flagsCount,
      });

    if (input.rewardTokens > 0) {
      await tx
        .update(users)
        .set({
          bonusQuotaTokens: sql`${users.bonusQuotaTokens} + ${input.rewardTokens}`,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, input.reviewerUid));
    }

    return updated[0];
  });
}

// =========================================================================
// Live Community-Grounded Dialect Inference Helpers (PII-Stripped)
// =========================================================================

export interface VerifiedDialectExample {
  id: string;
  language: string;
  sourceText: string;
  correctedText: string;
  contextNotes: string;
  status: string;
}

export async function getVerifiedDialectExamples(input: {
  language: string;
  queryText: string;
  limit?: number;
}): Promise<VerifiedDialectExample[]> {
  const normalizedLang = (input.language || "Auto").trim();
  const fulaVariant = resolveFulaVariantFromLabel(normalizedLang);
  const targetLanguages = getDbMatchValuesForLanguage(normalizedLang);

  const rows = await db
    .select({
      id: languageContributions.id,
      language: languageContributions.language,
      sourceText: languageContributions.sourceText,
      correctedText: languageContributions.correctedText,
      contextNotes: languageContributions.contextNotes,
      status: languageContributions.status,
      upvotesCount: languageContributions.upvotesCount,
    })
    .from(languageContributions)
    .where(
      and(
        inArray(languageContributions.language, targetLanguages),
        inArray(languageContributions.status, ["approved", "verified"]),
        eq(languageContributions.flagsCount, 0)
      )
    )
    .orderBy(desc(languageContributions.upvotesCount), desc(languageContributions.createdAt))
    .limit(60);

  if (rows.length === 0) return [];

  const terms = Array.from(
    new Set(
      (input.queryText || "")
        .toLowerCase()
        .replace(/[^a-z0-9àâäçéèêëîïôöùûüÿñɓɗƴŋ\u07C0-\u07FF\u{1E900}-\u{1E95F}\s-]/giu, " ")
        .split(/\s+/)
        .filter((w) => w.length >= 2)
    )
  ).slice(0, 14);

  const scored = rows.map((row) => {
    const haystack =
      `${row.language} ${row.sourceText} ${row.correctedText} ${row.contextNotes}`.toLowerCase();
    let score = row.status === "approved" ? 4 : 1;
    score += Math.min(4, row.upvotesCount);
    if (
      normalizedLang.toLowerCase() !== "auto" &&
      (row.language.toLowerCase() === normalizedLang.toLowerCase() ||
        (fulaVariant &&
          fulaVariant.dbMatchValues.some(
            (v) => v.toLowerCase() === row.language.toLowerCase()
          )))
    ) {
      score += 4;
    }
    for (const term of terms) {
      if (haystack.includes(term)) score += 3;
    }
    return { row, score };
  });

  const maxLimit = Math.min(8, Math.max(1, input.limit ?? 5));
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxLimit)
    .map(({ row }) => ({
      id: row.id,
      language: row.language,
      sourceText: row.sourceText.slice(0, 320),
      correctedText: row.correctedText.slice(0, 320),
      contextNotes: row.contextNotes.slice(0, 160),
      status: row.status,
    }));
}

// =========================================================================
// WurieBench Live Voting & Aggregated Telemetry
// =========================================================================

export async function getBenchVoteSummary() {
  try {
    const rows = await db
      .select({
        caseId: benchVotes.caseId,
        winnerChoice: benchVotes.winnerChoice,
        count: sql<number>`count(*)::int`,
      })
      .from(benchVotes)
      .groupBy(benchVotes.caseId, benchVotes.winnerChoice);

    const byCase: Record<
      string,
      { wurie: number; baseline: number; tie: number; total: number }
    > = {};
    let totalVotes = 0;
    let totalWurieWins = 0;

    for (const r of rows) {
      const cId = r.caseId;
      const cnt = Number(r.count);
      if (!byCase[cId]) {
        byCase[cId] = { wurie: 0, baseline: 0, tie: 0, total: 0 };
      }
      if (r.winnerChoice === "wurie") {
        byCase[cId].wurie += cnt;
        totalWurieWins += cnt;
      } else if (r.winnerChoice === "baseline") {
        byCase[cId].baseline += cnt;
      } else if (r.winnerChoice === "tie") {
        byCase[cId].tie += cnt;
      }
      byCase[cId].total += cnt;
      totalVotes += cnt;
    }

    return {
      totalVotes,
      totalWurieWins,
      byCase,
    };
  } catch (err) {
    console.error("Failed to aggregate bench votes:", err);
    return {
      totalVotes: 0,
      totalWurieWins: 0,
      byCase: {},
    };
  }
}

export async function submitBenchVote(input: {
  caseId: string;
  winnerChoice: "wurie" | "baseline" | "tie";
  voterFingerprint: string;
}) {
  const voterHash = hashSecret(`bench:${input.voterFingerprint}`);
  const voteDay = new Date().toISOString().slice(0, 10);

  await db
    .insert(benchVotes)
    .values({
      id: `bv-${crypto.randomUUID()}`,
      caseId: input.caseId.slice(0, 64),
      winnerChoice: input.winnerChoice,
      voterHash,
      voteDay,
    })
    .onConflictDoUpdate({
      target: [benchVotes.caseId, benchVotes.voterHash, benchVotes.voteDay],
      set: {
        winnerChoice: input.winnerChoice,
      },
    });

  return getBenchVoteSummary();
}

// =========================================================================
// Sponsored Public Wuuri Tier Configuration
// =========================================================================

export interface PublicMonetizationConfig {
  directSponsorsEnabled: boolean;
  adsenseEnabled: boolean;
  adsenseClientId: string;
  adsenseSlotId: string;
  orangeMerchantCode: string;
  orangeMerchantName: string;
}

export interface SponsorCampaignDTO {
  id: string;
  sponsorName: string;
  headline: string;
  bodyText: string;
  ctaLabel: string;
  targetUrl: string;
  categoryTag: string;
  languageTag: string;
  active: boolean;
  priority: number;
  impressionsCount: number;
  clicksCount: number;
  createdAt: string;
  updatedAt: string;
}

let sponsorsSeeded = false;

async function ensureMonetizationInitialized() {
  if (!sponsorsSeeded) {
    sponsorsSeeded = true;
    try {
      const existingConfig = await db
        .select({ id: monetizationConfig.id })
        .from(monetizationConfig)
        .where(eq(monetizationConfig.id, "global"))
        .limit(1);

      if (!existingConfig[0]) {
        const envOrangeMerchant = (
          process.env.ORANGE_MONEY_MERCHANT_CODE || ""
        ).trim();
        await db
          .insert(monetizationConfig)
          .values({
            id: "global",
            directSponsorsEnabled: true,
            adsenseEnabled: false,
            adsenseClientId: "",
            adsenseSlotId: "",
            orangeMerchantCode: envOrangeMerchant,
            orangeMerchantName: "WurieGroup SAS",
          })
          .onConflictDoNothing();
      }
    } catch (err) {
      sponsorsSeeded = false;
      console.error("Failed to initialize monetization defaults:", err);
    }
  }
}

export async function getMonetizationConfig(): Promise<PublicMonetizationConfig> {
  await ensureMonetizationInitialized();
  const rows = await db
    .select()
    .from(monetizationConfig)
    .where(eq(monetizationConfig.id, "global"))
    .limit(1);

  const row = rows[0];
  const envOrangeCode = (process.env.ORANGE_MONEY_MERCHANT_CODE || "").trim();
  if (!row) {
    return {
      directSponsorsEnabled: true,
      adsenseEnabled: false,
      adsenseClientId: "",
      adsenseSlotId: "",
      orangeMerchantCode: envOrangeCode,
      orangeMerchantName: "WurieGroup SAS",
    };
  }
  return {
    directSponsorsEnabled: row.directSponsorsEnabled,
    adsenseEnabled: false,
    adsenseClientId: "",
    adsenseSlotId: "",
    orangeMerchantCode: row.orangeMerchantCode || envOrangeCode,
    orangeMerchantName: row.orangeMerchantName || "WurieGroup SAS",
  };
}

export async function updateMonetizationConfig(input: {
  directSponsorsEnabled: boolean;
  adsenseEnabled: boolean;
  adsenseClientId: string;
  adsenseSlotId: string;
  orangeMerchantCode?: string;
  orangeMerchantName?: string;
  updatedByEmail: string;
}): Promise<PublicMonetizationConfig> {
  await ensureMonetizationInitialized();
  const current = await getMonetizationConfig();
  const nextMerchantCode =
    input.orangeMerchantCode !== undefined
      ? input.orangeMerchantCode
      : current.orangeMerchantCode;
  const nextMerchantName =
    input.orangeMerchantName !== undefined
      ? input.orangeMerchantName
      : current.orangeMerchantName;
  const now = new Date();
  await db
    .insert(monetizationConfig)
    .values({
      id: "global",
      directSponsorsEnabled: input.directSponsorsEnabled,
      adsenseEnabled: input.adsenseEnabled,
      adsenseClientId: input.adsenseClientId,
      adsenseSlotId: input.adsenseSlotId,
      orangeMerchantCode: nextMerchantCode,
      orangeMerchantName: nextMerchantName,
      updatedByEmail: input.updatedByEmail,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: monetizationConfig.id,
      set: {
        directSponsorsEnabled: input.directSponsorsEnabled,
        adsenseEnabled: input.adsenseEnabled,
        adsenseClientId: input.adsenseClientId,
        adsenseSlotId: input.adsenseSlotId,
        orangeMerchantCode: nextMerchantCode,
        orangeMerchantName: nextMerchantName,
        updatedByEmail: input.updatedByEmail,
        updatedAt: now,
      },
    });

  return getMonetizationConfig();
}

function serializeSponsorRow(
  row: typeof sponsorCampaigns.$inferSelect
): SponsorCampaignDTO {
  return {
    id: row.id,
    sponsorName: row.sponsorName,
    headline: row.headline,
    bodyText: row.bodyText,
    ctaLabel: row.ctaLabel,
    targetUrl: row.targetUrl,
    categoryTag: row.categoryTag,
    languageTag: row.languageTag,
    active: row.active,
    priority: row.priority,
    impressionsCount: row.impressionsCount,
    clicksCount: row.clicksCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function matchActiveSponsor(input: {
  category?: string;
  language?: string;
}): Promise<SponsorCampaignDTO | null> {
  await ensureMonetizationInitialized();
  const rows = await db
    .select()
    .from(sponsorCampaigns)
    .where(eq(sponsorCampaigns.active, true))
    .orderBy(asc(sponsorCampaigns.priority), asc(sponsorCampaigns.impressionsCount))
    .limit(40);

  if (rows.length === 0) return null;

  const targetCat = (input.category || "general").trim().toLowerCase();
  const targetLang = (input.language || "all").trim().toLowerCase();

  let best = rows[0];
  let bestScore = -1;

  for (const row of rows) {
    const rCat = row.categoryTag.toLowerCase();
    const rLang = row.languageTag.toLowerCase();

    if (rCat !== "general" && rCat !== targetCat && targetCat !== "general") {
      // Allow fallback only if score beats alternatives, or skip hard mismatch when general exists
    }

    let score = Math.max(0, 100 - row.priority);
    if (rCat === targetCat) score += 40;
    else if (rCat === "general") score += 15;

    if (targetLang !== "all" && targetLang !== "auto" && rLang === targetLang) {
      score += 30;
    } else if (rLang === "all") {
      score += 10;
    }

    if (score > bestScore) {
      bestScore = score;
      best = row;
    }
  }

  return serializeSponsorRow(best);
}

export async function recordSponsorEvent(
  campaignId: string,
  eventType: "impression" | "click"
): Promise<boolean> {
  const result = await db
    .update(sponsorCampaigns)
    .set(
      eventType === "click"
        ? {
            clicksCount: sql`${sponsorCampaigns.clicksCount} + 1`,
            updatedAt: new Date(),
          }
        : {
            impressionsCount: sql`${sponsorCampaigns.impressionsCount} + 1`,
            updatedAt: new Date(),
          }
    )
    .where(and(eq(sponsorCampaigns.id, campaignId), eq(sponsorCampaigns.active, true)))
    .returning({ id: sponsorCampaigns.id });

  return result.length > 0;
}

export async function listAdminSponsorCampaigns(): Promise<
  SponsorCampaignDTO[]
> {
  await ensureMonetizationInitialized();
  const rows = await db
    .select()
    .from(sponsorCampaigns)
    .orderBy(asc(sponsorCampaigns.priority), desc(sponsorCampaigns.createdAt));
  return rows.map(serializeSponsorRow);
}

export async function createAdminSponsorCampaign(input: {
  sponsorName: string;
  headline: string;
  bodyText: string;
  ctaLabel: string;
  targetUrl: string;
  categoryTag: string;
  languageTag: string;
  priority: number;
  active: boolean;
}): Promise<SponsorCampaignDTO> {
  await ensureMonetizationInitialized();
  const inserted = await db
    .insert(sponsorCampaigns)
    .values({
      id: `spn-${crypto.randomUUID().slice(0, 8)}`,
      sponsorName: input.sponsorName,
      headline: input.headline,
      bodyText: input.bodyText,
      ctaLabel: input.ctaLabel,
      targetUrl: input.targetUrl,
      categoryTag: input.categoryTag,
      languageTag: input.languageTag,
      priority: input.priority,
      active: input.active,
    })
    .returning();
  return serializeSponsorRow(inserted[0]);
}

export async function updateAdminSponsorCampaign(
  id: string,
  input: Partial<{
    sponsorName: string;
    headline: string;
    bodyText: string;
    ctaLabel: string;
    targetUrl: string;
    categoryTag: string;
    languageTag: string;
    priority: number;
    active: boolean;
  }>
): Promise<SponsorCampaignDTO | null> {
  const updated = await db
    .update(sponsorCampaigns)
    .set({
      ...input,
      updatedAt: new Date(),
    })
    .where(eq(sponsorCampaigns.id, id))
    .returning();
  return updated[0] ? serializeSponsorRow(updated[0]) : null;
}

export async function deleteAdminSponsorCampaign(id: string): Promise<boolean> {
  const deleted = await db
    .delete(sponsorCampaigns)
    .where(eq(sponsorCampaigns.id, id))
    .returning({ id: sponsorCampaigns.id });
  return deleted.length > 0;
}

// =========================================================================
// Orange Money Guinea (*146#) Prepaid Packs & Atomic Settlement Ledger
// =========================================================================

export interface OrangeMoneyPack {
  id: "starter_gnf" | "pro_gnf" | "growth_gnf";
  name: string;
  amountGnf: number;
  usdApprox: string;
  tokensCredit: number;
  grantsGrowthPlan: boolean;
  summary: string;
}

export const ORANGE_MONEY_PACKS: Record<
  OrangeMoneyPack["id"],
  OrangeMoneyPack
> = {
  starter_gnf: {
    id: "starter_gnf",
    name: "30-Day Sponsor-Free Pass",
    amountGnf: 25_000,
    usdApprox: "~$3",
    tokensCredit: 1_000_000,
    grantsGrowthPlan: false,
    summary: "Removes all text sponsor cards across Wuuri with instant response priority",
  },
  pro_gnf: {
    id: "pro_gnf",
    name: "Pro Sponsor-Free & Doc Pass",
    amountGnf: 75_000,
    usdApprox: "~$8.50",
    tokensCredit: 3_500_000,
    grantsGrowthPlan: false,
    summary: "Sponsor-free workspace + high volume document parsing and voice notes",
  },
  growth_gnf: {
    id: "growth_gnf",
    name: "Team API & Sponsor-Free Pass",
    amountGnf: 250_000,
    usdApprox: "~$29",
    tokensCredit: 5_000_000,
    grantsGrowthPlan: true,
    summary: "Full sponsor-free access + Team API keys with strict zero retention",
  },
};

export interface PaymentOrderDTO {
  id: string;
  orderRef: string;
  provider: string;
  packId: string;
  packName: string;
  amountGnf: number;
  tokensCredit: number;
  grantsGrowthPlan: boolean;
  phoneMasked: string;
  mode: string;
  ussdReceiptRef: string | null;
  status: string;
  reviewedByEmail: string | null;
  paidAt: string | null;
  createdAt: string;
  userEmail?: string;
}

function serializePaymentOrder(
  row: typeof paymentOrders.$inferSelect,
  userEmail?: string
): PaymentOrderDTO {
  const pack =
    ORANGE_MONEY_PACKS[row.packId as OrangeMoneyPack["id"]] ||
    ORANGE_MONEY_PACKS.starter_gnf;
  return {
    id: row.id,
    orderRef: row.orderRef,
    provider: row.provider,
    packId: row.packId,
    packName: pack.name,
    amountGnf: row.amountGnf,
    tokensCredit: row.tokensCredit,
    grantsGrowthPlan: row.grantsGrowthPlan,
    phoneMasked: row.phoneMasked,
    mode: row.mode,
    ussdReceiptRef: row.ussdReceiptRef ?? null,
    status: row.status,
    reviewedByEmail: row.reviewedByEmail ?? null,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    ...(userEmail ? { userEmail } : {}),
  };
}

export async function createOrangeMoneyOrder(input: {
  userUid: string;
  packId: OrangeMoneyPack["id"];
  phoneNormalized: string;
  phoneMasked: string;
  provider?: "orange_money_guinea" | "cinetpay_gnf" | "paycard_gnf";
  mode: "ussd_manual" | "orange_webpay" | "cinetpay" | "paycard";
  orderRef?: string;
  payToken?: string | null;
  notifToken?: string | null;
}): Promise<PaymentOrderDTO> {
  const pack = ORANGE_MONEY_PACKS[input.packId];
  const orderRef =
    input.orderRef ||
    `WR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const notifTokenHash = input.notifToken
    ? hashSecret(`om:${input.notifToken}`)
    : null;
  const phoneHash = hashSecret(`gn-phone:${input.phoneNormalized}`);

  const inserted = await db
    .insert(paymentOrders)
    .values({
      id: `pay-${crypto.randomUUID()}`,
      orderRef,
      userUid: input.userUid,
      provider: input.provider || "orange_money_guinea",
      packId: pack.id,
      amountGnf: pack.amountGnf,
      tokensCredit: pack.tokensCredit,
      grantsGrowthPlan: pack.grantsGrowthPlan,
      phoneMasked: input.phoneMasked,
      phoneHash,
      mode: input.mode,
      payToken: input.payToken ?? null,
      notifTokenHash,
      status: "pending",
    })
    .returning();

  return serializePaymentOrder(inserted[0]);
}

export async function getPaymentOrderRowByRef(orderRef: string) {
  const rows = await db
    .select()
    .from(paymentOrders)
    .where(eq(paymentOrders.orderRef, orderRef))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPaymentOrderRowForUser(
  orderRefOrId: string,
  userUid: string
) {
  const rows = await db
    .select()
    .from(paymentOrders)
    .where(
      and(
        or(
          eq(paymentOrders.id, orderRefOrId),
          eq(paymentOrders.orderRef, orderRefOrId)
        ),
        eq(paymentOrders.userUid, userUid)
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function submitUssdReceiptForOrder(input: {
  orderId: string;
  userUid: string;
  ussdReceiptRef: string;
}): Promise<PaymentOrderDTO | null> {
  const updated = await db
    .update(paymentOrders)
    .set({
      ussdReceiptRef: input.ussdReceiptRef,
      status: "submitted",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(paymentOrders.id, input.orderId),
        eq(paymentOrders.userUid, input.userUid),
        inArray(paymentOrders.status, ["pending", "submitted"])
      )
    )
    .returning();

  return updated[0] ? serializePaymentOrder(updated[0]) : null;
}

export async function listUserPaymentOrders(
  userUid: string
): Promise<PaymentOrderDTO[]> {
  const rows = await db
    .select()
    .from(paymentOrders)
    .where(eq(paymentOrders.userUid, userUid))
    .orderBy(desc(paymentOrders.createdAt))
    .limit(20);
  return rows.map((r) => serializePaymentOrder(r));
}

export async function listAdminPaymentOrders(): Promise<PaymentOrderDTO[]> {
  const rows = await db
    .select({
      order: paymentOrders,
      userEmail: users.email,
    })
    .from(paymentOrders)
    .leftJoin(users, eq(paymentOrders.userUid, users.uid))
    .orderBy(desc(paymentOrders.createdAt))
    .limit(60);

  return rows.map((r) =>
    serializePaymentOrder(r.order, r.userEmail || undefined)
  );
}

export async function settlePaymentOrderAtomically(input: {
  orderId?: string;
  orderRef?: string;
  notifToken?: string;
  reviewedByEmail: string;
}): Promise<{ order: PaymentOrderDTO; alreadyPaid: boolean } | null> {
  return db.transaction(async (tx) => {
    const whereClause = input.orderId
      ? eq(paymentOrders.id, input.orderId)
      : input.orderRef
      ? eq(paymentOrders.orderRef, input.orderRef)
      : null;

    if (!whereClause) return null;

    const existingRows = await tx
      .select()
      .from(paymentOrders)
      .where(whereClause)
      .limit(1);

    const existing = existingRows[0];
    if (!existing) return null;

    if (input.notifToken !== undefined) {
      if (!existing.notifTokenHash) {
        throw new Error("WEBHOOK_TOKEN_MISSING");
      }
      const candidateHash = hashSecret(`om:${input.notifToken}`);
      const a = Buffer.from(candidateHash, "hex");
      const b = Buffer.from(existing.notifTokenHash, "hex");
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        throw new Error("INVALID_WEBHOOK_TOKEN");
      }
    }

    if (existing.status === "paid") {
      return { order: serializePaymentOrder(existing), alreadyPaid: true };
    }

    const now = new Date();
    const updatedOrderRows = await tx
      .update(paymentOrders)
      .set({
        status: "paid",
        reviewedByEmail: input.reviewedByEmail,
        paidAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(paymentOrders.id, existing.id),
          ne(paymentOrders.status, "paid")
        )
      )
      .returning();

    const updatedOrder = updatedOrderRows[0];
    if (!updatedOrder) {
      return { order: serializePaymentOrder(existing), alreadyPaid: true };
    }

    if (updatedOrder.grantsGrowthPlan) {
      await tx
        .update(users)
        .set({
          plan: "growth",
          monthlyQuotaTokens: PLAN_QUOTAS.growth,
          paidTokensBalance: sql`${users.paidTokensBalance} + ${updatedOrder.tokensCredit}`,
          updatedAt: now,
        })
        .where(eq(users.uid, updatedOrder.userUid));
    } else {
      await tx
        .update(users)
        .set({
          paidTokensBalance: sql`${users.paidTokensBalance} + ${updatedOrder.tokensCredit}`,
          updatedAt: now,
        })
        .where(eq(users.uid, updatedOrder.userUid));
    }

    return { order: serializePaymentOrder(updatedOrder), alreadyPaid: false };
  });
}

export async function rejectPaymentOrderAdmin(input: {
  orderId: string;
  reviewedByEmail: string;
}): Promise<PaymentOrderDTO | null> {
  const updated = await db
    .update(paymentOrders)
    .set({
      status: "failed",
      reviewedByEmail: input.reviewedByEmail,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(paymentOrders.id, input.orderId),
        ne(paymentOrders.status, "paid")
      )
    )
    .returning();

  return updated[0] ? serializePaymentOrder(updated[0]) : null;
}





