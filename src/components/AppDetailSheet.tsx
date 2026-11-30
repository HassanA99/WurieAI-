import * as React from "react";
import { ArrowUpRight, Check, Layers, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { Sheet } from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import type { WurieAppItem } from "@/src/data/wurieData";

interface AppDetailSheetProps {
  app: WurieAppItem | null;
  onClose: () => void;
  onRequestPilot: (appName: string) => void;
  onLaunchSandbox?: (appId: "wurieops" | "wuriemed") => void;
}

export function AppDetailSheet({
  app,
  onClose,
  onRequestPilot,
  onLaunchSandbox,
}: AppDetailSheetProps) {
  const hasSandbox = app?.id === "wurieops" || app?.id === "wuriemed";

  return (
    <Sheet
      open={Boolean(app)}
      onClose={onClose}
      title={app ? app.name : ""}
      subtitle={app ? `${app.category} · ${app.status}` : undefined}
    >
      {app && (
        <div className="space-y-6">
          <div>
            <p className="text-base font-medium leading-relaxed text-zinc-900 dark:text-zinc-100">
              {app.tagline}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
              {app.summary}
            </p>
          </div>

          <div className="border-t border-zinc-200 dark:border-white/10 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Operational Problem Solved
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {app.problemSolved}
            </p>
          </div>

          <div className="border-t border-zinc-200 dark:border-white/10 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Core Capabilities
            </h3>
            <ul className="mt-3 space-y-2.5">
              {app.capabilities.map((cap) => (
                <li
                  key={cap}
                  className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 dark:border-white/10 pt-5 sm:grid-cols-2">
            <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090B] p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <Layers className="h-3.5 w-3.5 text-violet-500" />
                <span>Underlying Models</span>
              </div>
              <p className="mt-2 font-mono text-xs text-zinc-900 dark:text-zinc-200">
                {app.modelsUsed.join(" · ")}
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090B] p-3.5">
              <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                <span>Deployment Mode</span>
              </div>
              <p className="mt-2 text-xs font-medium text-zinc-900 dark:text-zinc-200">
                {app.deploymentMode}
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-200 dark:border-white/10 pt-5">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Language Coverage:{" "}
              <span className="font-mono text-zinc-900 dark:text-zinc-200">
                {app.languages.join(" · ")}
              </span>
            </p>
          </div>

          <div className="flex flex-col gap-3 border-t border-zinc-200 dark:border-white/10 pt-5 sm:flex-row">
            <Button
              className="flex-1"
              onClick={() => {
                onClose();
                onRequestPilot(app.name);
              }}
            >
              Request {app.name} Pilot
            </Button>
            {hasSandbox && onLaunchSandbox ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const id = app.id as "wurieops" | "wuriemed";
                  onClose();
                  onLaunchSandbox(id);
                }}
                className="whitespace-nowrap shrink-0"
              >
                Try Live Sandbox <ArrowUpRight className="h-4 w-4" />
              </Button>
            ) : (
              <Link
                to="/wuuri"
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/10 px-4 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
              >
                Open Wuuri <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
}
