import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";
import { FAQ_ITEMS } from "./homeData";

export function FaqSection() {
  const { uiLang, t } = useLanguage();
  const [openFaqIdx, setOpenFaqIdx] = React.useState<number>(0);

  return (
    <section className="bg-white dark:bg-[#0D0F16] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                {t("Quick Answers", "Questions fréquentes")}
              </p>
              <h2 className="mt-2 text-balance font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
                {t(
                  "Common questions before you open a thread.",
                  "Réponses rapides avant d'ouvrir une session."
                )}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                {t(
                  "Start using Wuuri free in your browser right now, or configure French/English, default country, and Standard Fula in Settings.",
                  "Utilisez Wuuri gratuitement dès maintenant, ou réglez la langue FR/EN, le pays par défaut et le Fula standard dans les Paramètres."
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/wuuri"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] px-6 text-sm font-semibold text-white shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t("Open Wuuri free", "Ouvrir Wuuri gratuit")}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/settings"
                className="text-sm font-medium text-[#4E5668] hover:text-[#0F1420] dark:text-[#9CA5B8] dark:hover:text-[#F4F6FA] transition-colors"
              >
                {t("Open Settings", "Ouvrir Paramètres")}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <dl className="divide-y divide-[#E3E6EE] dark:divide-white/10 border-y border-[#E3E6EE] dark:border-white/10">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.question} className="py-5">
                    <dt>
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <span className="font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA] sm:text-lg">
                          {uiLang === "fr" ? item.questionFr : item.question}
                        </span>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 text-[#6B7280] transition-transform duration-200",
                            isOpen &&
                              "rotate-180 text-[#2836D8] dark:text-[#5B76FF]"
                          )}
                        />
                      </button>
                    </dt>
                    {isOpen && (
                      <dd className="mt-2.5 pr-8 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-[15px]">
                        {uiLang === "fr" ? item.answerFr : item.answer}
                      </dd>
                    )}
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
