import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { WURIE_MODELS } from "@/src/data/wurieData";
import { Button } from "@/src/components/ui/button";
import { BenchmarkSection } from "@/src/components/BenchmarkSection";
import { ArchitecturalMark } from "@/src/components/ArchitecturalVisuals";

interface ModelsPageProps {
  onOpenPilot: (presetApp?: string) => void;
}

const EASE_SNAPPY = [0.16, 1, 0.3, 1] as const;

export function ModelsPage({ onOpenPilot }: ModelsPageProps) {
  return (
    <div className="bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
            Model Families · WurieCore
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-5xl">
            Weights engineered for tonal speech, native scripts, and field custody.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-lg">
            Each family is trained and evaluated in-house—so speech models hold accuracy in 88 dB pit noise, Adlam and N&apos;Ko scripts stay crisp, and quantized checkpoints run offline.
          </p>
          <div className="mt-6">
            <Link
              to="/research"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
            >
              <span>Read published notes &amp; evaluations</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <BenchmarkSection />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="space-y-8">
          {WURIE_MODELS.map((model, idx) => (
            <motion.article
              key={model.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.34, delay: idx * 0.04, ease: EASE_SNAPPY }}
              className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-10"
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left Summary */}
                <div className="flex flex-col justify-between lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <ArchitecturalMark
                          index={idx}
                          tone={idx % 2 === 0 ? "cobalt" : "steel"}
                        />
                        <span className="font-mono text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
                          {model.modelId}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                        {model.latencyLabel} · {model.footprintLabel}
                      </span>
                    </div>

                    <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
                      {model.name}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                      {model.subtitle}
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      {model.summary}
                    </p>

                    <div className="mt-5">
                      <h3 className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
                        Language &amp; Format Coverage
                      </h3>
                      <p className="mt-1.5 font-mono text-xs leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]">
                        {model.languages.join(" · ")}
                      </p>
                    </div>

                    <div className="mt-5">
                      <h3 className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
                        Where It Helps Most
                      </h3>
                      <ul className="mt-2 space-y-1.5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
                        {model.useCases.map((uc) => (
                          <li key={uc} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-2.5 h-[2px] w-2 shrink-0 bg-[#2836D8]"
                            />
                            <span>{uc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 pt-5 border-t border-[#E3E6EE] dark:border-white/10">
                    <Link
                      to={`/wuuri?tab=${model.playgroundTab}`}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#2836D8] px-4.5 text-xs font-semibold text-white hover:bg-[#1F2BB8] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Open in Wuuri</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-10"
                      onClick={() => onOpenPilot("Private Model Access")}
                    >
                      Request Access
                    </Button>
                  </div>
                </div>

                {/* Right Spec Table */}
                <div className="lg:col-span-7">
                  <div className="overflow-hidden rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#0D0F16]">
                    <div className="border-b border-[#E3E6EE] dark:border-white/10 px-5 py-3.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        Specifications
                      </span>
                      <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        {model.modelId}
                      </span>
                    </div>
                    <dl className="divide-y divide-[#E3E6EE] dark:divide-white/10">
                      {model.specs.map((spec) => (
                        <div
                          key={spec.parameter}
                          className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-12 sm:items-center sm:gap-4"
                        >
                          <dt className="text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] sm:col-span-5">
                            {spec.parameter}
                          </dt>
                          <dd className="font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] tabular-nums sm:col-span-7 sm:text-right">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </section>
    </div>
  );
}
