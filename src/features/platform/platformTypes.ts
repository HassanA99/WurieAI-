export interface PlatformPageProps {
  onOpenPilot: (presetApp?: string) => void;
}

export interface DeveloperApiKey {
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

export interface QuotaStatus {
  plan: string;
  monthlyQuotaTokens: number;
  paidTokensBalance?: number;
  monthlyTokensUsed: number;
  remainingTokens: number;
  percentUsed: number;
  resetDate: string;
  quotaState: "Nominal" | "Approaching Cap" | "Limit Reached";
}

export interface CustomWorkersHealth {
  sttConfigured: boolean;
  ttsConfigured: boolean;
  llmConfigured: boolean;
}

export interface UsageSummary {
  quota?: QuotaStatus;
  totals: {
    totalRequests: number;
    totalTokens: number;
    avgLatencyMs: number;
    activeKeys: number;
  };
  byEndpoint: Array<{
    endpoint: string;
    requests: number;
    tokens: number;
    avgLatencyMs: number;
  }>;
  dailySeries: Array<{
    date: string;
    label: string;
    requests: number;
    tokens: number;
    avgLatencyMs: number;
  }>;
  recentLogs: Array<{
    id: number;
    endpoint: string;
    modelId: string;
    authMode: string;
    statusCode: number;
    latencyMs: number;
    totalTokens: number;
    createdAt: string;
  }>;
}

export interface AgentWorkflowRecord {
  id: string;
  name: string;
  triggerChannel: "all" | "web" | "whatsapp";
  webhookUrl: string | null;
  webhookSecretHint: string | null;
  autoCanvasReport: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AgentRunStep {
  agent: string;
  role: string;
  status: "completed" | "skipped" | "failed";
  summary: string;
  latencyMs: number;
}

export interface AgentRunRecord {
  id: string;
  workflowId: string | null;
  channel: string;
  goal: string;
  detectedLanguage: string;
  stepsJson: AgentRunStep[];
  extractedJson: Record<string, unknown> | null;
  webhookStatus: string;
  finalReply: string;
  totalLatencyMs: number;
  createdAt: string;
}

export interface OrgMemberRecord {
  id: string;
  orgId: string;
  userUid: string | null;
  email: string;
  role: "admin" | "operator" | "member";
  status: string;
  displayName?: string | null;
  createdAt: string;
}

export interface OrganizationRecord {
  id: string;
  name: string;
  slug: string;
  ownerUid: string;
  plan: string;
  monthlyQuotaTokens: number;
  myRole: string;
  members: OrgMemberRecord[];
  createdAt: string;
}

export interface AgentScheduleRecord {
  id: string;
  orgId: string | null;
  name: string;
  goal: string;
  language: string;
  cadence: "hourly" | "daily" | "weekly";
  runHourUtc: number;
  deliverWhatsapp: boolean;
  deliverWebhook: boolean;
  useWebSearch: boolean;
  enabled: boolean;
  lastRunAt: string | null;
  nextRunAt: string;
  lastStatus: string | null;
  createdAt: string;
}

export type LangTab = "python" | "javascript" | "curl";
export type EndpointTab = "chat" | "audio";
export type PlatformTab =
  | "quickstart"
  | "keys"
  | "knowledge"
  | "whatsapp"
  | "pricing"
  | "agents"
  | "orgs";

export const PLATFORM_TABS: Array<{ id: PlatformTab; label: string }> = [
  { id: "quickstart", label: "API Quickstart" },
  { id: "keys", label: "API Keys & Usage" },
  { id: "knowledge", label: "Knowledge Bases" },
  { id: "whatsapp", label: "WhatsApp Channel" },
  { id: "pricing", label: "Pricing & Infrastructure" },
  { id: "agents", label: "Work Agents" },
  { id: "orgs", label: "Team & Orgs" },
];

export const PRICING_TIERS = [
  {
    id: "developer" as const,
    name: "Developer Sandbox",
    audience: "For individual engineers & prototyping",
    priceLabel: "$0",
    cadence: "per month",
    monthlyQuota: "250,000 tokens / mo",
    rateLimit: "20 req / min",
    retention: "Zero Data Retention",
    support: "Community & System Cards",
    ctaLabel: "Use Developer Tier",
  },
  {
    id: "growth" as const,
    name: "Growth API",
    audience: "For production apps & pilot teams",
    priceLabel: "$190",
    cadence: "per month · evaluation enabled",
    monthlyQuota: "5,000,000 tokens / mo",
    rateLimit: "120 req / min",
    retention: "Zero Data Retention + Audit",
    support: "Priority Engineering SLA",
    ctaLabel: "Activate Growth Tier",
  },
  {
    id: "enterprise" as const,
    name: "Dedicated Cluster",
    audience: "For logistics, healthcare & industrial networks",
    priceLabel: "Custom",
    cadence: "annual contract",
    monthlyQuota: "Unlimited · Dedicated GPUs",
    rateLimit: "Dedicated Cluster",
    retention: "Air-Gapped / VPC Isolated",
    support: "24/7 Solutions Engineering",
    ctaLabel: "Scope Dedicated Cluster",
  },
];

export function resolveTabFromLocation(
  search: string,
  hash: string
): PlatformTab {
  const queryTab = new URLSearchParams(search).get("tab");
  if (
    queryTab === "pricing" ||
    queryTab === "keys" ||
    queryTab === "knowledge" ||
    queryTab === "whatsapp" ||
    queryTab === "agents" ||
    queryTab === "orgs" ||
    queryTab === "quickstart"
  ) {
    return queryTab;
  }
  if (hash === "#pricing" || hash === "#orange-money") return "pricing";
  if (hash === "#keys") return "keys";
  if (hash === "#knowledge-bases" || hash === "#knowledge") return "knowledge";
  if (hash === "#whatsapp") return "whatsapp";
  if (hash === "#work-agents") return "agents";
  if (hash === "#orgs") return "orgs";
  return "quickstart";
}
