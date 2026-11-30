import * as React from "react";
import { cn } from "@/src/lib/utils";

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

interface BenchmarkResponse {
  updatedAt: string;
  region: string;
  suites: BenchmarkSuite[];
  liveTelemetry?: {
    windowDays: number;
    totalCalls: number;
    routes: LiveRouteMetric[];
  };
  customWorkers?: {
    sttConfigured: boolean;
    ttsConfigured: boolean;
    llmConfigured: boolean;
  };
}

export function BenchmarkSection() {
  const [data, setData] = React.useState<BenchmarkResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    fetch("/api/benchmarks")
      .then((res) => res.json())
      .then((json: BenchmarkResponse) => {
        if (active) {
          setData(json);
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

  return (
    <section className="border-b border-zinc-200 dark:border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {data?.region || "WurieCore Evaluation Suite"} · Audited Baselines
            </p>
            <h2 className="mt-2 max-w-xl text-balance text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
              Evaluated Against Real Acoustic & Document Realities
            </h2>
          </div>
          {data?.updatedAt && (
            <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              Dataset Cut · {data.updatedAt}
            </span>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-200 dark:bg-white/10 lg:grid-cols-3">
          {loading
            ? [0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-[#0A0A0C] p-6 sm:p-7 space-y-4 animate-pulse"
                >
                  <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-white/10" />
                  <div className="h-3 w-full rounded bg-zinc-100 dark:bg-white/5" />
                  <div className="space-y-3 pt-4">
                    <div className="h-7 w-full rounded bg-zinc-100 dark:bg-white/5" />
                    <div className="h-7 w-4/5 rounded bg-zinc-100 dark:bg-white/5" />
                    <div className="h-7 w-3/5 rounded bg-zinc-100 dark:bg-white/5" />
                  </div>
                </div>
              ))
            : data?.suites.map((suite) => (
                <div
                  key={suite.id}
                  className="flex flex-col justify-between bg-white dark:bg-[#0A0A0C] p-6 sm:p-7"
                >
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-white">
                      {suite.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                      {suite.subtitle}
                    </p>
                  </div>

                  <div className="mt-6 space-y-4">
                    {suite.metrics.map((metric) => (
                      <div key={metric.label}>
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className={cn(
                              metric.isWurie
                                ? "font-semibold text-zinc-950 dark:text-white"
                                : "text-zinc-500 dark:text-zinc-400"
                            )}
                          >
                            {metric.label}
                          </span>
                          <span
                            className={cn(
                              "font-mono tabular-nums",
                              metric.isWurie
                                ? "font-semibold text-violet-600 dark:text-violet-400"
                                : "text-zinc-500 dark:text-zinc-400"
                            )}
                          >
                            {metric.value.toFixed(1)}
                            {suite.unit}
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-white/10">
                          <div
                            style={{ width: `${metric.value}%` }}
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              metric.isWurie
                                ? "bg-violet-600 dark:bg-violet-500"
                                : "bg-zinc-300 dark:bg-zinc-600"
                            )}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
        </div>

        {/* Live Cloud SQL Gateway Telemetry */}
        <div className="mt-6 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#0A0A0C] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-2 border-b border-zinc-200 dark:border-white/10 pb-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Live Production Gateway Telemetry
              </h3>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-[#A1A1AA]">
                Measured directly from live gateway telemetry over the last{" "}
                {data?.liveTelemetry?.windowDays ?? 30} days ·{" "}
                <span className="font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                  {(data?.liveTelemetry?.totalCalls ?? 0).toLocaleString()} calls recorded
                </span>
              </p>
            </div>
            <div className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
              Inference Routing:{" "}
              <span className="text-zinc-950 dark:text-zinc-200">
                {data?.customWorkers?.sttConfigured ||
                data?.customWorkers?.ttsConfigured ||
                data?.customWorkers?.llmConfigured
                  ? "Dedicated Workers Connected"
                  : "Managed Low-Latency Cluster Active"}
              </span>
            </div>
          </div>

          {routes.length === 0 ? (
            <p className="pt-4 text-xs text-zinc-500 dark:text-zinc-400">
              No live gateway inference calls recorded yet in this window. Run a
              Wuuri chat, WurieDoc scan, or Token Factory key test to stream real
              latency telemetry here.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {routes.map((route) => (
                <div
                  key={route.modelId}
                  className="border-t border-zinc-200 dark:border-white/10 pt-3 sm:border-t-0 sm:border-l sm:pl-4 first:border-l-0 first:pl-0"
                >
                  <p className="truncate font-mono text-xs font-medium text-zinc-950 dark:text-white">
                    {route.modelId}
                  </p>
                  <p className="mt-1 font-mono text-lg font-semibold text-violet-600 dark:text-violet-400 tabular-nums">
                    {route.avgLatencyMs} ms
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500 tabular-nums">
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
