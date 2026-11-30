import * as React from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  Check,
  Clock,
  Copy,
  Globe,
  KeyRound,
  Link2,
  Lock,
  LogIn,
  Play,
  Plus,
  Power,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  Workflow,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  buildTokenFactorySnippets,
  DEPLOYMENT_MODES,
  WORK_AGENTS,
} from "@/src/data/wurieData";
import { Button } from "@/src/components/ui/button";
import { WhatsappChannelPanel } from "@/src/components/WhatsappChannelPanel";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface PlatformPageProps {
  onOpenPilot: (presetApp?: string) => void;
}

interface DeveloperApiKey {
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

interface QuotaStatus {
  plan: string;
  monthlyQuotaTokens: number;
  monthlyTokensUsed: number;
  remainingTokens: number;
  percentUsed: number;
  resetDate: string;
  quotaState: "Nominal" | "Approaching Cap" | "Limit Reached";
}

interface CustomWorkersHealth {
  sttConfigured: boolean;
  ttsConfigured: boolean;
  llmConfigured: boolean;
}

interface UsageSummary {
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

interface AgentWorkflowRecord {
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

interface AgentRunStep {
  agent: string;
  role: string;
  status: "completed" | "skipped" | "failed";
  summary: string;
  latencyMs: number;
}

interface AgentRunRecord {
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

interface OrgMemberRecord {
  id: string;
  orgId: string;
  userUid: string | null;
  email: string;
  role: "admin" | "operator" | "member";
  status: string;
  displayName?: string | null;
  createdAt: string;
}

interface OrganizationRecord {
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

interface AgentScheduleRecord {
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

type LangTab = "python" | "javascript" | "curl";
type EndpointTab = "chat" | "audio";
type PlatformTab =
  | "quickstart"
  | "keys"
  | "whatsapp"
  | "pricing"
  | "agents"
  | "orgs";

const PLATFORM_TABS: Array<{ id: PlatformTab; label: string }> = [
  { id: "quickstart", label: "API Quickstart" },
  { id: "keys", label: "API Keys & Usage" },
  { id: "whatsapp", label: "WhatsApp Channel" },
  { id: "pricing", label: "Pricing & Infrastructure" },
  { id: "agents", label: "Work Agents" },
  { id: "orgs", label: "Team & Orgs" },
];

const PRICING_TIERS = [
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
    audience: "For mining, rail, port & hospital networks",
    priceLabel: "Custom",
    cadence: "annual contract",
    monthlyQuota: "Unlimited · Dedicated GPUs",
    rateLimit: "Dedicated Cluster",
    retention: "Air-Gapped / VPC Isolated",
    support: "24/7 Solutions Engineering",
    ctaLabel: "Scope Dedicated Cluster",
  },
];

function resolveTabFromHash(hash: string): PlatformTab {
  if (hash === "#pricing") return "pricing";
  if (hash === "#keys") return "keys";
  if (hash === "#whatsapp") return "whatsapp";
  if (hash === "#work-agents") return "agents";
  if (hash === "#orgs") return "orgs";
  return "quickstart";
}

export function PlatformPage({ onOpenPilot }: PlatformPageProps) {
  const { hash } = useLocation();
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [activeTab, setActiveTab] = React.useState<PlatformTab>(() =>
    resolveTabFromHash(hash)
  );
  const [endpoint, setEndpoint] = React.useState<EndpointTab>("chat");
  const [lang, setLang] = React.useState<LangTab>("python");
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (hash) {
      setActiveTab(resolveTabFromHash(hash));
    }
  }, [hash]);

  const [keys, setKeys] = React.useState<DeveloperApiKey[]>([]);
  const [usage, setUsage] = React.useState<UsageSummary | null>(null);
  const [workersHealth, setWorkersHealth] =
    React.useState<CustomWorkersHealth | null>(null);
  const [loadingConsole, setLoadingConsole] = React.useState(false);
  const [switchingPlan, setSwitchingPlan] = React.useState<string | null>(null);
  const [newKeyLabel, setNewKeyLabel] = React.useState("");
  const [newKeyScopes, setNewKeyScopes] = React.useState<string[]>([
    "chat",
    "audio",
    "documents",
  ]);
  const [creatingKey, setCreatingKey] = React.useState(false);
  const [newlyMintedSecret, setNewlyMintedSecret] = React.useState<string | null>(
    null
  );
  const [testingGateway, setTestingGateway] = React.useState(false);
  const [gatewayTestOutput, setGatewayTestOutput] = React.useState<{
    latencyMs: number;
    model: string;
    reply: string;
  } | null>(null);

  const [workflows, setWorkflows] = React.useState<AgentWorkflowRecord[]>([]);
  const [agentRuns, setAgentRuns] = React.useState<AgentRunRecord[]>([]);
  const [wfName, setWfName] = React.useState("");
  const [wfChannel, setWfChannel] = React.useState<"all" | "web" | "whatsapp">(
    "all"
  );
  const [wfWebhookUrl, setWfWebhookUrl] = React.useState("");
  const [creatingWf, setCreatingWf] = React.useState(false);
  const [newSigningSecret, setNewSigningSecret] = React.useState<string | null>(
    null
  );
  const [agentTestGoal, setAgentTestGoal] = React.useState(
    "Analyze Conakry port customs clearance delays and prepare an executive compliance report with action owners."
  );
  const [runningAgentTest, setRunningAgentTest] = React.useState(false);
  const [agentTestOutput, setAgentTestOutput] = React.useState<{
    runId: string;
    reportTitle: string;
    fullText: string;
    webhookStatus: string;
    totalLatencyMs: number;
    steps: AgentRunStep[];
  } | null>(null);

  const [orgs, setOrgs] = React.useState<OrganizationRecord[]>([]);
  const [newOrgName, setNewOrgName] = React.useState("");
  const [creatingOrg, setCreatingOrg] = React.useState(false);
  const [inviteEmails, setInviteEmails] = React.useState<Record<string, string>>(
    {}
  );
  const [inviteRoles, setInviteRoles] = React.useState<
    Record<string, "admin" | "operator" | "member">
  >({});
  const [invitingOrgId, setInvitingOrgId] = React.useState<string | null>(null);

  const [schedules, setSchedules] = React.useState<AgentScheduleRecord[]>([]);
  const [schedName, setSchedName] = React.useState("");
  const [schedGoal, setSchedGoal] = React.useState("");
  const [schedCadence, setSchedCadence] = React.useState<
    "hourly" | "daily" | "weekly"
  >("daily");
  const [schedHourUtc, setSchedHourUtc] = React.useState(8);
  const [schedLang, setSchedLang] = React.useState("Auto");
  const [schedOrgId, setSchedOrgId] = React.useState("");
  const [schedWhatsapp, setSchedWhatsapp] = React.useState(true);
  const [schedWebSearch, setSchedWebSearch] = React.useState(true);
  const [creatingSchedule, setCreatingSchedule] = React.useState(false);
  const [runningScheduleId, setRunningScheduleId] = React.useState<
    string | null
  >(null);

