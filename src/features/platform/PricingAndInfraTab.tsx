import * as React from "react";
import { DEPLOYMENT_MODES } from "@/src/data/wurieData";
import { Button } from "@/src/components/ui/button";
import { OrangeMoneyCheckoutPanel } from "@/src/components/OrangeMoneyCheckoutPanel";
import { cn } from "@/src/lib/utils";
import { PRICING_TIERS, type UsageSummary } from "./platformTypes";

interface PricingAndInfraTabProps {
  usage: UsageSummary | null;
  switchingPlan: string | null;
  onSelectPlan: (tierId: "developer" | "growth" | "enterprise") => void;
  onCredited: () => void;
  onOpenPilot: (presetApp?: string) => void;
}

export function PricingAndInfraTab({
  usage,
  switchingPlan,
  onSelectPlan,
  onCredited,
  onOpenPilot,
}: PricingAndInfraTabProps) {
  return (
    <>
      <section
        id="pricing"
        className="border-b border-[#CDD3E0] dark:border-white/10"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
              Commercial Tiers &amp; Enforced Quotas
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              Predictable Token Metering &amp; Dedicated Enterprise SLAs
            </h2>
            <p className="mt-2 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              Every API key enforces strict monthly quota boundaries with zero
              hidden data retention.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PRICING_TIERS.map((tier, idx) => {
              const isCurrent = usage?.quota?.plan === tier.id;
              return (
                <div
                  key={tier.id}
                  className={cn(
                    "flex flex-col justify-between rounded-3xl border bg-white dark:bg-[#11131A] p-6 sm:p-7",
                    tier.id === "growth"
                      ? "border-[#2836D8] dark:border-[#5B76FF]/60"
                      : "border-[#CDD3E0] dark:border-white/10"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                        0{idx + 1}
                      </span>
                      {isCurrent && (
                        <span className="font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          Current Plan
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      {tier.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                      {tier.audience}
                    </p>

                    <div className="mt-5 flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                        {tier.priceLabel}
                      </span>
                      <span className="text-xs text-[#6B7280] dark:text-[#7B8498]">
                        {tier.cadence}
                      </span>
                    </div>

                    <dl className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-xs">
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#6B7280] dark:text-[#7B8498]">
                          Monthly Quota
                        </dt>
                        <dd className="text-right font-mono font-medium text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                          {tier.monthlyQuota}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#6B7280] dark:text-[#7B8498]">
                          Rate Limit
                        </dt>
                        <dd className="text-right font-mono text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                          {tier.rateLimit}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#6B7280] dark:text-[#7B8498]">
                          Data Policy
                        </dt>
                        <dd className="text-right font-medium text-emerald-700 dark:text-emerald-400">
                          {tier.retention}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#6B7280] dark:text-[#7B8498]">
                          Support
                        </dt>
                        <dd className="text-right text-[#0F1420] dark:text-[#F4F6FA]">
                          {tier.support}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 border-t border-[#E3E6EE] dark:border-white/10 pt-4">
                    <Button
                      variant={tier.id === "growth" ? "default" : "outline"}
                      className="w-full"
                      disabled={isCurrent || switchingPlan === tier.id}
                      onClick={() => onSelectPlan(tier.id)}
                    >
                      {isCurrent
                        ? "Active Workspace Plan"
                        : switchingPlan === tier.id
                        ? "Updating Plan..."
                        : tier.ctaLabel}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-10">
            <OrangeMoneyCheckoutPanel
              paidTokensBalance={usage?.quota?.paidTokensBalance ?? 0}
              onCredited={onCredited}
            />
          </div>
        </div>
      </section>

      <section className="border-b border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#0D0F16]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
              Private Infrastructure
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              Deployment Modes Built for Regulated &amp; Remote Environments
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {DEPLOYMENT_MODES.map((mode, idx) => (
              <div
                key={mode.id}
                className="flex flex-col justify-between rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                      0{idx + 1} ·{" "}
                      {mode.id === "onprem" ? "Air-Gapped" : "Managed"}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    {mode.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                    {mode.audience}
                  </p>

                  <dl className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-xs">
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#6B7280] dark:text-[#7B8498]">
                        Residency
                      </dt>
                      <dd className="text-right font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                        {mode.residency}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#6B7280] dark:text-[#7B8498]">
                        Latency
                      </dt>
                      <dd className="text-right font-mono text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                        {mode.latencyTarget}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#6B7280] dark:text-[#7B8498]">
                        Compute
                      </dt>
                      <dd className="text-right text-[#0F1420] dark:text-[#F4F6FA]">
                        {mode.hardware}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#6B7280] dark:text-[#7B8498]">
                        Retention
                      </dt>
                      <dd className="text-right text-emerald-700 dark:text-emerald-400 font-medium">
                        {mode.retentionPolicy}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#6B7280] dark:text-[#7B8498]">
                        Controls
                      </dt>
                      <dd className="text-right text-[#0F1420] dark:text-[#F4F6FA]">
                        {mode.compliance}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E3E6EE] dark:border-white/10">
                  <Button
                    variant={mode.id === "onprem" ? "default" : "outline"}
                    className="w-full"
                    onClick={() => onOpenPilot(mode.name)}
                  >
                    Request {mode.name}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
