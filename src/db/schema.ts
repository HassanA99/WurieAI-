import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  email: text("email").notNull(),
  displayName: text("display_name"),
  photoUrl: text("photo_url"),
  plan: text("plan").notNull().default("developer"),
  role: text("role").notNull().default("member"),
  monthlyQuotaTokens: integer("monthly_quota_tokens").notNull().default(250000),
  bonusQuotaTokens: integer("bonus_quota_tokens").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const chatSessions = pgTable("chat_sessions", {
  id: text("id").primaryKey(),
  userUid: text("user_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  title: text("title").notNull(),
  language: text("language").notNull().default("Auto"),
  modelId: text("model_id").notNull().default("wurie-llm-70b"),
  channel: text("channel").notNull().default("web"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => chatSessions.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  language: text("language").notNull().default("Auto"),
  model: text("model"),
  latencyMs: integer("latency_ms"),
  tokensUsed: integer("tokens_used"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const apiKeys = pgTable("api_keys", {
  id: text("id").primaryKey(),
  userUid: text("user_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  label: text("label").notNull(),
  prefix: text("prefix").notNull(),
  keyHash: text("key_hash").notNull().unique(),
  keyPreview: text("key_preview").notNull(),
  scope: text("scope").notNull().default("chat · audio · documents"),
  status: text("status").notNull().default("active"),
  requestCount: integer("request_count").notNull().default(0),
  tokensConsumed: integer("tokens_consumed").notNull().default(0),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usageLogs = pgTable("usage_logs", {
  id: serial("id").primaryKey(),
  userUid: text("user_uid").references(() => users.uid, { onDelete: "set null" }),
  apiKeyId: text("api_key_id").references(() => apiKeys.id, {
    onDelete: "set null",
  }),
  endpoint: text("endpoint").notNull(),
  modelId: text("model_id").notNull(),
  authMode: text("auth_mode").notNull().default("web_sandbox"),
  statusCode: integer("status_code").notNull(),
  latencyMs: integer("latency_ms").notNull(),
  promptTokens: integer("prompt_tokens").notNull().default(0),
  completionTokens: integer("completion_tokens").notNull().default(0),
  totalTokens: integer("total_tokens").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const docExtractions = pgTable("doc_extractions", {
  id: text("id").primaryKey(),
  userUid: text("user_uid").references(() => users.uid, { onDelete: "set null" }),
  title: text("title").notNull(),
  rawText: text("raw_text").notNull(),
  extractedJson: jsonb("extracted_json")
    .$type<Record<string, unknown>>()
    .notNull(),
  latencyMs: integer("latency_ms").notNull(),
  model: text("model").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const pilotRequests = pgTable("pilot_requests", {
  id: text("id").primaryKey(),
  userUid: text("user_uid").references(() => users.uid, { onDelete: "set null" }),
  fullName: text("full_name").notNull(),
  organization: text("organization").notNull(),
  email: text("email").notNull(),
  focus: text("focus").notNull(),
  deployment: text("deployment").notNull(),
  notes: text("notes").notNull().default(""),
  status: text("status").notNull().default("Queued"),
  operatorNotes: text("operator_notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const whatsappLinks = pgTable("whatsapp_links", {
  id: text("id").primaryKey(),
  userUid: text("user_uid")
    .notNull()
    .unique()
    .references(() => users.uid, { onDelete: "cascade" }),
  waPhoneHash: text("wa_phone_hash").notNull().unique(),
  waPhoneMasked: text("wa_phone_masked").notNull(),
  activeSessionId: text("active_session_id"),
  syncToWeb: boolean("sync_to_web").notNull().default(true),
  voiceRepliesEnabled: boolean("voice_replies_enabled").notNull().default(true),
  linkedAt: timestamp("linked_at").defaultNow().notNull(),
  lastMessageAt: timestamp("last_message_at"),
});

export const whatsappPairingCodes = pgTable("whatsapp_pairing_codes", {
  id: text("id").primaryKey(),
  userUid: text("user_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const whatsappEvents = pgTable("whatsapp_events", {
  messageId: text("message_id").primaryKey(),
  waPhoneHash: text("wa_phone_hash").notNull(),
  waPhoneMasked: text("wa_phone_masked").notNull(),
  userUid: text("user_uid").references(() => users.uid, { onDelete: "set null" }),
  messageType: text("message_type").notNull(),
  status: text("status").notNull().default("processing"),
  latencyMs: integer("latency_ms"),
  errorDetail: text("error_detail"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  bucketKey: text("bucket_key").primaryKey(),
  count: integer("count").notNull().default(1),
  windowResetAt: timestamp("window_reset_at").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const languageContributions = pgTable("language_contributions", {
  id: text("id").primaryKey(),
  userUid: text("user_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  language: text("language").notNull(),
  sourceText: text("source_text").notNull(),
  correctedText: text("corrected_text").notNull(),
  contextNotes: text("context_notes").notNull().default(""),
  audioBase64: text("audio_base64"),
  audioMimeType: text("audio_mime_type"),
  hasAudio: boolean("has_audio").notNull().default(false),
  tokensAwarded: integer("tokens_awarded").notNull().default(0),
  status: text("status").notNull().default("verified"),
  reviewedBy: text("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const organizations = pgTable("organizations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerUid: text("owner_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  plan: text("plan").notNull().default("developer"),
  monthlyQuotaTokens: integer("monthly_quota_tokens").notNull().default(500000),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orgMembers = pgTable("org_members", {
  id: text("id").primaryKey(),
  orgId: text("org_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "cascade" }),
  userUid: text("user_uid").references(() => users.uid, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role").notNull().default("member"),
  status: text("status").notNull().default("invited"),
  invitedByUid: text("invited_by_uid").references(() => users.uid, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const agentWorkflows = pgTable("agent_workflows", {
  id: text("id").primaryKey(),
  userUid: text("user_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  name: text("name").notNull(),
  triggerChannel: text("trigger_channel").notNull().default("all"),
  webhookUrl: text("webhook_url"),
  webhookSecret: text("webhook_secret"),
  webhookSecretHint: text("webhook_secret_hint"),
  autoCanvasReport: boolean("auto_canvas_report").notNull().default(true),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const agentSchedules = pgTable("agent_schedules", {
  id: text("id").primaryKey(),
  userUid: text("user_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  orgId: text("org_id").references(() => organizations.id, {
    onDelete: "set null",
  }),
  name: text("name").notNull(),
  goal: text("goal").notNull(),
  language: text("language").notNull().default("Auto"),
  cadence: text("cadence").notNull().default("daily"),
  runHourUtc: integer("run_hour_utc").notNull().default(7),
  deliverWhatsapp: boolean("deliver_whatsapp").notNull().default(false),
  deliverWebhook: boolean("deliver_webhook").notNull().default(true),
  useWebSearch: boolean("use_web_search").notNull().default(true),
  enabled: boolean("enabled").notNull().default(true),
  lastRunAt: timestamp("last_run_at"),
  nextRunAt: timestamp("next_run_at").notNull(),
  lastStatus: text("last_status").notNull().default("scheduled"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const agentRuns = pgTable("agent_runs", {
  id: text("id").primaryKey(),
  userUid: text("user_uid").references(() => users.uid, { onDelete: "set null" }),
  workflowId: text("workflow_id").references(() => agentWorkflows.id, {
    onDelete: "set null",
  }),
  channel: text("channel").notNull().default("web"),
  goal: text("goal").notNull(),
  detectedLanguage: text("detected_language").notNull().default("Auto"),
  stepsJson: jsonb("steps_json")
    .$type<
      Array<{
        agent: string;
        role: string;
        status: "completed" | "skipped" | "failed";
        summary: string;
        latencyMs: number;
      }>
    >()
    .notNull(),
  extractedJson: jsonb("extracted_json").$type<Record<string, unknown> | null>(),
  canvasReportHtml: text("canvas_report_html"),
  webhookStatus: text("webhook_status").notNull().default("not_configured"),
  finalReply: text("final_reply").notNull(),
  totalLatencyMs: integer("total_latency_ms").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  chatSessions: many(chatSessions),
  apiKeys: many(apiKeys),
  usageLogs: many(usageLogs),
  docExtractions: many(docExtractions),
  pilotRequests: many(pilotRequests),
  whatsappLink: one(whatsappLinks),
  whatsappPairingCodes: many(whatsappPairingCodes),
  whatsappEvents: many(whatsappEvents),
  languageContributions: many(languageContributions),
  ownedOrganizations: many(organizations),
  orgMemberships: many(orgMembers, { relationName: "memberUser" }),
  agentWorkflows: many(agentWorkflows),
  agentSchedules: many(agentSchedules),
  agentRuns: many(agentRuns),
}));

export const organizationsRelations = relations(
  organizations,
  ({ one, many }) => ({
    owner: one(users, {
      fields: [organizations.ownerUid],
      references: [users.uid],
    }),
    members: many(orgMembers),
    schedules: many(agentSchedules),
  })
);

export const orgMembersRelations = relations(orgMembers, ({ one }) => ({
  organization: one(organizations, {
    fields: [orgMembers.orgId],
    references: [organizations.id],
  }),
  user: one(users, {
    fields: [orgMembers.userUid],
    references: [users.uid],
    relationName: "memberUser",
  }),
}));

export const chatSessionsRelations = relations(
  chatSessions,
  ({ one, many }) => ({
    user: one(users, {
      fields: [chatSessions.userUid],
      references: [users.uid],
    }),
    messages: many(chatMessages),
  })
);

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  session: one(chatSessions, {
    fields: [chatMessages.sessionId],
    references: [chatSessions.id],
  }),
}));

export const apiKeysRelations = relations(apiKeys, ({ one, many }) => ({
  user: one(users, {
    fields: [apiKeys.userUid],
    references: [users.uid],
  }),
  usageLogs: many(usageLogs),
}));

export const usageLogsRelations = relations(usageLogs, ({ one }) => ({
  user: one(users, {
    fields: [usageLogs.userUid],
    references: [users.uid],
  }),
  apiKey: one(apiKeys, {
    fields: [usageLogs.apiKeyId],
    references: [apiKeys.id],
  }),
}));

export const whatsappLinksRelations = relations(whatsappLinks, ({ one }) => ({
  user: one(users, {
    fields: [whatsappLinks.userUid],
    references: [users.uid],
  }),
}));

export const whatsappPairingCodesRelations = relations(
  whatsappPairingCodes,
  ({ one }) => ({
    user: one(users, {
      fields: [whatsappPairingCodes.userUid],
      references: [users.uid],
    }),
  })
);

export const whatsappEventsRelations = relations(whatsappEvents, ({ one }) => ({
  user: one(users, {
    fields: [whatsappEvents.userUid],
    references: [users.uid],
  }),
}));

export const languageContributionsRelations = relations(
  languageContributions,
  ({ one }) => ({
    user: one(users, {
      fields: [languageContributions.userUid],
      references: [users.uid],
    }),
  })
);

export const agentWorkflowsRelations = relations(
  agentWorkflows,
  ({ one, many }) => ({
    user: one(users, {
      fields: [agentWorkflows.userUid],
      references: [users.uid],
    }),
    runs: many(agentRuns),
  })
);

export const agentSchedulesRelations = relations(agentSchedules, ({ one }) => ({
  user: one(users, {
    fields: [agentSchedules.userUid],
    references: [users.uid],
  }),
  organization: one(organizations, {
    fields: [agentSchedules.orgId],
    references: [organizations.id],
  }),
}));

export const agentRunsRelations = relations(agentRuns, ({ one }) => ({
  user: one(users, {
    fields: [agentRuns.userUid],
    references: [users.uid],
  }),
  workflow: one(agentWorkflows, {
    fields: [agentRuns.workflowId],
    references: [agentWorkflows.id],
  }),
}));