  React.useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        if (data?.customWorkers) {
          setWorkersHealth(data.customWorkers as CustomWorkersHealth);
        }
      })
      .catch(() => {});
  }, []);

  const loadDeveloperConsole = React.useCallback(async () => {
    if (!user) {
      setKeys([]);
      setUsage(null);
      setWorkflows([]);
      setAgentRuns([]);
      setOrgs([]);
      setSchedules([]);
      return;
    }
    setLoadingConsole(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };
      const [keysRes, usageRes, agentsRes, orgsRes, schedulesRes] =
        await Promise.all([
          fetch("/api/keys", { headers }),
          fetch("/api/usage", { headers }),
          fetch("/api/agents/workflows", { headers }),
          fetch("/api/orgs", { headers }),
          fetch("/api/agents/schedules", { headers }),
        ]);
      if (keysRes.ok) {
        const keysData = await keysRes.json();
        if (Array.isArray(keysData.keys)) setKeys(keysData.keys);
      }
      if (usageRes.ok) {
        const usageData = (await usageRes.json()) as UsageSummary;
        setUsage(usageData);
      }
      if (agentsRes.ok) {
        const agentsData = await agentsRes.json();
        if (Array.isArray(agentsData.workflows)) {
          setWorkflows(agentsData.workflows);
        }
        if (Array.isArray(agentsData.runs)) {
          setAgentRuns(agentsData.runs);
        }
      }
      if (orgsRes.ok) {
        const orgsData = await orgsRes.json();
        if (Array.isArray(orgsData.orgs)) {
          setOrgs(orgsData.orgs);
        }
      }
      if (schedulesRes.ok) {
        const schedData = await schedulesRes.json();
        if (Array.isArray(schedData.schedules)) {
          setSchedules(schedData.schedules);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingConsole(false);
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    loadDeveloperConsole();
  }, [loadDeveloperConsole]);

  const handleCreateWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || creatingWf) return;
    if (!wfName.trim()) {
      toast.error("Enter a workflow name.");
      return;
    }
    setCreatingWf(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/agents/workflows", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: wfName.trim(),
          triggerChannel: wfChannel,
          webhookUrl: wfWebhookUrl.trim(),
          autoCanvasReport: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to create workflow.");
      }
      setWorkflows((prev) => [data.workflow, ...prev]);
      setNewSigningSecret(data.signingSecret || null);
      setWfName("");
      setWfWebhookUrl("");
      toast.success("Agent workflow activated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create workflow."
      );
    } finally {
      setCreatingWf(false);
    }
  };

  const handleToggleWorkflow = async (wf: AgentWorkflowRecord) => {
    if (!user) return;
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/agents/workflows/${wf.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: !wf.enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setWorkflows((prev) =>
        prev.map((item) => (item.id === wf.id ? data.workflow : item))
      );
      toast.success(data.workflow.enabled ? "Workflow enabled" : "Workflow paused");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleDeleteWorkflow = async (id: string) => {
    if (!user) return;
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/agents/workflows/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Delete failed");
      setWorkflows((prev) => prev.filter((item) => item.id !== id));
      toast.success("Workflow deleted");
    } catch {
      toast.error("Unable to delete workflow.");
    }
  };

  const handleRunAgentTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || runningAgentTest) return;
    if (!agentTestGoal.trim()) return;
    setRunningAgentTest(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          goal: agentTestGoal.trim(),
          language: "Auto",
          useWebSearch: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Agent run failed.");
      setAgentTestOutput({
        runId: data.runId,
        reportTitle: data.reportTitle,
        fullText: data.fullText,
        webhookStatus: data.webhookStatus,
        totalLatencyMs: data.totalLatencyMs,
        steps: data.steps || [],
      });
      void loadDeveloperConsole();
      toast.success(`Multi-agent run completed in ${data.totalLatencyMs} ms`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Multi-agent execution failed."
      );
    } finally {
      setRunningAgentTest(false);
    }
  };

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || creatingOrg) return;
    if (newOrgName.trim().length < 2) {
      toast.error("Enter an organization name (at least 2 characters).");
      return;
    }
    setCreatingOrg(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/orgs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: newOrgName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to create organization.");
      if (data.org) {
        setOrgs((prev) => [data.org, ...prev]);
      }
      setNewOrgName("");
      toast.success("Team organization created");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create organization."
      );
    } finally {
      setCreatingOrg(false);
    }
  };

  const handleInviteMember = async (orgId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!user || invitingOrgId) return;
    const email = (inviteEmails[orgId] || "").trim();
    const role = inviteRoles[orgId] || "member";
    if (!email) {
      toast.error("Enter a teammate email address.");
      return;
    }
    setInvitingOrgId(orgId);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/orgs/${orgId}/members`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invite failed.");
      setInviteEmails((prev) => ({ ...prev, [orgId]: "" }));
      await loadDeveloperConsole();
      toast.success(`Invited ${email} as ${role}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invite failed.");
    } finally {
      setInvitingOrgId(null);
    }
  };

  const handleChangeMemberRole = async (
    orgId: string,
    memberId: string,
    role: "admin" | "operator" | "member"
  ) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/orgs/${orgId}/members/${memberId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Role update failed.");
      await loadDeveloperConsole();
      toast.success("Member role updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Role update failed.");
    }
  };

  const handleRemoveMember = async (orgId: string, memberId: string) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/orgs/${orgId}/members/${memberId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Remove failed.");
      await loadDeveloperConsole();
      toast.success("Member removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Remove failed.");
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || creatingSchedule) return;
    if (schedName.trim().length < 2 || schedGoal.trim().length < 8) {
      toast.error("Enter a schedule name and an operational goal.");
      return;
    }
    setCreatingSchedule(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/agents/schedules", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: schedName.trim(),
          goal: schedGoal.trim(),
          cadence: schedCadence,
          runHourUtc: Number(schedHourUtc),
          language: schedLang,
          orgId: schedOrgId || null,
          deliverWhatsapp: schedWhatsapp,
          deliverWebhook: true,
          useWebSearch: schedWebSearch,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to create schedule.");
      if (data.schedule) {
        setSchedules((prev) => [data.schedule, ...prev]);
      }
      setSchedName("");
      setSchedGoal("");
      toast.success("Autonomous schedule activated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create schedule."
      );
    } finally {
      setCreatingSchedule(false);
    }
  };

  const handleToggleSchedule = async (sched: AgentScheduleRecord) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/agents/schedules/${sched.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: !sched.enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      setSchedules((prev) =>
        prev.map((s) => (s.id === sched.id ? data.schedule : s))
      );
      toast.success(data.schedule.enabled ? "Schedule resumed" : "Schedule paused");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/agents/schedules/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Delete failed.");
      setSchedules((prev) => prev.filter((s) => s.id !== id));
      toast.success("Schedule deleted");
    } catch {
      toast.error("Unable to delete schedule.");
    }
  };

  const handleRunScheduleNow = async (sched: AgentScheduleRecord) => {
    if (runningScheduleId) return;
    setRunningScheduleId(sched.id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/agents/schedules/${sched.id}/run`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Run failed.");
      await loadDeveloperConsole();
      toast.success(
        `${sched.name} finished (${data.execution?.totalLatencyMs ?? 0} ms${
          data.execution?.syncedToWhatsapp ? " · synced to WhatsApp" : ""
        })`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Run failed.");
    } finally {
      setRunningScheduleId(null);
    }
  };

  const activeSnippetToken =
    newlyMintedSecret ||
    keys.find((k) => k.status === "active")?.keyPreview ||
    "wurie_sk_live_YOUR_API_KEY";
  const snippets = buildTokenFactorySnippets(activeSnippetToken);
  const code = snippets[endpoint][lang];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Code snippet copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy automatically — please select the text.");
    }
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingKey || !user) return;
    setCreatingKey(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/keys", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          label: newKeyLabel.trim() || "Production Evaluation",
          scopes: newKeyScopes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to mint API key");

      setKeys((prev) => [data.key, ...prev]);
      setNewlyMintedSecret(data.plainToken);
      setNewKeyLabel("");
      toast.success("API key minted — copy and store it securely");
      loadDeveloperConsole();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate API key"
      );
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (id: string) => {
    if (!user) return;
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to revoke key");
      setKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, status: "revoked" } : k))
      );
      if (newlyMintedSecret) {
        setNewlyMintedSecret(null);
      }
      toast.success("API key revoked");
      loadDeveloperConsole();
    } catch {
      toast.error("Failed to revoke API key");
    }
  };

  const handleRunGatewayTest = async () => {
    if (!newlyMintedSecret || testingGateway) return;
    setTestingGateway(true);
    setGatewayTestOutput(null);
    const started = performance.now();
    try {
      const res = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${newlyMintedSecret}`,
        },
        body: JSON.stringify({
          model: "wurie-llm-70b",
          language: "English",
          stream: false,
          messages: [
            {
              role: "user",
              content:
                "Confirm Token Factory gateway authentication in one concise sentence.",
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg =
          typeof data?.error === "string"
            ? data.error
            : data?.error?.message || "Gateway test failed";
        throw new Error(errMsg);
      }
      const elapsed = Math.round(performance.now() - started);
      setGatewayTestOutput({
        latencyMs: elapsed,
        model: data.model || "wurie-llm-70b",
        reply:
          data.choices?.[0]?.message?.content ||
          "Gateway verified and metered.",
      });
      toast.success(`API key verified & metered (${elapsed} ms)`);
      await loadDeveloperConsole();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to verify API key"
      );
    } finally {
      setTestingGateway(false);
    }
  };

  const handleSelectPlan = async (tierId: "developer" | "growth" | "enterprise") => {
    if (tierId === "enterprise") {
      onOpenPilot("Sovereign Dedicated Cluster");
      return;
    }
    if (!user) {
      const signedUser = await signInWithGoogle();
      if (!signedUser) return;
    }
    setSwitchingPlan(tierId);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in to switch workspace plan.");
      const res = await fetch("/api/account/plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: tierId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to update plan");
      toast.success(
        `Workspace updated to ${tierId === "growth" ? "Growth API (5M tok/mo)" : "Developer Sandbox (250k tok/mo)"}`
      );
      await loadDeveloperConsole();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to switch plan"
      );
    } finally {
      setSwitchingPlan(null);
    }
  };

  const maxDailyRequests = Math.max(
    1,
    ...(usage?.dailySeries.map((d) => d.requests) ?? [1])
  );

  return (
    <div>
      {/* Header + Clean Section Switcher */}
      <section className="border-b border-zinc-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <p className="text-xs font-medium text-[#45148E] dark:text-violet-400">
            Developer Platform · Wurie Token Factory
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
            One API for frontier reasoning, voice, vision, and private deployment
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
            Point your existing SDK to{" "}
            <code className="font-mono text-sm text-zinc-950 dark:text-white">
              https://api.wurieai.com/v1
            </code>{" "}
            for zero-retention inference, or deploy containerized clusters
            inside your own infrastructure.
          </p>

          <div
            role="tablist"
            aria-label="Developer Platform Sections"
            className="mt-8 inline-flex flex-wrap gap-1 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#111116] p-1"
          >
            {PLATFORM_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                    isActive
                      ? "text-zinc-950 dark:text-white font-semibold"
                      : "text-zinc-600 dark:text-[#A1A1AA] hover:text-zinc-950 dark:hover:text-white"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="platform-tab-active"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-white dark:bg-zinc-950 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tab 1: API Quickstart */}
      {activeTab === "quickstart" && (
        <section
          id="api-docs"
          className="border-b border-zinc-200 dark:border-white/10"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  SDK Quickstart
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                  Drop-In API Compatibility
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                  Use standard OpenAI client libraries in Python, Node.js, or raw
                  HTTPS. Swap the base URL and model ID to run multilingual chat,
                  streaming speech transcription, and strict JSON extraction.
                </p>

              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  onClick={() => setEndpoint("chat")}
                  className={cn(
                    "w-full rounded-lg border p-4 text-left transition-colors cursor-pointer",
                    endpoint === "chat"
                      ? "border-violet-500/70 bg-violet-500/5 dark:bg-violet-500/10"
                      : "border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] hover:border-zinc-300 dark:hover:border-white/20"
                  )}
                >
                  <p className="font-mono text-xs font-semibold text-zinc-950 dark:text-white">
                    POST /v1/chat/completions
                  </p>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                    Multilingual reasoning & tool calling via wurie-llm-70b with
                    zero-retention headers.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setEndpoint("audio")}
                  className={cn(
                    "w-full rounded-lg border p-4 text-left transition-colors cursor-pointer",
                    endpoint === "audio"
                      ? "border-violet-500/70 bg-violet-500/5 dark:bg-violet-500/10"
                      : "border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] hover:border-zinc-300 dark:hover:border-white/20"
                  )}
                >
                  <p className="font-mono text-xs font-semibold text-zinc-950 dark:text-white">
                    POST /v1/audio/transcriptions
                  </p>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                    Automatic language detection and real-time voice
                    transcription across global and regional speech.
                  </p>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-950 text-zinc-100">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0D0D10] px-4 py-3">
                  <div
                    role="tablist"
                    aria-label="SDK Language"
                    className="flex items-center gap-1"
                  >
                    {(["python", "javascript", "curl"] as LangTab[]).map(
                      (tab) => (
                        <button
                          key={tab}
                          type="button"
                          role="tab"
                          aria-selected={lang === tab}
                          onClick={() => setLang(tab)}
                          className={cn(
                            "rounded-md px-3 py-1.5 font-mono text-xs capitalize transition-colors cursor-pointer",
                            lang === tab
                              ? "bg-white text-zinc-950 font-semibold"
                              : "text-zinc-400 hover:text-zinc-100"
                          )}
                        >
                          {tab === "curl" ? "cURL" : tab}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Code
                      </>
                    )}
                  </button>
                </div>

                <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-zinc-200 sm:text-[13px]">
                  <code>{code}</code>
                </pre>
              </div>
            </div>
            </div>
            <div className="mt-10 flex items-center justify-between rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#111116] p-5">
              <div>
                <p className="text-sm font-semibold text-zinc-950 dark:text-white">
                  Ready to authenticate requests?
                </p>
                <p className="mt-0.5 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                  Mint your personal Bearer API key and test gateway latency live.
                </p>
              </div>
              <Button type="button" variant="accent" onClick={() => setActiveTab("keys")}>
                Open API Keys & Usage
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* Tab 2: Authenticated Token Factory API Key & Telemetry Console */}
      {activeTab === "keys" && (
        <section id="keys" className="border-b border-zinc-200 dark:border-white/10">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6">
            {!user ? (
              <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-violet-500" />
                    <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                      Developer API Keys & Metered Telemetry
                    </h3>
                  </div>
                  <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                    Sign in to mint personal{" "}
                    <code className="font-mono text-zinc-900 dark:text-zinc-200">
                      wurie_sk_live_...
                    </code>{" "}
                    Bearer credentials, enforce key revocation, and monitor real
                    token consumption and gateway latency across endpoints.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={signingIn}
                  className="shrink-0"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {signingIn ? "Signing in..." : "Sign in with Google"}
                  </span>
                </Button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Key Minting Header */}
                <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-5 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-950 dark:text-white">
                      <KeyRound className="h-4 w-4 text-violet-500" />
                      Token Factory API Keys
                    </h3>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                      Signed in as{" "}
                      <span className="font-medium text-zinc-900 dark:text-zinc-200">
                        {user.email}
                      </span>
                      . Keys are SHA-256 hashed at rest and metered per gateway
                      request.
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    <form onSubmit={handleCreateKey} className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={newKeyLabel}
                        onChange={(e) => setNewKeyLabel(e.target.value)}
                        placeholder="Key label (e.g. Staging IVR)"
                        className="rounded-lg border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#050507] px-3 py-2 text-xs text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                      />
                      <Button type="submit" size="sm" disabled={creatingKey}>
                        <Plus className="h-3.5 w-3.5" />
                        <span>Mint Key</span>
                      </Button>
                      <button
                        type="button"
                        onClick={loadDeveloperConsole}
                        aria-label="Refresh telemetry"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <RefreshCw
                          className={cn(
                            "h-3.5 w-3.5",
                            loadingConsole && "animate-spin"
                          )}
                        />
                      </button>
                    </form>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono text-zinc-500">Scopes:</span>
                      {(["chat", "audio", "documents"] as const).map((sc) => {
                        const checked = newKeyScopes.includes(sc);
                        return (
                          <label
                            key={sc}
                            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:text-zinc-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setNewKeyScopes((prev) => {
                                  if (prev.includes(sc)) {
                                    return prev.length > 1
                                      ? prev.filter((item) => item !== sc)
                                      : prev;
                                  }
                                  return [...prev, sc];
                                });
                              }}
                              className="h-3 w-3 accent-violet-600"
                            />
                            <span>{sc}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* One-time Secret Reveal + Live End-to-End Key Test */}
                {newlyMintedSecret && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="h-4 w-4" />
                          One-Time Secret Key (Copy Now)
                        </p>
                        <p className="mt-1.5 break-all font-mono text-xs text-zinc-950 dark:text-white">
                          {newlyMintedSecret}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard.writeText(newlyMintedSecret);
                            toast.success("Secret API key copied");
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Key</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleRunGatewayTest}
                          disabled={testingGateway}
                        >
                          <Play className="h-3.5 w-3.5" />
                          <span>
                            {testingGateway
                              ? "Verifying..."
                              : "Verify Key Live"}
                          </span>
                        </Button>
                      </div>
                    </div>

                    {gatewayTestOutput && (
                      <div className="mt-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#050507] p-3 text-xs">
                        <p className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                          200 OK · {gatewayTestOutput.model} ·{" "}
                          {gatewayTestOutput.latencyMs} ms
                        </p>
                        <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                          {gatewayTestOutput.reply}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Keys Table */}
                <div className="divide-y divide-zinc-200 dark:divide-white/10">
                  {keys.length === 0 ? (
                    <p className="py-4 text-xs text-zinc-500">
                      No API keys minted yet. Create one above to authenticate
                      external SDK calls.
                    </p>
                  ) : (
                    keys.map((tok) => (
                      <div
                        key={tok.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-zinc-950 dark:text-white">
                              {tok.label}
                            </p>
                            <span
                              className={cn(
                                "font-mono text-[10px] uppercase",
                                tok.status === "active"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-500"
                              )}
                            >
                              {tok.status}
                            </span>
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-zinc-500 tabular-nums">
                            {tok.keyPreview} · scope: {tok.scope} ·{" "}
                            {tok.requestCount} requests ·{" "}
                            {tok.tokensConsumed.toLocaleString()} tokens
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {tok.status === "active" && (
                            <button
                              type="button"
                              onClick={() => handleRevokeKey(tok.id)}
                              aria-label={`Revoke ${tok.label}`}
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/10 px-2.5 py-1 font-mono text-[11px] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Revoke
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Monthly Quota & Inference Routing Bar */}
                {usage?.quota && (
                  <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-4 space-y-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                          Workspace Quota ·{" "}
                          <span className="text-zinc-950 dark:text-white font-semibold">
                            {usage.quota.plan}
                          </span>
                        </p>
                        <p className="mt-1 font-mono text-sm font-semibold text-zinc-950 dark:text-white tabular-nums">
                          {usage.quota.monthlyTokensUsed.toLocaleString()} /{" "}
                          {usage.quota.monthlyQuotaTokens.toLocaleString()} tokens
                          used this month
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                        <span
                          className={cn(
                            "font-medium",
                            usage.quota.quotaState === "Limit Reached"
                              ? "text-rose-500"
                              : usage.quota.quotaState === "Approaching Cap"
                              ? "text-amber-500"
                              : "text-emerald-600 dark:text-emerald-400"
                          )}
                        >
                          State: {usage.quota.quotaState}
                        </span>
                        <span className="text-zinc-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-zinc-500">
                          Resets {usage.quota.resetDate}
                        </span>
                      </div>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
                      <div
                        style={{ width: `${Math.max(2, usage.quota.percentUsed)}%` }}
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          usage.quota.quotaState === "Limit Reached"
                            ? "bg-rose-500"
                            : usage.quota.quotaState === "Approaching Cap"
                            ? "bg-amber-500"
                            : "bg-violet-600 dark:bg-violet-500"
                        )}
                      />
                    </div>

                    {workersHealth && (
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-zinc-200 dark:border-white/10 pt-3 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                        <span>
                          Wurie3n LLM:{" "}
                          <strong className="font-medium text-zinc-950 dark:text-zinc-200">
                            {workersHealth.llmConfigured
                              ? "Custom Worker Active"
                              : "Sovereign Fallback"}
                          </strong>
                        </span>
                        <span>
                          WurieSpeech STT:{" "}
                          <strong className="font-medium text-zinc-950 dark:text-zinc-200">
                            {workersHealth.sttConfigured
                              ? "Custom Worker Active"
                              : "Sovereign Fallback"}
                          </strong>
                        </span>
                        <span>
                          WurieSpeech TTS:{" "}
                          <strong className="font-medium text-zinc-950 dark:text-zinc-200">
                            {workersHealth.ttsConfigured
                              ? "Custom Worker Active"
                              : "Sovereign Fallback"}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Live Usage & Latency Telemetry */}
                {usage && (
                  <div className="border-t border-zinc-200 dark:border-white/10 pt-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <h4 className="flex items-center gap-2 text-sm font-semibold text-zinc-950 dark:text-white">
                        <BarChart3 className="h-4 w-4 text-violet-500" />
                        Usage & Gateway Latency Telemetry
                      </h4>
                      <span className="font-mono text-[11px] text-zinc-500">
                        7-Day Rolling Window
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-4">
                        <p className="font-mono text-[11px] text-zinc-500">
                          Total Requests
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold text-zinc-950 dark:text-white tabular-nums">
                          {usage.totals.totalRequests.toLocaleString()}
                        </p>
                      </div>
                      <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-4">
                        <p className="font-mono text-[11px] text-zinc-500">
                          Tokens Metered
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold text-zinc-950 dark:text-white tabular-nums">
                          {usage.totals.totalTokens.toLocaleString()}
                        </p>
                      </div>
                      <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-4">
                        <p className="font-mono text-[11px] text-zinc-500">
                          Avg Latency
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {usage.totals.avgLatencyMs} ms
                        </p>
                      </div>
                      <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-4">
                        <p className="font-mono text-[11px] text-zinc-500">
                          Active Keys
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold text-violet-600 dark:text-violet-400 tabular-nums">
                          {usage.totals.activeKeys}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                      {/* 7-Day Request Bar Chart */}
                      <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-4 lg:col-span-7">
                        <p className="font-mono text-[11px] text-zinc-500">
                          Daily Gateway Requests & Tokens
                        </p>
                        <div className="mt-5 grid h-36 grid-cols-7 items-end gap-2">
                          {usage.dailySeries.map((day) => {
                            const heightPct =
                              day.requests > 0
                                ? Math.max(
                                    14,
                                    Math.round(
                                      (day.requests / maxDailyRequests) * 100
                                    )
                                  )
                                : 4;
                            return (
                              <div
                                key={day.date}
                                className="flex h-full flex-col items-center justify-end gap-1.5"
                              >
                                <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                                  {day.requests > 0 ? day.requests : ""}
                                </span>
                                <div
                                  title={`${day.date}: ${day.requests} req · ${day.tokens} tokens`}
                                  style={{ height: `${heightPct}%` }}
                                  className={cn(
                                    "w-full max-w-[32px] rounded-t transition-all",
                                    day.requests > 0
                                      ? "bg-violet-600 dark:bg-violet-500"
                                      : "bg-zinc-200 dark:bg-white/10"
                                  )}
                                />
                                <span className="font-mono text-[10px] text-zinc-500 tabular-nums">
                                  {day.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Endpoint Latency Breakdown */}
                      <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-4 lg:col-span-5">
                        <p className="flex items-center gap-1.5 font-mono text-[11px] text-zinc-500">
                          <Activity className="h-3.5 w-3.5 text-emerald-500" />
                          Endpoint Breakdown
                        </p>
                        {usage.byEndpoint.length === 0 ? (
                          <p className="mt-6 text-xs text-zinc-500">
                            Run a Wuuri chat, WurieDoc extraction, or live key
                            test to populate endpoint latency metrics.
                          </p>
                        ) : (
                          <div className="mt-3 space-y-2.5">
                            {usage.byEndpoint.map((ep) => (
                              <div
                                key={ep.endpoint}
                                className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-mono text-[11px] font-medium text-zinc-950 dark:text-white">
                                    {ep.endpoint}
                                  </p>
                                  <p className="font-mono text-[10px] text-zinc-500 tabular-nums">
                                    {ep.requests} calls ·{" "}
                                    {ep.tokens.toLocaleString()} tok
                                  </p>
                                </div>
                                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
                                  {ep.avgLatencyMs} ms
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
      )}

      {/* Tab: Official WhatsApp Channel */}
      {activeTab === "whatsapp" && <WhatsappChannelPanel />}

      {/* Tab 3: Commercial Pricing & Infrastructure Modes */}
      {activeTab === "pricing" && (
        <>
          <section
            id="pricing"
            className="border-b border-zinc-200 dark:border-white/10"
          >
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Commercial Tiers & Enforced Quotas
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                  Predictable Token Metering & Dedicated Enterprise SLAs
                </h2>
                <p className="mt-2 text-sm text-zinc-600 dark:text-[#A1A1AA]">
                  Every API key enforces strict monthly quota boundaries with
                  zero hidden data retention.
                </p>
              </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING_TIERS.map((tier) => {
              const isCurrent = usage?.quota?.plan === tier.id;
              return (
                <div
                  key={tier.id}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border bg-white dark:bg-[#0A0A0C] p-6",
                    tier.id === "growth"
                      ? "border-violet-500/60"
                      : "border-zinc-200 dark:border-white/10"
                  )}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-semibold text-zinc-950 dark:text-white">
                        {tier.name}
                      </h3>
                      {isCurrent && (
                        <span className="font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                          Current Plan
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                      {tier.audience}
                    </p>

                    <div className="mt-5 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-bold text-zinc-950 dark:text-white tabular-nums">
                        {tier.priceLabel}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {tier.cadence}
                      </span>
                    </div>

                    <dl className="mt-6 space-y-3 border-t border-zinc-200 dark:border-white/10 pt-5 text-xs">
                      <div className="flex justify-between gap-4">
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          Monthly Quota
                        </dt>
                        <dd className="text-right font-mono font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {tier.monthlyQuota}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          Rate Limit
                        </dt>
                        <dd className="text-right font-mono text-zinc-900 dark:text-zinc-100 tabular-nums">
                          {tier.rateLimit}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          Data Policy
                        </dt>
                        <dd className="text-right font-medium text-emerald-600 dark:text-emerald-400">
                          {tier.retention}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-zinc-500 dark:text-zinc-400">
                          Support
                        </dt>
                        <dd className="text-right text-zinc-900 dark:text-zinc-100">
                          {tier.support}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 border-t border-zinc-200 dark:border-white/10 pt-4">
                    <Button
                      variant={tier.id === "growth" ? "default" : "outline"}
                      className="w-full"
                      disabled={isCurrent || switchingPlan === tier.id}
                      onClick={() => handleSelectPlan(tier.id)}
                    >
                      {isCurrent
                        ? "Active Workspace Plan"
                        : switchingPlan === tier.id
                        ? "Updating Plan..."
                        : tier.ctaLabel}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Deployment Modes Comparison */}
      <section className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-[#0B0B10]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Private Infrastructure
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
              Deployment Modes Built for Regulated & Remote Environments
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {DEPLOYMENT_MODES.map((mode) => (
              <div
                key={mode.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-zinc-950 dark:text-white">
                      {mode.name}
                    </h3>
                    {mode.id === "onprem" ? (
                      <Lock className="h-4 w-4 text-violet-500" />
                    ) : (
                      <Server className="h-4 w-4 text-emerald-500" />
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                    {mode.audience}
                  </p>

                  <dl className="mt-6 space-y-3 border-t border-zinc-200 dark:border-white/10 pt-5 text-xs">
                    <div className="flex justify-between gap-4">
                      <dt className="text-zinc-500 dark:text-zinc-400">
                        Residency
                      </dt>
                      <dd className="text-right font-medium text-zinc-900 dark:text-zinc-100">
                        {mode.residency}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-zinc-500 dark:text-zinc-400">
                        Latency
                      </dt>
                      <dd className="text-right font-mono text-zinc-900 dark:text-zinc-100 tabular-nums">
                        {mode.latencyTarget}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-zinc-500 dark:text-zinc-400">
                        Compute
                      </dt>
                      <dd className="text-right text-zinc-900 dark:text-zinc-100">
                        {mode.hardware}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-zinc-500 dark:text-zinc-400">
                        Retention
                      </dt>
                      <dd className="text-right text-emerald-600 dark:text-emerald-400 font-medium">
                        {mode.retentionPolicy}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-zinc-500 dark:text-zinc-400">
                        Controls
                      </dt>
                      <dd className="text-right text-zinc-900 dark:text-zinc-100">
                        {mode.compliance}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-white/10">
                  <Button
                    variant={mode.id === "onprem" ? "default" : "outline"}
                    className="w-full"
                    onClick={() => onOpenPilot(mode.name)}
                  >
                    Request {mode.name}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
        </>
      )}

      {/* Tab 4: Wurie Work Agents */}
      {activeTab === "agents" && (
      <section id="work-agents">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Workflow Orchestration · Wurie Work Agents
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                Deterministic Workflows Across Voice, WhatsApp, and Documents
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
              <Workflow className="h-4 w-4 text-violet-500" />
              Tool-Calling Guardrails Included
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {WORK_AGENTS.map((agent) => (
              <div
                key={agent.id}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-zinc-500 dark:text-zinc-400">
                      {agent.channel}
                    </span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {agent.avgThroughput}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-zinc-950 dark:text-white">
                    {agent.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                    {agent.summary}
                  </p>
                </div>

                <div className="mt-6 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] p-4">
                  <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    Execution Pipeline
                  </p>
                  <div className="mt-3 space-y-2">
                    {agent.steps.map((step, index) => (
                      <div
                        key={step}
                        className="flex items-center gap-2.5 text-xs text-zinc-800 dark:text-zinc-200"
                      >
                        <span className="font-mono text-[11px] text-violet-600 dark:text-violet-400 tabular-nums">
                          0{index + 1}
                        </span>
                        <ArrowRight className="h-3 w-3 text-zinc-400" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Live Work Agents Control Center */}
          <div className="mt-12 rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#0A0A0C] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-[#45148E] dark:text-violet-400" />
                  <span className="font-mono text-xs uppercase tracking-wider text-[#45148E] dark:text-violet-400">
                    Live Multi-Agent Control Center
                  </span>
                </div>
                <h3 className="mt-1.5 text-xl font-bold text-zinc-950 dark:text-white">
                  Signed Webhook Workflows & Execution Runs
                </h3>
                <p className="mt-1 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                  Route Web &quot;Agents&quot; turns or WhatsApp{" "}
                  <code className="font-mono text-zinc-900 dark:text-zinc-200">
                    /agent
                  </code>{" "}
                  messages through 5 specialized agents with HMAC-SHA256 webhook
                  delivery.
                </p>
              </div>
              {user && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadDeveloperConsole()}
                  disabled={loadingConsole}
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      loadingConsole && "animate-spin"
                    )}
                  />
                  <span>Refresh</span>
                </Button>
              )}
            </div>

            {!user ? (
              <div className="mt-6 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111116] p-8 text-center">
                <Lock className="mx-auto h-7 w-7 text-[#45148E] dark:text-violet-400" />
                <h4 className="mt-3 text-base font-semibold text-zinc-950 dark:text-white">
                  Sign in to configure Work Agent webhooks
                </h4>
                <p className="mx-auto mt-1 max-w-md text-xs text-zinc-600 dark:text-[#A1A1AA]">
                  Connect HTTPS endpoints (ERP, Slack, CRM, Customs Dispatch),
                  inspect WhatsApp/Web agent traces, and test live multi-agent
                  runs.
                </p>
                <Button
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={signingIn}
                  className="mt-5"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {signingIn ? "Signing in..." : "Sign in with Google"}
                  </span>
                </Button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left Column: Create + List Workflows */}
                <div className="space-y-6 lg:col-span-6">
                  <form
                    onSubmit={handleCreateWorkflow}
                    className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111116] p-5 space-y-4"
                  >
                    <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                      Register Agent Workflow
                    </h4>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="wf-name"
                          className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                        >
                          Workflow Name
                        </label>
                        <input
                          id="wf-name"
                          type="text"
                          required
                          maxLength={80}
                          value={wfName}
                          onChange={(e) => setWfName(e.target.value)}
                          placeholder="e.g., Conakry Port Customs Router"
                          className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="wf-channel"
                          className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                        >
                          Channel Trigger
                        </label>
                        <select
                          id="wf-channel"
                          value={wfChannel}
                          onChange={(e) =>
                            setWfChannel(
                              e.target.value as "all" | "web" | "whatsapp"
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                        >
                          <option value="all">Web + WhatsApp</option>
                          <option value="web">Web Workspace</option>
                          <option value="whatsapp">WhatsApp Only</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="wf-webhook"
                        className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                      >
                        Signed HTTPS Webhook Destination{" "}
                        <span className="font-normal text-zinc-400">
                          (optional · SSRF-protected)
                        </span>
                      </label>
                      <input
                        id="wf-webhook"
                        type="url"
                        value={wfWebhookUrl}
                        onChange={(e) => setWfWebhookUrl(e.target.value)}
                        placeholder="https://api.yourcompany.com/webhooks/wuuri-agents"
                        className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-3 py-2 font-mono text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      size="sm"
                      disabled={creatingWf}
                      className="w-full sm:w-auto"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>
                        {creatingWf ? "Creating..." : "Create Agent Workflow"}
                      </span>
                    </Button>

                    {newSigningSecret && (
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                        <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                          Copy your HMAC signing secret now (shown once):
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 rounded bg-black/80 px-2.5 py-1.5 font-mono text-[11px] text-emerald-300">
                          <span className="truncate">{newSigningSecret}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(newSigningSecret);
                              toast.success("Signing secret copied");
                            }}
                            className="shrink-0 text-white hover:text-emerald-300 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </form>

                  <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111116] p-5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                        Active Workflows ({workflows.length})
                      </h4>
                      <span className="font-mono text-[11px] text-zinc-400">
                        X-Wurie-Signature
                      </span>
                    </div>

                    {workflows.length === 0 ? (
                      <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
                        No workflows registered yet. Create one above to auto-route
                        WhatsApp documents or dispatch signed webhooks.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        {workflows.map((wf) => (
                          <div
                            key={wf.id}
                            className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "h-2 w-2 rounded-full",
                                    wf.enabled
                                      ? "bg-emerald-500"
                                      : "bg-zinc-400"
                                  )}
                                />
                                <p className="truncate text-xs font-semibold text-zinc-950 dark:text-white">
                                  {wf.name}
                                </p>
                                <span className="rounded border border-zinc-200 dark:border-white/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-zinc-500">
                                  {wf.triggerChannel}
                                </span>
                              </div>
                              {wf.webhookUrl ? (
                                <p className="mt-1 flex items-center gap-1 truncate font-mono text-[11px] text-zinc-500">
                                  <Link2 className="h-3 w-3 shrink-0" />
                                  <span className="truncate">
                                    {wf.webhookUrl}
                                  </span>
                                  {wf.webhookSecretHint && (
                                    <span className="text-zinc-400">
                                      ({wf.webhookSecretHint})
                                    </span>
                                  )}
                                </p>
                              ) : (
                                <p className="mt-1 text-[11px] text-zinc-500">
                                  Canvas Operational Report only
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleToggleWorkflow(wf)}
                                title={wf.enabled ? "Pause" : "Enable"}
                                className={cn(
                                  "inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer transition-colors",
                                  wf.enabled
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "border-zinc-200 dark:border-white/10 text-zinc-400"
                                )}
                              >
                                <Power className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteWorkflow(wf.id)}
                                aria-label={`Delete ${wf.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Live Multi-Agent Test Runner & Recent Runs */}
                <div className="space-y-6 lg:col-span-6">
                  <form
                    onSubmit={handleRunAgentTest}
                    className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111116] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                        Live Multi-Agent Test Runner
                      </h4>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                        <Globe className="h-3 w-3" />
                        Search Grounded
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={agentTestGoal}
                      onChange={(e) => setAgentTestGoal(e.target.value)}
                      placeholder="Describe an operational goal for Wuuri's 5-agent team..."
                      className="w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-3 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={runningAgentTest || !agentTestGoal.trim()}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>
                        {runningAgentTest
                          ? "Orchestrating 5 Agents..."
                          : "Execute Multi-Agent Workflow"}
                      </span>
                    </Button>

                    {agentTestOutput && (
                      <div className="mt-3 rounded-lg border border-[#45148E]/25 bg-zinc-50 dark:bg-[#09090D] p-3.5 text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-zinc-950 dark:text-white">
                            {agentTestOutput.reportTitle}
                          </span>
                          <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {agentTestOutput.totalLatencyMs} ms · webhook:{" "}
                            {agentTestOutput.webhookStatus}
                          </span>
                        </div>
                        <div className="space-y-1 border-t border-zinc-200 dark:border-white/10 pt-2">
                          {agentTestOutput.steps.map((s) => (
                            <div
                              key={s.agent}
                              className="flex items-center justify-between gap-2 text-[11px]"
                            >
                              <span className="text-zinc-700 dark:text-zinc-300">
                                <strong>{s.agent}:</strong> {s.summary}
                              </span>
                              <span className="font-mono text-zinc-400 shrink-0">
                                {s.latencyMs}ms
                              </span>
                            </div>
                          ))}
                        </div>
                        <p className="whitespace-pre-wrap border-t border-zinc-200 dark:border-white/10 pt-2 text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {agentTestOutput.fullText}
                        </p>
                      </div>
                    )}
                  </form>

                  <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111116] p-5">
                    <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                      Recent Cross-Channel Agent Runs ({agentRuns.length})
                    </h4>
                    {agentRuns.length === 0 ? (
                      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                        Run an agent workflow above, toggle Agents in Wuuri
                        Workspace, or send{" "}
                        <code className="font-mono">/agent ...</code> on
                        WhatsApp to inspect traces here.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2 max-h-72 overflow-y-auto">
                        {agentRuns.map((run) => (
                          <div
                            key={run.id}
                            className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="rounded bg-[#45148E]/10 dark:bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#45148E] dark:text-violet-300">
                                  {run.channel}
                                </span>
                                <span className="font-mono text-[10px] text-zinc-500">
                                  {run.detectedLanguage}
                                </span>
                              </div>
                              <span className="font-mono text-[10px] text-zinc-400 tabular-nums">
                                {run.totalLatencyMs} ms · {run.webhookStatus}
                              </span>
                            </div>
                            <p className="mt-1.5 truncate font-medium text-zinc-900 dark:text-zinc-100">
                              {run.goal}
                            </p>
                            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {Array.isArray(run.stepsJson)
                                ? `${
                                    run.stepsJson.filter(
                                      (s) => s.status === "completed"
                                    ).length
                                  } agents executed`
                                : "Completed"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Autonomous Scheduled Agents */}
          {user && (
            <div className="mt-8 rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#0A0A0C] p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 dark:border-white/10 pb-5 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#45148E] dark:text-violet-400" />
                    <span className="font-mono text-xs uppercase tracking-wider text-[#45148E] dark:text-violet-400">
                      Autonomous Background Scheduler
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-xl font-bold text-zinc-950 dark:text-white">
                    Scheduled Agent Briefings &amp; WhatsApp Sync
                  </h3>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                    Run 5-agent operational reports automatically on hourly,
                    daily, or weekly cadences with instant manual triggers.
                  </p>
                </div>
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  60s Server Poller Active
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
                <form
                  onSubmit={handleCreateSchedule}
                  className="space-y-4 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111116] p-5 lg:col-span-5"
                >
                  <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Create Autonomous Schedule
                  </h4>

                  <div>
                    <label
                      htmlFor="sched-name"
                      className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                    >
                      Schedule Name
                    </label>
                    <input
                      id="sched-name"
                      type="text"
                      required
                      maxLength={80}
                      value={schedName}
                      onChange={(e) => setSchedName(e.target.value)}
                      placeholder="e.g., Daily Conakry Port Customs Digest"
                      className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="sched-cadence"
                        className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                      >
                        Cadence
                      </label>
                      <select
                        id="sched-cadence"
                        value={schedCadence}
                        onChange={(e) =>
                          setSchedCadence(
                            e.target.value as "hourly" | "daily" | "weekly"
                          )
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-2.5 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                      >
                        <option value="hourly">Hourly</option>
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="sched-hour"
                        className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                      >
                        Hour (UTC)
                      </label>
                      <input
                        id="sched-hour"
                        type="number"
                        min={0}
                        max={23}
                        value={schedHourUtc}
                        onChange={(e) =>
                          setSchedHourUtc(Number(e.target.value))
                        }
                        className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-2.5 py-2 font-mono text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="sched-lang"
                        className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                      >
                        Language
                      </label>
                      <select
                        id="sched-lang"
                        value={schedLang}
                        onChange={(e) => setSchedLang(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-2.5 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                      >
                        <option value="Auto">Auto</option>
                        <option value="English">English</option>
                        <option value="French">French</option>
                        <option value="Pular">Pular</option>
                        <option value="Susu">Susu</option>
                        <option value="Malinke">Malinke</option>
                        <option value="Wolof">Wolof</option>
                        <option value="Arabic">Arabic</option>
                      </select>
                    </div>
                  </div>

                  {orgs.length > 0 && (
                    <div>
                      <label
                        htmlFor="sched-org"
                        className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                      >
                        Organization Scope (optional)
                      </label>
                      <select
                        id="sched-org"
                        value={schedOrgId}
                        onChange={(e) => setSchedOrgId(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                      >
                        <option value="">Personal Workspace</option>
                        {orgs.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name} ({o.myRole})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="sched-goal"
                      className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                    >
                      Recurring Briefing Prompt
                    </label>
                    <textarea
                      id="sched-goal"
                      rows={3}
                      required
                      maxLength={1500}
                      value={schedGoal}
                      onChange={(e) => setSchedGoal(e.target.value)}
                      placeholder="Summarize West African logistics bottlenecks, port clearance updates, and recommended actions."
                      className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-3 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-4 text-xs text-zinc-700 dark:text-zinc-300">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={schedWhatsapp}
                        onChange={(e) => setSchedWhatsapp(e.target.checked)}
                        className="accent-[#45148E]"
                      />
                      <span>Sync to WhatsApp Session</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={schedWebSearch}
                        onChange={(e) => setSchedWebSearch(e.target.checked)}
                        className="accent-[#45148E]"
                      />
                      <span>Live Search Grounding</span>
                    </label>
                  </div>

                  <Button
                    type="submit"
                    size="sm"
                    disabled={creatingSchedule}
                    className="w-full sm:w-auto"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {creatingSchedule
                        ? "Activating..."
                        : "Activate Autonomous Schedule"}
                    </span>
                  </Button>
                </form>

                <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111116] p-5 lg:col-span-7">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                      Active Agent Schedules ({schedules.length})
                    </h4>
                    <span className="font-mono text-[11px] text-zinc-500">
                      Cloud SQL Persisted
                    </span>
                  </div>

                  {schedules.length === 0 ? (
                    <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
                      No autonomous schedules configured yet. Add one to run
                      briefings automatically in the background.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {schedules.map((sched) => (
                        <div
                          key={sched.id}
                          className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-4"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-zinc-950 dark:text-white">
                                {sched.name}
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                                {sched.cadence} · {String(sched.runHourUtc).padStart(2, "0")}:00 UTC ·{" "}
                                {sched.language} ·{" "}
                                <span
                                  className={cn(
                                    sched.lastStatus === "failed"
                                      ? "text-rose-500"
                                      : "text-emerald-600 dark:text-emerald-400"
                                  )}
                                >
                                  {sched.lastStatus || "scheduled"}
                                </span>
                              </p>
                              <p className="mt-1.5 text-xs text-zinc-700 dark:text-zinc-300 line-clamp-2">
                                {sched.goal}
                              </p>
                              <p className="mt-1.5 font-mono text-[10px] text-zinc-400 tabular-nums">
                                Next run:{" "}
                                {new Date(sched.nextRunAt).toLocaleString()}
                                {sched.lastRunAt
                                  ? ` · Last: ${new Date(sched.lastRunAt).toLocaleString()}`
                                  : ""}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={runningScheduleId === sched.id}
                                onClick={() => void handleRunScheduleNow(sched)}
                              >
                                <Play className="h-3 w-3" />
                                <span>
                                  {runningScheduleId === sched.id
                                    ? "Running..."
                                    : "Run Now"}
                                </span>
                              </Button>
                              <button
                                type="button"
                                onClick={() => void handleToggleSchedule(sched)}
                                title={sched.enabled ? "Pause" : "Resume"}
                                className={cn(
                                  "inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer transition-colors",
                                  sched.enabled
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "border-zinc-200 dark:border-white/10 text-zinc-400"
                                )}
                              >
                                <Power className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDeleteSchedule(sched.id)
                                }
                                aria-label={`Delete ${sched.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-400 hover:text-rose-500 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* Tab 5: Team & Organizations (Multi-Seat RBAC) */}
      {activeTab === "orgs" && (
        <section id="orgs">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Multi-Seat Collaboration · RBAC
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                  Team Workspaces &amp; Organization Access
                </h2>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-[#A1A1AA]">
                  Create team workspaces, invite engineers or operators by
                  email, and manage Admin, Operator, and Member permissions.
                </p>
              </div>
              {user && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadDeveloperConsole()}
                  disabled={loadingConsole}
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      loadingConsole && "animate-spin"
                    )}
                  />
                  <span>Refresh</span>
                </Button>
              )}
            </div>

            {!user ? (
              <div className="mt-8 rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#0A0A0C] p-10 text-center">
                <Users className="mx-auto h-8 w-8 text-[#45148E] dark:text-violet-400" />
                <h3 className="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">
                  Sign in to manage Team Workspaces
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs text-zinc-600 dark:text-[#A1A1AA]">
                  Pending organization invitations matching your verified Google
                  email activate automatically upon sign-in.
                </p>
                <Button
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={signingIn}
                  className="mt-6"
                >
                  <LogIn className="h-4 w-4" />
                  <span>
                    {signingIn ? "Signing in..." : "Sign in with Google"}
                  </span>
                </Button>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <form
                    onSubmit={handleCreateOrganization}
                    className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-[#45148E] dark:text-violet-400" />
                      <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                        Create Organization
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                      Establish a shared workspace for your engineering team,
                      enterprise pilot, or operations desk.
                    </p>
                    <div>
                      <label
                        htmlFor="org-name"
                        className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400"
                      >
                        Organization Name
                      </label>
                      <input
                        id="org-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={newOrgName}
                        onChange={(e) => setNewOrgName(e.target.value)}
                        placeholder="e.g., WurieGroup Conakry Ops"
                        className="mt-1 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                      />
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={creatingOrg}
                      className="w-full"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>
                        {creatingOrg ? "Creating..." : "Create Workspace"}
                      </span>
                    </Button>
                  </form>
                </div>

                <div className="space-y-6 lg:col-span-8">
                  {orgs.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                      You are not part of any team workspace yet. Create one on
                      the left or ask a teammate to invite{" "}
                      <span className="font-mono text-zinc-900 dark:text-zinc-200">
                        {user.email}
                      </span>
                      .
                    </div>
                  ) : (
                    orgs.map((org) => {
                      const canAdmin = org.myRole === "admin";
                      return (
                        <div
                          key={org.id}
                          className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6"
                        >
                          <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 dark:border-white/10 pb-4 sm:flex-row sm:items-center">
                            <div>
                              <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                                {org.name}
                              </h3>
                              <p className="mt-0.5 font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                                {org.slug} · {org.plan} ·{" "}
                                {org.monthlyQuotaTokens.toLocaleString()} tok/mo
                                · Your role:{" "}
                                <span className="text-[#45148E] dark:text-violet-400 uppercase">
                                  {org.myRole}
                                </span>
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                              {org.members.length}{" "}
                              {org.members.length === 1 ? "seat" : "seats"}
                            </span>
                          </div>

                          {canAdmin && (
                            <form
                              onSubmit={(e) => handleInviteMember(org.id, e)}
                              className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
                            >
                              <input
                                type="email"
                                required
                                value={inviteEmails[org.id] || ""}
                                onChange={(e) =>
                                  setInviteEmails((prev) => ({
                                    ...prev,
                                    [org.id]: e.target.value,
                                  }))
                                }
                                placeholder="teammate@company.com"
                                aria-label={`Invite email to ${org.name}`}
                                className="flex-1 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                              />
                              <select
                                value={inviteRoles[org.id] || "member"}
                                aria-label={`Role for invited member in ${org.name}`}
                                onChange={(e) =>
                                  setInviteRoles((prev) => ({
                                    ...prev,
                                    [org.id]: e.target.value as
                                      | "admin"
                                      | "operator"
                                      | "member",
                                  }))
                                }
                                className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                              >
                                <option value="member">Member</option>
                                <option value="operator">Operator</option>
                                <option value="admin">Admin</option>
                              </select>
                              <Button
                                type="submit"
                                size="sm"
                                disabled={invitingOrgId === org.id}
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                <span>
                                  {invitingOrgId === org.id
                                    ? "Inviting..."
                                    : "Invite Seat"}
                                </span>
                              </Button>
                            </form>
                          )}

                          <div className="mt-4 divide-y divide-zinc-200 dark:divide-white/10">
                            {org.members.map((member) => {
                              const isOwner = member.userUid === org.ownerUid;
                              return (
                                <div
                                  key={member.id}
                                  className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-medium text-zinc-950 dark:text-white">
                                      {member.displayName || member.email}
                                    </p>
                                    <p className="truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                                      {member.email} · {member.status}
                                      {isOwner ? " · owner" : ""}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {canAdmin && !isOwner ? (
                                      <>
                                        <select
                                          value={member.role}
                                          aria-label={`Role for ${member.email}`}
                                          onChange={(e) =>
                                            void handleChangeMemberRole(
                                              org.id,
                                              member.id,
                                              e.target.value as
                                                | "admin"
                                                | "operator"
                                                | "member"
                                            )
                                          }
                                          className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] px-2.5 py-1.5 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
                                        >
                                          <option value="member">Member</option>
                                          <option value="operator">
                                            Operator
                                          </option>
                                          <option value="admin">Admin</option>
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleRemoveMember(
                                              org.id,
                                              member.id
                                            )
                                          }
                                          aria-label={`Remove ${member.email}`}
                                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-400 hover:text-rose-500 cursor-pointer"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </>
                                    ) : (
                                      <span className="font-mono text-[11px] uppercase text-zinc-500 dark:text-zinc-400">
                                        {member.role}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
