import * as React from "react";
import { motion } from "motion/react";
import { Play, Scale, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import { useAuth } from "@/src/contexts/AuthContext";
import { useLanguage } from "@/src/contexts/LanguageContext";

interface BenchmarkMetric {
  label: string;
  value: number;
  isWurie: boolean;
}

interface BenchmarkSuite {
  id: string;
  title: string;
  subtitle: string;
  unit: string;
  metrics: BenchmarkMetric[];
}

interface LiveRouteMetric {
  modelId: string;
  requests: number;
  avgLatencyMs: number;
  successRatePct: number;
}

interface LiveScenario {
  id: string;
  label: string;
  language: string;
  prompt: string;
}

interface BenchVoteSummary {
  totalVotes: number;
  totalWurieWins: number;
  byCase: Record<
    string,
    { wurie: number; baseline: number; tie: number; total: number }
  >;
}

interface LiveComparisonResult {
  caseId: string;
  prompt: string;
  language: string;
  dialectGroundedCount: number;
  baseline: { output: string; latencyMs: number; modelLabel: string };
  wurie: { output: string; latencyMs: number; modelLabel: string };
}

interface BenchmarkResponse {
  updatedAt: string;
  region: string;
  suites: BenchmarkSuite[];
  liveTelemetry?: {
    windowDays: number;
    totalCalls: number;
    routes: LiveRouteMetric[];
  };
  benchVotes?: BenchVoteSummary;
  liveScenarios?: LiveScenario[];
  customWorkers?: {
    sttConfigured: boolean;
    ttsConfigured: boolean;
    llmConfigured: boolean;
  };
}

export function BenchmarkSection() {
  const { getFreshToken } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = React.useState<BenchmarkResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  const [selectedScenarioId, setSelectedScenarioId] = React.useState<string>("");
  const [customPrompt, setCustomPrompt] = React.useState<string>("");
  const [evaluating, setEvaluating] = React.useState(false);
  const [comparison, setComparison] = React.useState<LiveComparisonResult | null>(
    null
  );
  const [votedChoice, setVotedChoice] = React.useState<
    "wurie" | "baseline" | "tie" | null
  >(null);
  const [voting, setVoting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/benchmarks")
      .then((res) => res.json())
      .then((json: BenchmarkResponse) => {
        if (active) {
          setData(json);
          if (json.liveScenarios && json.liveScenarios.length > 0) {
            setSelectedScenarioId(json.liveScenarios[0].id);
          }
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const routes = data?.liveTelemetry?.routes ?? [];
  const scenarios = data?.liveScenarios ?? [];
  const activeScenario = scenarios.find((s) => s.id === selectedScenarioId);
  const benchVotes = data?.benchVotes;
  const winRatePct =
    benchVotes && benchVotes.totalVotes > 0
      ? Math.round((benchVotes.totalWurieWins / benchVotes.totalVotes) * 100)
      : null;

  const handleRunComparison = async () => {
    if (evaluating) return;
    const trimmedCustom = customPrompt.trim();
    if (!trimmedCustom && !selectedScenarioId) {
      toast.error("Select a benchmark scenario or enter a custom test message.");
      return;
    }

    setEvaluating(true);
    setVotedChoice(null);
    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/benchmarks/evaluate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          scenarioId: trimmedCustom ? undefined : selectedScenarioId,
          customPrompt: trimmedCustom || undefined,
          language: activeScenario?.language || "Auto",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to run live comparison.");
      }
      setComparison(json as LiveComparisonResult);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Live benchmark comparison failed."
      );
    } finally {
      setEvaluating(false);
    }
  };

  const handleCastVote = async (choice: "wurie" | "baseline" | "tie") => {
    if (!comparison || voting) return;
    setVoting(true);
    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/benchmarks/vote", {
        method: "POST",
        headers,
        body: JSON.stringify({
          caseId: comparison.caseId,
          winnerChoice: choice,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to record preference vote.");
      }
      setVotedChoice(choice);
      setData((prev) =>
        prev ? { ...prev, benchVotes: json.benchVotes as BenchVoteSummary } : prev
      );
      toast.success("Evaluation preference saved.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save preference vote."
      );
    } finally {
      setVoting(false);
    }
  };

  return (
    <section className="border-b border-[#E3E6EE] dark:border-white/10 bg-[#F3F4F8] dark:bg-[#0D0F16]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              {data?.region || "WurieCore"} · {t("Measured Numbers", "Mesures réelles")}
            </p>
            <h2 className="mt-2 max-w-xl text-balance font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              {t(
                "Tested on real speech, messy PDFs, and everyday work.",
                "Testé sur la voix réelle, les PDF complexes et le travail quotidien."
              )}
            </h2>
          </div>
          {data?.updatedAt && (
            <span className="font-mono text-xs text-[#6B7280] dark:text-[#7B8498] tabular-nums">
              {t("Updated", "Mis à jour")} · {data.updatedAt}
            </span>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#E3E6EE] dark:bg-white/10 lg:grid-cols-3">
          {loading
            ? [0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-[#11131A] p-6 sm:p-8 space-y-4 animate-pulse"
                >
                  <div className="h-4 w-2/3 rounded bg-[#F1F3F8] dark:bg-white/10" />
                  <div className="h-3 w-full rounded bg-[#FAFAFB] dark:bg-white/5" />
                  <div className="space-y-3 pt-4">
                    <div className="h-7 w-full rounded bg-[#FAFAFB] dark:bg-white/5" />
                    <div className="h-7 w-4/5 rounded bg-[#FAFAFB] dark:bg-white/5" />
                    <div className="h-7 w-3/5 rounded bg-[#FAFAFB] dark:bg-white/5" />
                  </div>
                </div>
              ))
            : data?.suites.map((suite) => (
                <div
                  key={suite.id}
                  className="flex flex-col justify-between bg-white dark:bg-[#11131A] p-6 sm:p-8"
                >
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]">
                      {suite.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      {suite.subtitle}
                    </p>
                  </div>

                  <div className="mt-6 space-y-4">
                    {suite.metrics.map((metric, mIdx) => (
                      <div key={metric.label}>
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={cn(
                              metric.isWurie
                                ? "font-semibold text-[#0F1420] dark:text-[#F4F6FA]"
                                : "text-[#6B7280] dark:text-[#7B8498]"
                            )}
                          >
                            {metric.label}
                          </span>
                          <span
                            className={cn(
                              "font-mono tabular-nums",
                              metric.isWurie
                                ? "font-semibold text-[#2836D8] dark:text-[#5B76FF]"
                                : "text-[#6B7280] dark:text-[#7B8498]"
                            )}
                          >
                            {metric.value.toFixed(1)}
                            {suite.unit}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F1F3F8] dark:bg-white/10">
                          <motion.div
                            initial={{ scaleX: 0 }}
                            whileInView={{ scaleX: metric.value / 100 }}
                            viewport={{ once: true, amount: 0.3 }}
                            transition={{
                              duration: 0.65,
                              delay: mIdx * 0.08,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            style={{ transformOrigin: "left" }}
                            className={cn(
                              "h-full w-full rounded-full",
                              metric.isWurie
                                ? "bg-[#2836D8] dark:bg-[#5B76FF]"
                                : "bg-[#CDD3E0] dark:bg-white/25"
                            )}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
        </div>

        {/* WurieBench Live Side-by-Side Comparison */}
        <div className="mt-6 rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                {t("WurieBench · Side-by-Side Check", "WurieBench · Comparaison en direct")}
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]">
                {t(
                  "Try a live prompt and compare Wuuri with a general model.",
                  "Testez une requête en direct et comparez Wuuri à un modèle général."
                )}
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280] dark:text-[#7B8498] font-mono tabular-nums">
              <span>
                Votes:{" "}
                <strong className="text-[#0F1420] dark:text-[#F4F6FA]">
                  {(benchVotes?.totalVotes ?? 0).toLocaleString()}
                </strong>
              </span>
              {winRatePct !== null && (
                <span>
                  · Wurie preference:{" "}
                  <strong className="text-[#2836D8] dark:text-[#5B76FF]">
                    {winRatePct}%
                  </strong>
                </span>
              )}
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {scenarios.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {scenarios.map((scenario) => {
                  const isSelected =
                    !customPrompt.trim() && selectedScenarioId === scenario.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => {
                        setSelectedScenarioId(scenario.id);
                        setCustomPrompt("");
                      }}
                      className={cn(
                        "rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer",
                        isSelected
                          ? "border-[#2836D8] bg-[#2836D8]/8 text-[#2836D8] dark:border-[#5B76FF] dark:bg-[#5B76FF]/12 dark:text-[#5B76FF]"
                          : "border-[#E3E6EE] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8] hover:border-[#2836D8]/40 hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                      )}
                    >
                      {scenario.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder={
                  activeScenario?.prompt ||
                  "Enter any coding, writing, operations, or multilingual test prompt..."
                }
                aria-label="Custom benchmark scenario"
                className="flex-1 rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FAFAFB] dark:bg-[#090A0E] px-3.5 py-2.5 text-sm text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
              <Button
                type="button"
                variant="accent"
                onClick={handleRunComparison}
                disabled={evaluating}
                className="shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                {evaluating
                  ? t("Running Comparison...", "Comparaison en cours...")
                  : t("Run Side-by-Side Test", "Lancer la comparaison")}
              </Button>
            </div>

            {!customPrompt.trim() && activeScenario && (
              <p className="text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                <span className="font-mono text-[#2836D8] dark:text-[#5B76FF]">
                  Active case ({activeScenario.language}):
                </span>{" "}
                {activeScenario.prompt}
              </p>
            )}
          </div>

          {comparison && (
            <div className="mt-6 space-y-4 border-t border-[#E3E6EE] dark:border-white/10 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#7B8498]">
                <span className="font-mono">
                  Case: {comparison.caseId} · {comparison.language}
                  {comparison.dialectGroundedCount > 0
                    ? ` · Grounded with ${comparison.dialectGroundedCount} verified dialect phrasings`
                    : ""}
                </span>
                <span className="font-mono tabular-nums">
                  {comparison.wurie.latencyMs} ms vs{" "}
                  {comparison.baseline.latencyMs} ms
                </span>
              </div>

              <div className="grid grid-cols-1 divide-y divide-[#E3E6EE] dark:divide-white/10 lg:grid-cols-2 lg:divide-x lg:divide-y-0 border-y border-[#E3E6EE] dark:border-white/10">
                <div className="py-5 lg:pr-6">
                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                      {comparison.wurie.modelLabel}
                    </p>
                    <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                      {comparison.wurie.latencyMs} ms
                    </span>
                  </div>
                  <p
                    dir="auto"
                    className="whitespace-pre-wrap text-sm leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]"
                  >
                    {comparison.wurie.output}
                  </p>
                </div>

                <div className="py-5 lg:pl-6">
                  <div className="flex items-center justify-between gap-2 pb-2.5">
                    <p className="text-xs font-semibold text-[#4E5668] dark:text-[#9CA5B8]">
                      {comparison.baseline.modelLabel}
                    </p>
                    <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                      {comparison.baseline.latencyMs} ms
                    </span>
                  </div>
                  <p
                    dir="auto"
                    className="whitespace-pre-wrap text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]"
                  >
                    {comparison.baseline.output}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  <Scale className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
                  Which response gave a clearer, more accurate answer?
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: "wurie", label: "Wurie Stronger" },
                      { id: "tie", label: "Parity / Tie" },
                      { id: "baseline", label: "Baseline Stronger" },
                    ] as const
                  ).map((opt) => {
                    const active = votedChoice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={voting}
                        onClick={() => handleCastVote(opt.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60",
                          active
                            ? "border-[#2836D8] bg-[#2836D8] text-white dark:border-[#5B76FF] dark:bg-[#5B76FF] dark:text-[#090A0E]"
                            : "border-[#CDD3E0] dark:border-white/15 text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F1F3F8] dark:hover:bg-white/10"
                        )}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Live Service Activity
              </h3>
              <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#7B8498]">
                Measured directly over the last{" "}
                {data?.liveTelemetry?.windowDays ?? 30} days ·{" "}
                <span className="font-mono tabular-nums text-[#0F1420] dark:text-[#F4F6FA]">
                  {(data?.liveTelemetry?.totalCalls ?? 0).toLocaleString()} requests recorded
                </span>
              </p>
            </div>
            <div className="font-mono text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              Routing:{" "}
              <span className="text-[#0F1420] dark:text-[#F4F6FA]">
                {data?.customWorkers?.sttConfigured ||
                data?.customWorkers?.ttsConfigured ||
                data?.customWorkers?.llmConfigured
                  ? "Dedicated Workers Connected"
                  : "Managed Cluster Active"}
              </span>
            </div>
          </div>

          {routes.length === 0 ? (
            <p className="pt-4 text-xs text-[#6B7280] dark:text-[#7B8498]">
              No live requests recorded yet in this window. Open Wuuri or run a
              side-by-side comparison above to measure route latency.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {routes.map((route) => (
                <div
                  key={route.modelId}
                  className="border-t border-[#E3E6EE] dark:border-white/10 pt-3"
                >
                  <p className="truncate font-mono text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    {route.modelId}
                  </p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                    {route.avgLatencyMs} ms
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                    {route.requests.toLocaleString()} calls ·{" "}
                    {route.successRatePct.toFixed(1)}% 2xx
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
