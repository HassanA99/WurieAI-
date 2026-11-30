import * as React from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Cpu,
  GraduationCap,
  HeartPulse,
  MessageSquareText,
  Pickaxe,
  Satellite,
} from "lucide-react";
import { WURIE_APPS, type AppCategory, type WurieAppItem } from "@/src/data/wurieData";
import { AppDetailSheet } from "@/src/components/AppDetailSheet";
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

const APP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  wuriechat: MessageSquareText,
  wurieops: Pickaxe,
  wuriemed: HeartPulse,
  wurieterra: Satellite,
  wurietutor: GraduationCap,
  wuriestudio: Cpu,
};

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
    <div>
      <section className="border-b border-zinc-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <p className="text-xs font-medium text-[#45148E] dark:text-violet-400">
            Applied Products · WurieApps
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
            Software built on WurieCore for real-world work
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
            From Wuuri, our general assistant, to specialized products for engineering operations, frontline clinical support, geospatial monitoring, STEM learning, and multilingual media. Select any product to inspect its deployment specification.
          </p>

          <div
            role="tablist"
            aria-label="Filter Wurie Apps by Sector"
            className="mt-8 inline-flex flex-wrap gap-1 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#0D0D10] p-1"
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
                    "relative rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                    isActive
                      ? "text-white dark:text-zinc-950 font-semibold"
                      : "text-zinc-600 dark:text-[#A1A1AA] hover:text-zinc-950 dark:hover:text-white"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="apps-category-active"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-zinc-950 dark:bg-white shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-200 dark:bg-white/10 md:grid-cols-2 lg:grid-cols-3">
          {filteredApps.map((app, idx) => {
            const Icon = APP_ICONS[app.id] || Cpu;
            return (
              <motion.button
                key={app.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: idx * 0.03, ease: EASE_SNAPPY }}
                onClick={() => setSelectedApp(app)}
                className="group flex flex-col justify-between bg-white dark:bg-[#0A0A0C] p-6 sm:p-7 text-left transition-colors duration-150 hover:bg-zinc-50 dark:hover:bg-[#111114] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-zinc-500 dark:text-[#A1A1AA]">
                      {app.category} · {app.status}
                    </span>
                    <Icon className="h-4 w-4 text-[#45148E] dark:text-violet-400 shrink-0" />
                  </div>

                  <h2 className="mt-4 font-display text-xl font-semibold tracking-tight text-zinc-950 dark:text-white group-hover:text-[#45148E] dark:group-hover:text-violet-400 transition-colors">
                    {app.name}
                  </h2>

                  <p className="mt-2 text-sm font-medium leading-snug text-zinc-800 dark:text-zinc-200">
                    {app.tagline}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                    {app.summary}
                  </p>
                </div>

                <div className="mt-6 space-y-3 border-t border-zinc-200 dark:border-white/10 pt-4">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="truncate">{app.modelsUsed.join(" · ")}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 shrink-0">
                      {app.metricsLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-zinc-900 dark:text-zinc-200 group-hover:text-[#45148E] dark:group-hover:text-violet-400">
                    <span>View Specification & Pilot</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </div>
                </div>
              </motion.button>
            );
          })}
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
