import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowUpRight, Cpu, FileScan, Mic, Server } from "lucide-react";
import { WURIE_MODELS } from "@/src/data/wurieData";
import { Button } from "@/src/components/ui/button";
import { BenchmarkSection } from "@/src/components/BenchmarkSection";

interface ModelsPageProps {
  onOpenPilot: (presetApp?: string) => void;
}

const MODEL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  wuriespeech: Mic,
  wuriedoc: FileScan,
  wurieedge: Cpu,
  wuriellm: Server,
};

const EASE_SNAPPY = [0.16, 1, 0.3, 1] as const;

export function ModelsPage({ onOpenPilot }: ModelsPageProps) {
  return (
    <div>
      <section className="border-b border-zinc-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <p className="text-xs font-medium text-[#45148E] dark:text-violet-400">
            Foundation Models · WurieCore
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
            One core stack for reasoning, speech, vision, and edge execution
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
            Every Wurie model family is engineered, evaluated, and quantized in-house—delivering deep reasoning, universal speech clarity, messy document parsing, and offline execution on your own infrastructure.
          </p>
          <div className="mt-6">
            <Link
              to="/research"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#45148E] dark:text-violet-400 hover:underline"
            >
              Read System Cards & Safety Evaluations
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <BenchmarkSection />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-8">
          {WURIE_MODELS.map((model, idx) => {
            const Icon = MODEL_ICONS[model.id] || Server;
            return (
              <motion.article
                key={model.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.32, delay: idx * 0.04, ease: EASE_SNAPPY }}
                className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6 sm:p-8"
              >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  {/* Left Summary */}
                  <div className="flex flex-col justify-between lg:col-span-5">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-2 font-mono text-xs text-[#45148E] dark:text-violet-400">
                          <Icon className="h-4 w-4" />
                          {model.modelId}
                        </span>
                        <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {model.latencyLabel} · {model.footprintLabel}
                        </span>
                      </div>

                      <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                        {model.name}
                      </h2>
                      <p className="mt-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        {model.subtitle}
                      </p>
                      <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                        {model.summary}
                      </p>

                      <div className="mt-5">
                        <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                          Language & Modality Coverage
                        </h3>
                        <p className="mt-1.5 font-mono text-xs leading-relaxed text-zinc-800 dark:text-zinc-200">
                          {model.languages.join(" · ")}
                        </p>
                      </div>

                      <div className="mt-5">
                        <h3 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                          Primary Applications
                        </h3>
                        <ul className="mt-2 space-y-1.5 text-sm text-zinc-600 dark:text-[#A1A1AA]">
                          {model.useCases.map((uc) => (
                            <li key={uc} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#45148E] dark:bg-violet-400"
                              />
                              <span>{uc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-3 pt-4 border-t border-zinc-200 dark:border-white/10">
                      <Link
                        to={`/wuuri?tab=${model.playgroundTab}`}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#45148E] px-4 text-xs font-semibold text-white hover:bg-[#381075] transition-colors whitespace-nowrap shrink-0"
                      >
                        Open in Wuuri
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-10"
                        onClick={() => onOpenPilot("Wurie Token Factory")}
                      >
                        Request Model Access
                      </Button>
                    </div>
                  </div>

                  {/* Right Spec Table */}
                  <div className="lg:col-span-7">
                    <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507]">
                      <div className="border-b border-zinc-200 dark:border-white/10 px-4 py-3 flex items-center justify-between">
                        <span className="font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">
                          Technical Specifications
                        </span>
                        <span className="font-mono text-[11px] text-zinc-500">
                          {model.modelId}
                        </span>
                      </div>
                      <dl className="divide-y divide-zinc-200 dark:divide-white/10">
                        {model.specs.map((spec) => (
                          <div
                            key={spec.parameter}
                            className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-12 sm:items-center sm:gap-4"
                          >
                            <dt className="text-xs font-medium text-zinc-500 dark:text-[#A1A1AA] sm:col-span-5">
                              {spec.parameter}
                            </dt>
                            <dd className="font-mono text-xs text-zinc-950 dark:text-white tabular-nums sm:col-span-7 sm:text-right">
                              {spec.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
