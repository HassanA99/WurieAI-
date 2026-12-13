import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { OrangeMoneyCheckoutPanel } from "@/src/components/OrangeMoneyCheckoutPanel";
import { useAuth } from "@/src/contexts/AuthContext";

interface UpgradePageProps {
  onOpenPilot?: (presetApp?: string) => void;
}

export function UpgradePage({ onOpenPilot }: UpgradePageProps = {}) {
  const { user, getFreshToken } = useAuth();
  const [paidTokensBalance, setPaidTokensBalance] = React.useState(0);
  const [currentPlan, setCurrentPlan] = React.useState<string>("free");

  const loadEntitlement = React.useCallback(async () => {
    if (!user) {
      setPaidTokensBalance(0);
      setCurrentPlan("free");
      return;
    }
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/usage", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.quota) {
        setPaidTokensBalance(Number(data.quota.paidTokensBalance ?? 0));
        setCurrentPlan(String(data.quota.plan || "free"));
      }
    } catch {
      // ignore transient errors
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    void loadEntitlement();
  }, [loadEntitlement]);

  const isSponsorFree = currentPlan !== "free" || paidTokensBalance > 0;

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      {/* Header */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              Access &amp; Upgrades
            </p>
            <h1 className="mt-3 text-balance font-display text-3xl font-semibold tracking-[-0.03em] text-[#0F1420] dark:text-[#F4F6FA] sm:text-5xl">
              Free everyday access, or sponsor-free upgrades whenever you want.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              Wuuri runs for free in your browser with no credit card or API key. Quiet, labeled text sponsors cover compute on the free tier. If you want a sponsor-free workspace and extra token balance, top up in seconds with Guinea Mobile Money.
            </p>
          </div>

          {user && (
            <div className="mt-8 inline-flex flex-wrap items-center gap-4 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-5 py-3.5 text-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
                <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  Account status:{" "}
                  <span className="font-semibold">
                    {isSponsorFree ? "Sponsor-free active" : "Free with text sponsors"}
                  </span>
                </span>
              </div>
              {paidTokensBalance > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#CDD3E0] dark:text-white/15">
                    ·
                  </span>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    +{paidTokensBalance.toLocaleString()} extra tokens
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Plain Side-by-Side Comparison */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#0D0F16]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Tier 1: Free */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-6 sm:p-8">
              <div>
                <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                  Everyday Tier
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Wuuri Free
                </h2>
                <p className="mt-2 font-mono text-3xl font-bold text-[#0F1420] dark:text-[#F4F6FA]">
                  $0
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Open and run tasks right away. Supported by one labeled text sponsor outside the reply stream.
                </p>

                <ul className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
                  {[
                    "No credit card or API key required",
                    "5-step agent tasks, coding help, and web search",
                    "PDF, image & receipt extraction to JSON",
                    "Voice dictation, read-back, and Adlam / N'Ko scripts",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-2">
                <Link to="/wuuri">
                  <Button variant="outline" className="w-full h-11 rounded-xl text-sm">
                    <span>Open Wuuri free</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Tier 2: Sponsor-Free Token Packs */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#2836D8] dark:border-[#5B76FF] bg-white dark:bg-[#11131A] p-6 sm:p-8">
              <div>
                <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  Individual &amp; Power Users
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Sponsor-Free Packs
                </h2>
                <p className="mt-2 font-mono text-3xl font-bold text-[#0F1420] dark:text-[#F4F6FA]">
                  GNF Top-Up
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Pay per pack in Guinean Francs via Orange Money (*144# / *146#), CinetPay, or PayCard with no recurring subscription.
                </p>

                <ul className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
                  {[
                    "Removes all text sponsor cards across Wuuri",
                    "Adds 1M to 10M extra non-expiring tokens",
                    "Faster priority throughput on large PDFs and code",
                    "Instant gateway confirmation or SMS USSD check",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-2">
                <a href="#orange-money">
                  <Button variant="accent" className="w-full h-11 rounded-xl text-sm">
                    <span>Choose a Mobile Money pack</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </a>
              </div>
            </div>

            {/* Tier 3: Teams & Developer API */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-6 sm:p-8">
              <div>
                <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                  Teams &amp; Engineering
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Team API &amp; Hosting
                </h2>
                <p className="mt-2 font-mono text-3xl font-bold text-[#0F1420] dark:text-[#F4F6FA]">
                  Custom / API
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Plug WurieAI models into your own software with OpenAI-compatible REST keys, shared knowledge bases, and private servers.
                </p>

                <ul className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
                  {[
                    "OpenAI-compatible REST endpoints & API keys",
                    "Zero-data-retention headers and private VPC builds",
                    "Team WhatsApp channels and scheduled reports",
                    "Compact offline laptop and mobile weights",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 flex flex-col gap-2 pt-2">
                <a
                  href="mailto:lab@wurieai.com?subject=Team%20API%20and%20Hosting%20Inquiry"
                  className="w-full"
                >
                  <Button variant="outline" className="w-full h-11 rounded-xl text-sm">
                    <span>Contact Lab for Team Deployments</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </a>
                <Link
                  to="/about"
                  className="text-center text-xs font-medium text-[#4E5668] hover:text-[#0F1420] dark:text-[#9CA5B8] dark:hover:text-[#F4F6FA] py-1"
                >
                  Learn about WurieGroup SAS and founder
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Orange Money & Local Payment Checkout */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <OrangeMoneyCheckoutPanel
            paidTokensBalance={paidTokensBalance}
            onCredited={() => {
              void loadEntitlement();
            }}
          />
        </div>
      </section>
    </div>
  );
}
