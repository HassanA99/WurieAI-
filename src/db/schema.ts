import { relations } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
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
  paidTokensBalance: integer("paid_tokens_balance").notNull().default(0),
  legacyAdFree: boolean("legacy_ad_free").notNull().default(false),
  uiLanguage: text("ui_language").notNull().default("en"),
  defaultCountry: text("default_country").notNull().default("All"),
  defaultChatLanguage: text("default_chat_language").notNull().default("Auto"),
  defaultScript: text("default_script").notNull().default("Latin"),
  voiceRepliesEnabled: boolean("voice_replies_enabled").notNull().default(false),
  isDialectExpert: boolean("is_dialect_expert").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const chatSessions = pgTable(
  "chat_sessions",
  {
    id: text("id").primaryKey(),
    userUid: text("user_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    title: text("title").notNull(),
    language: text("language").notNull().default("Auto"),
    modelId: text("model_id").notNull().default("wurie-llm-70b"),
    channel: text("channel").notNull().default("web"),
    mode: text("mode").notNull().default("chat"),
    compactedSummary: text("compacted_summary"),
    compactedTurnCount: integer("compacted_turn_count").notNull().default(0),
    workspaceFilesJson: jsonb("workspace_files_json").$type<
      Array<{
        name: string;
        mimeType: string;
        extractedJson?: Record<string, unknown> | null;
        addedAt: string;
      }>
    >(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("chat_sessions_user_updated_idx").on(table.userUid, table.updatedAt),
  ]
);

export const chatMessages = pgTable(
  "chat_messages",
  {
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
    feedback: text("feedback"),
    feedbackNote: text("feedback_note"),
    followUpsJson: jsonb("follow_ups_json").$type<string[]>(),
    extractedJson: jsonb("extracted_json").$type<Record<string, unknown> | null>(),
    traceStepsJson: jsonb("trace_steps_json").$type<
      Array<{
        agent: string;
        role: string;
        status: "completed" | "skipped" | "failed";
        summary: string;
        latencyMs: number;
      }>
    >(),
    attachmentsJson: jsonb("attachments_json").$type<
      Array<{ name: string; mimeType: string }>
    >(),
    quotedMessageId: text("quoted_message_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("chat_messages_session_created_idx").on(table.sessionId, table.createdAt),
  ]
);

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

export const usageLogs = pgTable(
  "usage_logs",
  {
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
  },
  (table) => [
    index("usage_logs_user_created_idx").on(table.userUid, table.createdAt),
    index("usage_logs_created_idx").on(table.createdAt),
  ]
);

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

export const whatsappEvents = pgTable(
  "whatsapp_events",
  {
    messageId: text("message_id").primaryKey(),
    waPhoneHash: text("wa_phone_hash").notNull(),
    waPhoneMasked: text("wa_phone_masked").notNull(),
    userUid: text("user_uid").references(() => users.uid, { onDelete: "set null" }),
    messageType: text("message_type").notNull(),
    status: text("status").notNull().default("processing"),
    latencyMs: integer("latency_ms"),
    errorDetail: text("error_detail"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("whatsapp_events_created_idx").on(table.createdAt)]
);

export const rateLimitBuckets = pgTable(
  "rate_limit_buckets",
  {
    bucketKey: text("bucket_key").primaryKey(),
    count: integer("count").notNull().default(1),
    windowResetAt: timestamp("window_reset_at").notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("rate_limit_reset_idx").on(table.windowResetAt)]
);

export const languageContributions = pgTable(
  "language_contributions",
  {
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
    upvotesCount: integer("upvotes_count").notNull().default(0),
    flagsCount: integer("flags_count").notNull().default(0),
    reviewedBy: text("reviewed_by"),
    expertSignedBy: text("expert_signed_by"),
    reviewedAt: timestamp("reviewed_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("lang_contrib_lang_status_idx").on(
      table.language,
      table.status,
      table.createdAt
    ),
    index("lang_contrib_user_created_idx").on(table.userUid, table.createdAt),
  ]
);

export const dialectReviews = pgTable(
  "dialect_reviews",
  {
    id: text("id").primaryKey(),
    contributionId: text("contribution_id")
      .notNull()
      .references(() => languageContributions.id, { onDelete: "cascade" }),
    reviewerUid: text("reviewer_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    vote: text("vote").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("dialect_reviews_contrib_reviewer_uidx").on(
      table.contributionId,
      table.reviewerUid
    ),
  ]
);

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

export const agentSchedules = pgTable(
  "agent_schedules",
  {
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
  },
  (table) => [
    index("agent_schedules_due_idx").on(table.enabled, table.nextRunAt),
    index("agent_schedules_user_idx").on(table.userUid, table.nextRunAt),
  ]
);

export const agentRuns = pgTable(
  "agent_runs",
  {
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
  },
  (table) => [index("agent_runs_user_created_idx").on(table.userUid, table.createdAt)]
);

export const knowledgeBases = pgTable(
  "knowledge_bases",
  {
    id: text("id").primaryKey(),
    userUid: text("user_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    docCount: integer("doc_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("kb_user_updated_idx").on(table.userUid, table.updatedAt)]
);

export const knowledgeDocuments = pgTable(
  "knowledge_documents",
  {
    id: text("id").primaryKey(),
    kbId: text("kb_id")
      .notNull()
      .references(() => knowledgeBases.id, { onDelete: "cascade" }),
    userUid: text("user_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    title: text("title").notNull(),
    mimeType: text("mime_type").notNull().default("text/plain"),
    charCount: integer("char_count").notNull().default(0),
    chunkCount: integer("chunk_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("kb_docs_kb_user_idx").on(table.kbId, table.userUid)]
);

export const knowledgeChunks = pgTable(
  "knowledge_chunks",
  {
    id: text("id").primaryKey(),
    kbId: text("kb_id")
      .notNull()
      .references(() => knowledgeBases.id, { onDelete: "cascade" }),
    docId: text("doc_id")
      .notNull()
      .references(() => knowledgeDocuments.id, { onDelete: "cascade" }),
    userUid: text("user_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    keywords: text("keywords").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("kb_chunks_kb_user_idx").on(
      table.kbId,
      table.userUid,
      table.chunkIndex
    ),
  ]
);

export const publicAgentLinks = pgTable("public_agent_links", {
  id: text("id").primaryKey(),
  workflowId: text("workflow_id")
    .notNull()
    .unique()
    .references(() => agentWorkflows.id, { onDelete: "cascade" }),
  userUid: text("user_uid")
    .notNull()
    .references(() => users.uid, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  welcomeMessage: text("welcome_message")
    .notNull()
    .default(
      "Ask our autonomous intake desk in English, French, Pular, Susu, or Maninka."
    ),
  allowedLanguages: text("allowed_languages")
    .notNull()
    .default("Auto,English,French,Pular,Susu,Maninka"),
  accentColor: text("accent_color").notNull().default("#2836D8"),
  knowledgeBaseId: text("knowledge_base_id").references(
    () => knowledgeBases.id,
    { onDelete: "set null" }
  ),
  enabled: boolean("enabled").notNull().default(true),
  totalRuns: integer("total_runs").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const benchVotes = pgTable(
  "bench_votes",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id").notNull(),
    winnerChoice: text("winner_choice").notNull(),
    voterHash: text("voter_hash").notNull(),
    voteDay: text("vote_day").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("bench_votes_case_voter_day_uidx").on(
      table.caseId,
      table.voterHash,
      table.voteDay
    ),
    index("bench_votes_case_idx").on(table.caseId),
  ]
);

export const sponsorCampaigns = pgTable(
  "sponsor_campaigns",
  {
    id: text("id").primaryKey(),
    sponsorName: text("sponsor_name").notNull(),
    headline: text("headline").notNull(),
    bodyText: text("body_text").notNull(),
    ctaLabel: text("cta_label").notNull().default("Learn more"),
    targetUrl: text("target_url").notNull(),
    categoryTag: text("category_tag").notNull().default("general"),
    languageTag: text("language_tag").notNull().default("all"),
    active: boolean("active").notNull().default(true),
    priority: integer("priority").notNull().default(10),
    impressionsCount: integer("impressions_count").notNull().default(0),
    clicksCount: integer("clicks_count").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("sponsor_campaigns_active_idx").on(
      table.active,
      table.priority,
      table.categoryTag
    ),
  ]
);

export const monetizationConfig = pgTable("monetization_config", {
  id: text("id").primaryKey(),
  directSponsorsEnabled: boolean("direct_sponsors_enabled")
    .notNull()
    .default(true),
  adsenseEnabled: boolean("adsense_enabled").notNull().default(false),
  adsenseClientId: text("adsense_client_id").notNull().default(""),
  adsenseSlotId: text("adsense_slot_id").notNull().default(""),
  orangeMerchantCode: text("orange_merchant_code").notNull().default(""),
  orangeMerchantName: text("orange_merchant_name")
    .notNull()
    .default("WurieGroup SAS"),
  updatedByEmail: text("updated_by_email"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const paymentOrders = pgTable(
  "payment_orders",
  {
    id: text("id").primaryKey(),
    orderRef: text("order_ref").notNull().unique(),
    userUid: text("user_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    provider: text("provider").notNull().default("orange_money_guinea"),
    packId: text("pack_id").notNull(),
    amountGnf: integer("amount_gnf").notNull(),
    tokensCredit: integer("tokens_credit").notNull(),
    grantsGrowthPlan: boolean("grants_growth_plan").notNull().default(false),
    phoneMasked: text("phone_masked").notNull(),
    phoneHash: text("phone_hash").notNull(),
    mode: text("mode").notNull().default("ussd_manual"),
    payToken: text("pay_token"),
    notifTokenHash: text("notif_token_hash"),
    ussdReceiptRef: text("ussd_receipt_ref"),
    status: text("status").notNull().default("pending"),
    reviewedByEmail: text("reviewed_by_email"),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("payment_orders_user_created_idx").on(table.userUid, table.createdAt),
    index("payment_orders_status_created_idx").on(table.status, table.createdAt),
  ]
);

export const localTruthEntries = pgTable(
  "local_truth_entries",
  {
    id: text("id").primaryKey(),
    country: text("country").notNull(),
    category: text("category").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    metricsJson: jsonb("metrics_json")
      .$type<Array<{ label: string; value: string }>>()
      .notNull()
      .default([]),
    sourceName: text("source_name").notNull(),
    sourceUrl: text("source_url").notNull().default(""),
    effectiveDate: text("effective_date").notNull(),
    verificationTier: text("verification_tier").notNull().default("curated"),
    status: text("status").notNull().default("published"),
    createdByEmail: text("created_by_email"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("local_truth_country_cat_idx").on(
      table.country,
      table.category,
      table.status
    ),
  ]
);

export const truthUpdateProposals = pgTable(
  "truth_update_proposals",
  {
    id: text("id").primaryKey(),
    entryId: text("entry_id").references(() => localTruthEntries.id, {
      onDelete: "set null",
    }),
    country: text("country").notNull(),
    category: text("category").notNull(),
    title: text("title").notNull(),
    proposedSummary: text("proposed_summary").notNull(),
    proposedMetricsJson: jsonb("proposed_metrics_json")
      .$type<Array<{ label: string; value: string }>>()
      .notNull()
      .default([]),
    sourceName: text("source_name").notNull().default("Community Field Report"),
    sourceUrl: text("source_url").notNull().default(""),
    proposerUid: text("proposer_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    upvotesCount: integer("upvotes_count").notNull().default(0),
    flagsCount: integer("flags_count").notNull().default(0),
    expertApprovedBy: text("expert_approved_by"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("truth_proposals_status_idx").on(table.status, table.createdAt),
    index("truth_proposals_country_idx").on(table.country, table.status),
  ]
);

export const truthProposalReviews = pgTable(
  "truth_proposal_reviews",
  {
    id: text("id").primaryKey(),
    proposalId: text("proposal_id")
      .notNull()
      .references(() => truthUpdateProposals.id, { onDelete: "cascade" }),
    reviewerUid: text("reviewer_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    vote: text("vote").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("truth_prop_reviews_prop_reviewer_uidx").on(
      table.proposalId,
      table.reviewerUid
    ),
  ]
);

export const vettedProfessionals = pgTable(
  "vetted_professionals",
  {
    id: text("id").primaryKey(),
    userUid: text("user_uid").references(() => users.uid, {
      onDelete: "set null",
    }),
    fullName: text("full_name").notNull(),
    headline: text("headline").notNull(),
    specialty: text("specialty").notNull(),
    country: text("country").notNull(),
    city: text("city").notNull().default(""),
    languagesJson: jsonb("languages_json")
      .$type<string[]>()
      .notNull()
      .default([]),
    licenseRef: text("license_ref").notNull(),
    consultationModel: text("consultation_model").notNull(),
    contactEmail: text("contact_email").notNull().default(""),
    whatsappNumber: text("whatsapp_number").notNull().default(""),
    bio: text("bio").notNull().default(""),
    verificationStatus: text("verification_status").notNull().default("pending"),
    verifiedByEmail: text("verified_by_email"),
    verifiedAt: timestamp("verified_at"),
    completedReferrals: integer("completed_referrals").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("vetted_pros_status_country_idx").on(
      table.verificationStatus,
      table.country,
      table.specialty
    ),
  ]
);

export const proEscalations = pgTable(
  "pro_escalations",
  {
    id: text("id").primaryKey(),
    requesterUid: text("requester_uid")
      .notNull()
      .references(() => users.uid, { onDelete: "cascade" }),
    professionalId: text("professional_id").references(
      () => vettedProfessionals.id,
      { onDelete: "set null" }
    ),
    sessionId: text("session_id").notNull().default(""),
    country: text("country").notNull(),
    specialty: text("specialty").notNull(),
    language: text("language").notNull().default("Standard Fula"),
    threadSummary: text("thread_summary").notNull(),
    extractedContextJson: jsonb("extracted_context_json").$type<Record<
      string,
      unknown
    > | null>(),
    contactChannel: text("contact_channel").notNull().default("email"),
    contactInfo: text("contact_info").notNull().default(""),
    status: text("status").notNull().default("submitted"),
    proNotes: text("pro_notes").notNull().default(""),
    reviewedByEmail: text("reviewed_by_email"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("pro_escalations_req_created_idx").on(
      table.requesterUid,
      table.createdAt
    ),
    index("pro_escalations_status_idx").on(table.status, table.createdAt),
  ]
);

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
  dialectReviews: many(dialectReviews),
  ownedOrganizations: many(organizations),
  orgMemberships: many(orgMembers, { relationName: "memberUser" }),
  agentWorkflows: many(agentWorkflows),
  agentSchedules: many(agentSchedules),
  agentRuns: many(agentRuns),
  knowledgeBases: many(knowledgeBases),
  publicAgentLinks: many(publicAgentLinks),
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
  ({ one, many }) => ({
    user: one(users, {
      fields: [languageContributions.userUid],
      references: [users.uid],
    }),
    reviews: many(dialectReviews),
  })
);

export const dialectReviewsRelations = relations(dialectReviews, ({ one }) => ({
  contribution: one(languageContributions, {
    fields: [dialectReviews.contributionId],
    references: [languageContributions.id],
  }),
  reviewer: one(users, {
    fields: [dialectReviews.reviewerUid],
    references: [users.uid],
  }),
}));

export const agentWorkflowsRelations = relations(
  agentWorkflows,
  ({ one, many }) => ({
    user: one(users, {
      fields: [agentWorkflows.userUid],
      references: [users.uid],
    }),
    runs: many(agentRuns),
    publicLink: one(publicAgentLinks),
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

export const knowledgeBasesRelations = relations(
  knowledgeBases,
  ({ one, many }) => ({
    user: one(users, {
      fields: [knowledgeBases.userUid],
      references: [users.uid],
    }),
    documents: many(knowledgeDocuments),
    chunks: many(knowledgeChunks),
    publicLinks: many(publicAgentLinks),
  })
);

export const knowledgeDocumentsRelations = relations(
  knowledgeDocuments,
  ({ one, many }) => ({
    knowledgeBase: one(knowledgeBases, {
      fields: [knowledgeDocuments.kbId],
      references: [knowledgeBases.id],
    }),
    user: one(users, {
      fields: [knowledgeDocuments.userUid],
      references: [users.uid],
    }),
    chunks: many(knowledgeChunks),
  })
);

export const knowledgeChunksRelations = relations(
  knowledgeChunks,
  ({ one }) => ({
    knowledgeBase: one(knowledgeBases, {
      fields: [knowledgeChunks.kbId],
      references: [knowledgeBases.id],
    }),
    document: one(knowledgeDocuments, {
      fields: [knowledgeChunks.docId],
      references: [knowledgeDocuments.id],
    }),
    user: one(users, {
      fields: [knowledgeChunks.userUid],
      references: [users.uid],
    }),
  })
);

export const publicAgentLinksRelations = relations(
  publicAgentLinks,
  ({ one }) => ({
    workflow: one(agentWorkflows, {
      fields: [publicAgentLinks.workflowId],
      references: [agentWorkflows.id],
    }),
    user: one(users, {
      fields: [publicAgentLinks.userUid],
      references: [users.uid],
    }),
    knowledgeBase: one(knowledgeBases, {
      fields: [publicAgentLinks.knowledgeBaseId],
      references: [knowledgeBases.id],
    }),
  })
);


