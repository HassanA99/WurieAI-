import * as React from "react";
import { ArrowUpRight, Check } from "lucide-react";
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
            <p className="font-display text-lg font-medium leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]">
              {app.tagline}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              {app.summary}
            </p>
          </div>

          <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-5">
            <h3 className="text-xs font-semibold tracking-wide text-[#6B7280] dark:text-[#7B8498]">
              What It Solves
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#1E2538] dark:text-[#E5E7EB]">
              {app.problemSolved}
            </p>
          </div>

          <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-5">
            <h3 className="text-xs font-semibold tracking-wide text-[#6B7280] dark:text-[#7B8498]">
              Key Capabilities
            </h3>
            <ul className="mt-3 space-y-2.5">
              {app.capabilities.map((cap) => (
                <li
                  key={cap}
                  className="flex items-start gap-2.5 text-sm text-[#1E2538] dark:text-[#E5E7EB]"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-5 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#0D0F16] p-4">
              <p className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
                Powered By
              </p>
              <p className="mt-1.5 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                {app.modelsUsed.join(" · ")}
              </p>
            </div>

            <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#0D0F16] p-4">
              <p className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
                Hosting Options
              </p>
              <p className="mt-1.5 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                {app.deploymentMode}
              </p>
            </div>
          </div>

          <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-5">
            <p className="text-xs text-[#6B7280] dark:text-[#7B8498]">
              Language Support:{" "}
              <span className="font-mono text-[#0F1420] dark:text-[#F4F6FA]">
                {app.languages.join(" · ")}
              </span>
            </p>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#E3E6EE] dark:border-white/10 pt-5 sm:flex-row">
            <Button
              variant="accent"
              className="flex-1"
              onClick={() => {
                onClose();
                onRequestPilot(app.name);
              }}
            >
              Request {app.name} Access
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
                Try Live Demo <ArrowUpRight className="h-4 w-4" />
              </Button>
            ) : (
              <Link
                to="/wuuri"
                onClick={onClose}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#CDD3E0] dark:border-white/15 px-4 text-sm font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8]/70 dark:hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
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
