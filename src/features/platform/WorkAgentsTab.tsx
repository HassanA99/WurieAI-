import * as React from "react";
import {
  ArrowRight,
  Copy,
  Link2,
  LogIn,
  Play,
  Plus,
  Power,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { WORK_AGENTS } from "@/src/data/wurieData";
import { Button } from "@/src/components/ui/button";
import { PublicAgentLinksPanel } from "@/src/components/PublicAgentLinksPanel";
import { cn } from "@/src/lib/utils";
import type {
  AgentRunRecord,
  AgentRunStep,
  AgentScheduleRecord,
  AgentWorkflowRecord,
  OrganizationRecord,
} from "./platformTypes";

interface WorkAgentsTabProps {
  user: { email?: string | null } | null;
  signingIn: boolean;
  onSignIn: () => void;
  loadingConsole: boolean;
  onRefresh: () => void;
  workflows: AgentWorkflowRecord[];
  agentRuns: AgentRunRecord[];
  wfName: string;
  onWfNameChange: (val: string) => void;
  wfChannel: "all" | "web" | "whatsapp";
  onWfChannelChange: (val: "all" | "web" | "whatsapp") => void;
  wfWebhookUrl: string;
  onWfWebhookUrlChange: (val: string) => void;
  creatingWf: boolean;
  onCreateWorkflow: (e: React.FormEvent) => void;
  newSigningSecret: string | null;
  onToggleWorkflow: (wf: AgentWorkflowRecord) => void;
  onDeleteWorkflow: (id: string) => void;
  agentTestGoal: string;
  onAgentTestGoalChange: (val: string) => void;
  runningAgentTest: boolean;
  onRunAgentTest: (e: React.FormEvent) => void;
  agentTestOutput: {
    runId: string;
    reportTitle: string;
    fullText: string;
    webhookStatus: string;
    totalLatencyMs: number;
    steps: AgentRunStep[];
  } | null;
  schedules: AgentScheduleRecord[];
  orgs: OrganizationRecord[];
  schedName: string;
  onSchedNameChange: (val: string) => void;
  schedCadence: "hourly" | "daily" | "weekly";
  onSchedCadenceChange: (val: "hourly" | "daily" | "weekly") => void;
  schedHourUtc: number;
  onSchedHourUtcChange: (val: number) => void;
  schedLang: string;
  onSchedLangChange: (val: string) => void;
  schedOrgId: string;
  onSchedOrgIdChange: (val: string) => void;
  schedGoal: string;
  onSchedGoalChange: (val: string) => void;
  schedWhatsapp: boolean;
  onSchedWhatsappChange: (val: boolean) => void;
  schedWebSearch: boolean;
  onSchedWebSearchChange: (val: boolean) => void;
  creatingSchedule: boolean;
  onCreateSchedule: (e: React.FormEvent) => void;
  runningScheduleId: string | null;
  onRunScheduleNow: (sched: AgentScheduleRecord) => void;
  onToggleSchedule: (sched: AgentScheduleRecord) => void;
  onDeleteSchedule: (id: string) => void;
}

export function WorkAgentsTab({
  user,
  signingIn,
  onSignIn,
  loadingConsole,
  onRefresh,
  workflows,
  agentRuns,
  wfName,
  onWfNameChange,
  wfChannel,
  onWfChannelChange,
  wfWebhookUrl,
  onWfWebhookUrlChange,
  creatingWf,
  onCreateWorkflow,
  newSigningSecret,
  onToggleWorkflow,
  onDeleteWorkflow,
  agentTestGoal,
  onAgentTestGoalChange,
  runningAgentTest,
  onRunAgentTest,
  agentTestOutput,
  schedules,
  orgs,
  schedName,
  onSchedNameChange,
  schedCadence,
  onSchedCadenceChange,
  schedHourUtc,
  onSchedHourUtcChange,
  schedLang,
  onSchedLangChange,
  schedOrgId,
  onSchedOrgIdChange,
  schedGoal,
  onSchedGoalChange,
  schedWhatsapp,
  onSchedWhatsappChange,
  schedWebSearch,
  onSchedWebSearchChange,
  creatingSchedule,
  onCreateSchedule,
  runningScheduleId,
  onRunScheduleNow,
  onToggleSchedule,
  onDeleteSchedule,
}: WorkAgentsTabProps) {
  return (
    <section id="work-agents">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
              Team Workflows · Wurie Work Agents
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              Repeatable Workflows Across Voice, WhatsApp, and Documents
            </h2>
          </div>
          <span className="font-mono text-xs text-[#2836D8] dark:text-[#5B76FF]">
            Tool-Calling Guardrails Included
          </span>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {WORK_AGENTS.map((agent) => (
            <div
              key={agent.id}
              className="flex flex-col justify-between rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#6B7280] dark:text-[#7B8498]">
                    {agent.channel}
                  </span>
                  <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {agent.avgThroughput}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  {agent.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  {agent.summary}
                </p>
              </div>

              <div className="mt-6 rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4">
                <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                  Execution Pipeline
                </p>
                <div className="mt-3 space-y-2">
                  {agent.steps.map((step, index) => (
                    <div
                      key={step}
                      className="flex items-center gap-2.5 text-xs text-[#0F1420] dark:text-[#F4F6FA]"
                    >
                      <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                        0{index + 1}
                      </span>
                      <ArrowRight className="h-3 w-3 text-[#6B7280]" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                Live Multi-Agent Control Center
              </p>
              <h3 className="mt-1.5 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                Signed Webhook Workflows &amp; Execution Runs
              </h3>
              <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                Route Web &quot;Agents&quot; turns or WhatsApp{" "}
                <code className="font-mono text-[#0F1420] dark:text-[#F4F6FA]">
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
                onClick={onRefresh}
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
            <div className="mt-6 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-8 text-center">
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                Account Required
              </p>
              <h4 className="mt-2 font-display text-lg font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                Sign in to configure Work Agent webhooks
              </h4>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                Connect HTTPS endpoints (ERP, Slack, CRM, Dispatch), inspect
                WhatsApp/Web agent traces, and test live multi-agent runs.
              </p>
              <Button
                type="button"
                onClick={onSignIn}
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
              <div className="space-y-6 lg:col-span-6">
                <form
                  onSubmit={onCreateWorkflow}
                  className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 space-y-4"
                >
                  <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    Register Agent Workflow
                  </h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="wf-name"
                        className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                      >
                        Workflow Name
                      </label>
                      <input
                        id="wf-name"
                        type="text"
                        required
                        maxLength={80}
                        value={wfName}
                        onChange={(e) => onWfNameChange(e.target.value)}
                        placeholder="e.g., Weekly Invoice & Dispatch Router"
                        className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="wf-channel"
                        className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                      >
                        Channel Trigger
                      </label>
                      <select
                        id="wf-channel"
                        value={wfChannel}
                        onChange={(e) =>
                          onWfChannelChange(
                            e.target.value as "all" | "web" | "whatsapp"
                          )
                        }
                        className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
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
                      className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                    >
                      Signed HTTPS Webhook Destination{" "}
                      <span className="font-normal text-[#6B7280]">
                        (optional · SSRF-protected)
                      </span>
                    </label>
                    <input
                      id="wf-webhook"
                      type="url"
                      value={wfWebhookUrl}
                      onChange={(e) => onWfWebhookUrlChange(e.target.value)}
                      placeholder="https://api.yourcompany.com/webhooks/wuuri-agents"
                      className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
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
                    <div className="rounded-xl border border-emerald-700/30 bg-emerald-500/10 p-3 text-xs">
                      <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Copy your HMAC signing secret now (shown once):
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-[#0F1420] px-2.5 py-1.5 font-mono text-[11px] text-emerald-300">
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

                <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      Active Workflows ({workflows.length})
                    </h4>
                    <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      X-Wurie-Signature
                    </span>
                  </div>

                  {workflows.length === 0 ? (
                    <p className="mt-4 text-xs text-[#6B7280] dark:text-[#7B8498]">
                      No workflows registered yet. Create one above to
                      auto-route WhatsApp documents or dispatch signed webhooks.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {workflows.map((wf) => (
                        <div
                          key={wf.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "font-mono text-[11px]",
                                  wf.enabled
                                    ? "text-emerald-700 dark:text-emerald-400"
                                    : "text-[#6B7280]"
                                )}
                              >
                                {wf.enabled ? "On" : "Paused"}
                              </span>
                              <p className="truncate text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                                {wf.name}
                              </p>
                              <span className="rounded-md border border-[#CDD3E0] dark:border-white/10 px-1.5 py-0.5 font-mono text-[11px] text-[#6B7280]">
                                {wf.triggerChannel}
                              </span>
                            </div>
                            {wf.webhookUrl ? (
                              <p className="mt-1 flex items-center gap-1 truncate font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                                <Link2 className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  {wf.webhookUrl}
                                </span>
                                {wf.webhookSecretHint && (
                                  <span className="opacity-70">
                                    ({wf.webhookSecretHint})
                                  </span>
                                )}
                              </p>
                            ) : (
                              <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                                Canvas Operational Report only
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleWorkflow(wf)}
                              title={wf.enabled ? "Pause" : "Enable"}
                              className={cn(
                                "inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer transition-colors",
                                wf.enabled
                                  ? "border-emerald-700/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                  : "border-[#CDD3E0] dark:border-white/10 text-[#6B7280]"
                              )}
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteWorkflow(wf.id)}
                              aria-label={`Delete ${wf.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CDD3E0] dark:border-white/10 text-[#6B7280] hover:text-rose-500 cursor-pointer"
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

              <div className="space-y-6 lg:col-span-6">
                <form
                  onSubmit={onRunAgentTest}
                  className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      Live Multi-Agent Test Runner
                    </h4>
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Search Grounded
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={agentTestGoal}
                    onChange={(e) => onAgentTestGoalChange(e.target.value)}
                    placeholder="Describe an operational goal for Wuuri's 5-agent team..."
                    className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={runningAgentTest || !agentTestGoal.trim()}
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>
                      {runningAgentTest
                        ? "Running 5-Step Workflow..."
                        : "Execute Multi-Agent Workflow"}
                    </span>
                  </Button>

                  {agentTestOutput && (
                    <div className="mt-3 rounded-xl border border-[#2836D8]/25 dark:border-[#5B76FF]/25 bg-[#FFFFFF] dark:bg-[#11131A] p-3.5 text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                          {agentTestOutput.reportTitle}
                        </span>
                        <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {agentTestOutput.totalLatencyMs} ms · webhook:{" "}
                          {agentTestOutput.webhookStatus}
                        </span>
                      </div>
                      <div className="space-y-1 border-t border-[#E3E6EE] dark:border-white/10 pt-2">
                        {agentTestOutput.steps.map((s) => (
                          <div
                            key={s.agent}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                              <strong className="text-[#0F1420] dark:text-[#F4F6FA]">
                                {s.agent}:
                              </strong>{" "}
                              {s.summary}
                            </span>
                            <span className="font-mono text-[#6B7280] shrink-0">
                              {s.latencyMs}ms
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="whitespace-pre-wrap border-t border-[#E3E6EE] dark:border-white/10 pt-2 text-[#4E5668] dark:text-[#9CA5B8] leading-relaxed">
                        {agentTestOutput.fullText}
                      </p>
                    </div>
                  )}
                </form>

                <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5">
                  <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    Recent Cross-Channel Agent Runs ({agentRuns.length})
                  </h4>
                  {agentRuns.length === 0 ? (
                    <p className="mt-3 text-xs text-[#6B7280] dark:text-[#7B8498]">
                      Run an agent workflow above, toggle Agents in Wuuri
                      Workspace, or send{" "}
                      <code className="font-mono">/agent ...</code> on WhatsApp
                      to inspect traces here.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2 max-h-72 overflow-y-auto">
                      {agentRuns.map((run) => (
                        <div
                          key={run.id}
                          className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="rounded bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 px-1.5 py-0.5 font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">
                                {run.channel}
                              </span>
                              <span className="font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498]">
                                {run.detectedLanguage}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                              {run.totalLatencyMs} ms · {run.webhookStatus}
                            </span>
                          </div>
                          <p className="mt-1.5 truncate font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                            {run.goal}
                          </p>
                          <p className="mt-1 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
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

        {user && (
          <div className="mt-8 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  Autonomous Background Scheduler
                </p>
                <h3 className="mt-1.5 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  Scheduled Agent Briefings &amp; WhatsApp Sync
                </h3>
                <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  Run 5-agent operational reports automatically on hourly, daily,
                  or weekly cadences with instant manual triggers.
                </p>
              </div>
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                60s Server Poller Active
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <form
                onSubmit={onCreateSchedule}
                className="space-y-4 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 lg:col-span-5"
              >
                <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  Create Autonomous Schedule
                </h4>

                <div>
                  <label
                    htmlFor="sched-name"
                    className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                  >
                    Schedule Name
                  </label>
                  <input
                    id="sched-name"
                    type="text"
                    required
                    maxLength={80}
                    value={schedName}
                    onChange={(e) => onSchedNameChange(e.target.value)}
                    placeholder="e.g., Daily Operations & Invoice Digest"
                    className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label
                      htmlFor="sched-cadence"
                      className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                    >
                      Cadence
                    </label>
                    <select
                      id="sched-cadence"
                      value={schedCadence}
                      onChange={(e) =>
                        onSchedCadenceChange(
                          e.target.value as "hourly" | "daily" | "weekly"
                        )
                      }
                      className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-2.5 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                    >
                      <option value="hourly">Hourly</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="sched-hour"
                      className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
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
                        onSchedHourUtcChange(Number(e.target.value))
                      }
                      className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-2.5 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sched-lang"
                      className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                    >
                      Language
                    </label>
                    <select
                      id="sched-lang"
                      value={schedLang}
                      onChange={(e) => onSchedLangChange(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-2.5 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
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
                      className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                    >
                      Organization Scope (optional)
                    </label>
                    <select
                      id="sched-org"
                      value={schedOrgId}
                      onChange={(e) => onSchedOrgIdChange(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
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
                    className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                  >
                    Recurring Briefing Prompt
                  </label>
                  <textarea
                    id="sched-goal"
                    rows={3}
                    required
                    maxLength={1500}
                    value={schedGoal}
                    onChange={(e) => onSchedGoalChange(e.target.value)}
                    placeholder="Summarize logistics bottlenecks, dispatch updates, and recommended actions."
                    className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={schedWhatsapp}
                      onChange={(e) => onSchedWhatsappChange(e.target.checked)}
                      className="accent-[#2836D8] dark:accent-[#5B76FF]"
                    />
                    <span>Sync to WhatsApp Session</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={schedWebSearch}
                      onChange={(e) => onSchedWebSearchChange(e.target.checked)}
                      className="accent-[#2836D8] dark:accent-[#5B76FF]"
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

              <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    Active Agent Schedules ({schedules.length})
                  </h4>
                  <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    Cloud SQL Persisted
                  </span>
                </div>

                {schedules.length === 0 ? (
                  <p className="mt-4 text-xs text-[#6B7280] dark:text-[#7B8498]">
                    No autonomous schedules configured yet. Add one to run
                    briefings automatically in the background.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {schedules.map((sched) => (
                      <div
                        key={sched.id}
                        className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-4"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                              {sched.name}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                              {sched.cadence} ·{" "}
                              {String(sched.runHourUtc).padStart(2, "0")}:00
                              UTC · {sched.language} ·{" "}
                              <span
                                className={cn(
                                  sched.lastStatus === "failed"
                                    ? "text-rose-500"
                                    : "text-emerald-700 dark:text-emerald-400"
                                )}
                              >
                                {sched.lastStatus || "scheduled"}
                              </span>
                            </p>
                            <p className="mt-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8] line-clamp-2">
                              {sched.goal}
                            </p>
                            <p className="mt-1.5 font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                              Next run:{" "}
                              {new Date(sched.nextRunAt).toLocaleString()}
                              {sched.lastRunAt
                                ? ` · Last: ${new Date(
                                    sched.lastRunAt
                                  ).toLocaleString()}`
                                : ""}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={runningScheduleId === sched.id}
                              onClick={() => onRunScheduleNow(sched)}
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
                              onClick={() => onToggleSchedule(sched)}
                              title={sched.enabled ? "Pause" : "Resume"}
                              className={cn(
                                "inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer transition-colors",
                                sched.enabled
                                  ? "border-emerald-700/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                  : "border-[#CDD3E0] dark:border-white/10 text-[#6B7280]"
                              )}
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSchedule(sched.id)}
                              aria-label={`Delete ${sched.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CDD3E0] dark:border-white/10 text-[#6B7280] hover:text-rose-500 cursor-pointer"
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

        {user && <PublicAgentLinksPanel workflows={workflows} />}
      </div>
    </section>
  );
}
