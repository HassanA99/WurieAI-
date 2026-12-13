import * as React from "react";
import { Copy, LogIn, Play, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import type {
  CustomWorkersHealth,
  DeveloperApiKey,
  UsageSummary,
} from "./platformTypes";

interface KeysAndUsageTabProps {
  user: { email?: string | null } | null;
  signingIn: boolean;
  onSignIn: () => void;
  keys: DeveloperApiKey[];
  usage: UsageSummary | null;
  workersHealth: CustomWorkersHealth | null;
  loadingConsole: boolean;
  onRefresh: () => void;
  newKeyLabel: string;
  onNewKeyLabelChange: (val: string) => void;
  newKeyScopes: string[];
  onToggleScope: (scope: "chat" | "audio" | "documents") => void;
  creatingKey: boolean;
  onCreateKey: (e: React.FormEvent) => void;
  newlyMintedSecret: string | null;
  testingGateway: boolean;
  onRunGatewayTest: () => void;
  gatewayTestOutput: {
    latencyMs: number;
    model: string;
    reply: string;
  } | null;
  onRevokeKey: (id: string) => void;
}

export function KeysAndUsageTab({
  user,
  signingIn,
  onSignIn,
  keys,
  usage,
  workersHealth,
  loadingConsole,
  onRefresh,
  newKeyLabel,
  onNewKeyLabelChange,
  newKeyScopes,
  onToggleScope,
  creatingKey,
  onCreateKey,
  newlyMintedSecret,
  testingGateway,
  onRunGatewayTest,
  gatewayTestOutput,
  onRevokeKey,
}: KeysAndUsageTabProps) {
  const maxDailyRequests = Math.max(
    1,
    ...(usage?.dailySeries.map((d) => d.requests) ?? [1])
  );

  return (
    <section
      id="keys"
      className="border-b border-[#CDD3E0] dark:border-white/10"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8">
          {!user ? (
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  Authentication Required
                </p>
                <h3 className="mt-2 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  Developer API Keys &amp; Metered Telemetry
                </h3>
                <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Sign in to mint personal{" "}
                  <code className="font-mono text-[#0F1420] dark:text-[#F4F6FA]">
                    wurie_sk_live_...
                  </code>{" "}
                  Bearer credentials, enforce key revocation, and monitor real
                  token consumption and gateway latency across endpoints.
                </p>
              </div>
              <Button
                type="button"
                onClick={onSignIn}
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
              <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                    Credentials
                  </p>
                  <h3 className="mt-1 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    Token Factory API Keys
                  </h3>
                  <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                    Signed in as{" "}
                    <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      {user.email}
                    </span>
                    . Keys are SHA-256 hashed at rest and metered per gateway
                    request.
                  </p>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <form
                    onSubmit={onCreateKey}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={newKeyLabel}
                      onChange={(e) => onNewKeyLabelChange(e.target.value)}
                      placeholder="Key label (e.g. Staging IVR)"
                      className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E] px-3.5 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                    />
                    <Button type="submit" size="sm" disabled={creatingKey}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Mint Key</span>
                    </Button>
                    <button
                      type="button"
                      onClick={onRefresh}
                      aria-label="Refresh telemetry"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#CDD3E0] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/5 cursor-pointer"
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
                    <span className="font-mono text-[#6B7280] dark:text-[#7B8498]">
                      Scopes:
                    </span>
                    {(["chat", "audio", "documents"] as const).map((sc) => {
                      const checked = newKeyScopes.includes(sc);
                      return (
                        <label
                          key={sc}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-2.5 py-0.5 font-mono text-[11px] text-[#0F1420] dark:text-[#F4F6FA] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleScope(sc)}
                            className="h-3 w-3 accent-[#2836D8] dark:accent-[#5B76FF]"
                          />
                          <span>{sc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {newlyMintedSecret && (
                <div className="rounded-2xl border border-emerald-700/30 dark:border-emerald-400/30 bg-emerald-500/5 p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        One-Time Secret Key (Copy Now)
                      </p>
                      <p className="mt-1.5 break-all font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA]">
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
                        onClick={onRunGatewayTest}
                        disabled={testingGateway}
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>
                          {testingGateway ? "Verifying..." : "Verify Key Live"}
                        </span>
                      </Button>
                    </div>
                  </div>

                  {gatewayTestOutput && (
                    <div className="mt-3 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-3.5 text-xs">
                      <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                        200 OK · {gatewayTestOutput.model} ·{" "}
                        {gatewayTestOutput.latencyMs} ms
                      </p>
                      <p className="mt-1 text-[#4E5668] dark:text-[#9CA5B8]">
                        {gatewayTestOutput.reply}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="divide-y divide-[#E3E6EE] dark:divide-white/10">
                {keys.length === 0 ? (
                  <p className="py-4 text-xs text-[#6B7280] dark:text-[#7B8498]">
                    No API keys minted yet. Create one above to authenticate
                    external SDK calls.
                  </p>
                ) : (
                  keys.map((tok) => (
                    <div
                      key={tok.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                            {tok.label}
                          </p>
                          <span
                            className={cn(
                              "font-mono text-[11px]",
                              tok.status === "active"
                                ? "text-emerald-700 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            )}
                          >
                            {tok.status}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                          {tok.keyPreview} · scope: {tok.scope} ·{" "}
                          {tok.requestCount} requests ·{" "}
                          {tok.tokensConsumed.toLocaleString()} tokens
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {tok.status === "active" && (
                          <button
                            type="button"
                            onClick={() => onRevokeKey(tok.id)}
                            aria-label={`Revoke ${tok.label}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#CDD3E0] dark:border-white/10 px-2.5 py-1 font-mono text-[11px] text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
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

              {usage?.quota && (
                <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-5 space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                        Workspace Quota ·{" "}
                        <span className="text-[#0F1420] dark:text-[#F4F6FA] font-semibold">
                          {usage.quota.plan}
                        </span>
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                        {usage.quota.monthlyTokensUsed.toLocaleString()} /{" "}
                        {usage.quota.monthlyQuotaTokens.toLocaleString()} tokens
                        used this month
                        {usage.quota.paidTokensBalance &&
                        usage.quota.paidTokensBalance > 0
                          ? ` · includes +${usage.quota.paidTokensBalance.toLocaleString()} Orange Money tokens`
                          : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                      <span
                        className={cn(
                          "font-medium",
                          usage.quota.quotaState === "Limit Reached"
                            ? "text-rose-600 dark:text-rose-400"
                            : usage.quota.quotaState === "Approaching Cap"
                            ? "text-[#2836D8] dark:text-[#5B76FF]"
                            : "text-emerald-700 dark:text-emerald-400"
                        )}
                      >
                        State: {usage.quota.quotaState}
                      </span>
                      <span className="text-[#6B7280]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#6B7280] dark:text-[#7B8498]">
                        Resets {usage.quota.resetDate}
                      </span>
                    </div>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E3E6EE] dark:bg-white/10">
                    <div
                      style={{
                        width: `${Math.max(2, usage.quota.percentUsed)}%`,
                      }}
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        usage.quota.quotaState === "Limit Reached"
                          ? "bg-rose-500"
                          : "bg-[#2836D8] dark:bg-[#4F68F6]"
                      )}
                    />
                  </div>

                  {workersHealth && (
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#E3E6EE] dark:border-white/10 pt-3 font-mono text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                      <span>
                        Wurie3n LLM:{" "}
                        <strong className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                          {workersHealth.llmConfigured
                            ? "Custom Worker Active"
                            : "Managed Fallback"}
                        </strong>
                      </span>
                      <span>
                        WurieSpeech STT:{" "}
                        <strong className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                          {workersHealth.sttConfigured
                            ? "Custom Worker Active"
                            : "Managed Fallback"}
                        </strong>
                      </span>
                      <span>
                        WurieSpeech TTS:{" "}
                        <strong className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                          {workersHealth.ttsConfigured
                            ? "Custom Worker Active"
                            : "Managed Fallback"}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              )}

              {usage && (
                <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      Usage &amp; Gateway Latency Telemetry
                    </h4>
                    <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      7-Day Rolling Window
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4">
                      <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        Total Requests
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                        {usage.totals.totalRequests.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4">
                      <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        Tokens Metered
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                        {usage.totals.totalTokens.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4">
                      <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        Avg Latency
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {usage.totals.avgLatencyMs} ms
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4">
                      <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        Active Keys
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                        {usage.totals.activeKeys}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-5 lg:col-span-7">
                      <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        Daily Gateway Requests &amp; Tokens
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
                              <span className="font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                                {day.requests > 0 ? day.requests : ""}
                              </span>
                              <div
                                title={`${day.date}: ${day.requests} req · ${day.tokens} tokens`}
                                style={{ height: `${heightPct}%` }}
                                className={cn(
                                  "w-full max-w-[32px] rounded-t transition-all",
                                  day.requests > 0
                                    ? "bg-[#2836D8] dark:bg-[#4F68F6]"
                                    : "bg-[#E3E6EE] dark:bg-white/10"
                                )}
                              />
                              <span className="font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                                {day.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-5 lg:col-span-5">
                      <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        Endpoint Breakdown
                      </p>
                      {usage.byEndpoint.length === 0 ? (
                        <p className="mt-6 text-xs text-[#6B7280] dark:text-[#7B8498]">
                          Run a Wuuri chat, WurieDoc extraction, or live key
                          test to populate endpoint latency metrics.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-2.5">
                          {usage.byEndpoint.map((ep) => (
                            <div
                              key={ep.endpoint}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-mono text-[11px] font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                                  {ep.endpoint}
                                </p>
                                <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                                  {ep.requests} calls ·{" "}
                                  {ep.tokens.toLocaleString()} tok
                                </p>
                              </div>
                              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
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
  );
}
