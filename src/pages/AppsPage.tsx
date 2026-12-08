import * as React from "react";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { WURIE_APPS, type AppCategory, type WurieAppItem } from "@/src/data/wurieData";
import { AppDetailSheet } from "@/src/components/AppDetailSheet";
import { ArchitecturalMark } from "@/src/components/ArchitecturalVisuals";
import {
  VerticalSandboxes,
  type SandboxId,
} from "@/src/components/VerticalSandboxes";
import { cn } from "@/src/lib/utils";

interface AppsPageProps {
  onOpenPilot: (presetApp?: string) => void;
}

const CATEGORIES: AppCategory[] = [
  "All",
  "Assistant",
  "Industry",
  "Healthcare",
  "Climate",
  "Education & Media",
];

const EASE_SNAPPY = [0.16, 1, 0.3, 1] as const;

export function AppsPage({ onOpenPilot }: AppsPageProps) {
  const [category, setCategory] = React.useState<AppCategory>("All");
  const [selectedApp, setSelectedApp] = React.useState<WurieAppItem | null>(
    null
  );
  const [activeSandbox, setActiveSandbox] =
    React.useState<SandboxId>("wurieops");

  const handleLaunchSandbox = (id: SandboxId) => {
    setActiveSandbox(id);
    setTimeout(() => {
      document
        .getElementById("sandboxes")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const filteredApps =
    category === "All"
      ? WURIE_APPS
      : WURIE_APPS.filter((app) => app.category === category);

  return (
    <div className="bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
            Field Applications · WurieApps
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-5xl">
            Operational software built for clinics, ports, rails, and farms.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-lg">
            From Wuuri, our multilingual speech-and-script assistant, to dedicated workflows for mineral logistics, clinical triage, watershed audits, and dubbing.
          </p>

          <div
            role="tablist"
            aria-label="Filter Applications by Sector"
            className="mt-8 inline-flex flex-wrap gap-1 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#F3F4F8]/70 dark:bg-[#11131A] p-1"
          >
            {CATEGORIES.map((cat) => {
              const isActive = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "relative rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                    isActive
                      ? "text-white font-semibold"
                      : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="apps-category-active"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-[#0F1420] dark:bg-[#4F68F6]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#E3E6EE] dark:bg-white/10 md:grid-cols-2 lg:grid-cols-3">
          {filteredApps.map((app, idx) => (
            <motion.button
              key={app.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.03, ease: EASE_SNAPPY }}
              onClick={() => setSelectedApp(app)}
              className="group flex flex-col justify-between bg-white dark:bg-[#11131A] p-7 text-left transition-colors duration-150 hover:bg-[#FFFFFF] dark:hover:bg-[#161923] cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#6B7280] dark:text-[#7B8498]">
                    {app.category} · {app.status}
                  </span>
                  <ArchitecturalMark
                    index={idx}
                    tone={idx % 2 === 0 ? "cobalt" : "steel"}
                  />
                </div>

                <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] group-hover:text-[#2836D8] dark:group-hover:text-[#5B76FF] transition-colors">
                  {app.name}
                </h2>

                <p className="mt-2 text-sm font-medium leading-snug text-[#1E2538] dark:text-[#E5E7EB]">
                  {app.tagline}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  {app.summary}
                </p>
              </div>

              <div className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/10 pt-4">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                  <span className="truncate">{app.modelsUsed.join(" · ")}</span>
                  <span className="text-[#2836D8] dark:text-[#5B76FF] shrink-0">
                    {app.metricsLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA] group-hover:text-[#2836D8] dark:group-hover:text-[#5B76FF]">
                  <span>View details &amp; access</span>
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      <VerticalSandboxes
        activeSandbox={activeSandbox}
        onSelectSandbox={setActiveSandbox}
      />

      <AppDetailSheet
        app={selectedApp}
        onClose={() => setSelectedApp(null)}
        onRequestPilot={(appName) => onOpenPilot(appName)}
        onLaunchSandbox={handleLaunchSandbox}
      />
    </div>
  );
}
