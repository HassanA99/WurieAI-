import * as React from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { buildTokenFactorySnippets } from "@/src/data/wurieData";
import { useAuth } from "@/src/contexts/AuthContext";
import {
  type AgentRunRecord,
  type AgentRunStep,
  type AgentScheduleRecord,
  type AgentWorkflowRecord,
  type CustomWorkersHealth,
  type DeveloperApiKey,
  type EndpointTab,
  type LangTab,
  type OrganizationRecord,
  type PlatformTab,
  resolveTabFromLocation,
  type UsageSummary,
} from "./platformTypes";

export function usePlatformConsole(onOpenPilot: (presetApp?: string) => void) {
  const { search, hash } = useLocation();
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [activeTab, setActiveTab] = React.useState<PlatformTab>(() =>
    resolveTabFromLocation(search, hash)
  );
  const [endpoint, setEndpoint] = React.useState<EndpointTab>("chat");
  const [lang, setLang] = React.useState<LangTab>("python");
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (search || hash) {
      setActiveTab(resolveTabFromLocation(search, hash));
    }
    if (hash === "#orange-money") {
      window.setTimeout(() => {
        document
          .getElementById("orange-money")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  }, [search, hash]);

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
  const [newlyMintedSecret, setNewlyMintedSecret] = React.useState<
    string | null
  >(null);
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
    "Review last week's shipping delays and prepare an action summary with owners."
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
  const [inviteEmails, setInviteEmails] = React.useState<
    Record<string, string>
  >({});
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
    void loadDeveloperConsole();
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
      if (!res.ok) {
        throw new Error(data.error || "Unable to create organization.");
      }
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
      toast.success(
        data.schedule.enabled ? "Schedule resumed" : "Schedule paused"
      );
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
      toast.error("Unable to copy automatically. Please select the text.");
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
      toast.success("API key minted. Copy and store it securely");
      void loadDeveloperConsole();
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
      void loadDeveloperConsole();
    } catch {
      toast.error("Failed to revoke API key");
    }
  };

  const handleToggleKeyScope = (sc: "chat" | "audio" | "documents") => {
    setNewKeyScopes((prev) => {
      if (prev.includes(sc)) {
        return prev.length > 1 ? prev.filter((item) => item !== sc) : prev;
      }
      return [...prev, sc];
    });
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

  const handleSelectPlan = async (
    tierId: "developer" | "growth" | "enterprise"
  ) => {
    if (tierId === "enterprise") {
      onOpenPilot("Dedicated Team Cluster");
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
        `Workspace updated to ${
          tierId === "growth"
            ? "Growth API (5M tok/mo)"
            : "Developer Sandbox (250k tok/mo)"
        }`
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

  return {
    user,
    signingIn,
    signInWithGoogle,
    activeTab,
    setActiveTab,
    endpoint,
    setEndpoint,
    lang,
    setLang,
    code,
    copied,
    handleCopy,
    keys,
    usage,
    workersHealth,
    loadingConsole,
    loadDeveloperConsole,
    switchingPlan,
    handleSelectPlan,
    newKeyLabel,
    setNewKeyLabel,
    newKeyScopes,
    handleToggleKeyScope,
    creatingKey,
    handleCreateKey,
    newlyMintedSecret,
    testingGateway,
    handleRunGatewayTest,
    gatewayTestOutput,
    handleRevokeKey,
    workflows,
    agentRuns,
    wfName,
    setWfName,
    wfChannel,
    setWfChannel,
    wfWebhookUrl,
    setWfWebhookUrl,
    creatingWf,
    handleCreateWorkflow,
    newSigningSecret,
    handleToggleWorkflow,
    handleDeleteWorkflow,
    agentTestGoal,
    setAgentTestGoal,
    runningAgentTest,
    handleRunAgentTest,
    agentTestOutput,
    orgs,
    newOrgName,
    setNewOrgName,
    creatingOrg,
    handleCreateOrganization,
    inviteEmails,
    setInviteEmails,
    inviteRoles,
    setInviteRoles,
    invitingOrgId,
    handleInviteMember,
    handleChangeMemberRole,
    handleRemoveMember,
    schedules,
    schedName,
    setSchedName,
    schedGoal,
    setSchedGoal,
    schedCadence,
    setSchedCadence,
    schedHourUtc,
    setSchedHourUtc,
    schedLang,
    setSchedLang,
    schedOrgId,
    setSchedOrgId,
    schedWhatsapp,
    setSchedWhatsapp,
    schedWebSearch,
    setSchedWebSearch,
    creatingSchedule,
    handleCreateSchedule,
    runningScheduleId,
    handleRunScheduleNow,
    handleToggleSchedule,
    handleDeleteSchedule,
  };
}
