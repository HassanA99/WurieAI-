import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { WurieLogo } from "@/src/components/WurieLogo";
import { useLanguage } from "@/src/contexts/LanguageContext";

export function FounderAndSuiteSection() {
  const { t } = useLanguage();
  const [founderPhotoFailed, setFounderPhotoFailed] = React.useState(false);
  const [crestPhotoFailed, setCrestPhotoFailed] = React.useState(false);

  return (
    <section className="border-b border-[#E3E6EE] dark:border-white/10 py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-4">
            <div className="max-w-[300px] overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/15 bg-[#0F1420]">
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#141720]">
                {!founderPhotoFailed ? (
                  <img
                    src="/assets/aistudio/FB_IMG_1794265359780_654c77fb.jpg"
                    alt="Hassana Diallo, Founder of WurieAI"
                    referrerPolicy="no-referrer"
                    onError={() => setFounderPhotoFailed(true)}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-[#F4F6FA]">
                    Hassana Diallo
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#0F1420] px-4 py-3.5 text-[#F4F6FA]">
                <div>
                  <p className="font-display text-sm font-semibold tracking-tight">
                    Hassana Diallo
                  </p>
                  <p className="text-xs text-[#9CA5B8]">
                    {t("Founder · WurieGroup SAS", "Fondateur · WurieGroup SAS")}
                  </p>
                </div>
                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-white/20">
                  {!crestPhotoFailed ? (
                    <img
                      src="/assets/aistudio/FB_IMG_1795201146067__1__ea8bfb31.jpg"
                      alt="WurieGroup Crest"
                      referrerPolicy="no-referrer"
                      onError={() => setCrestPhotoFailed(true)}
                      className="h-full w-full object-cover object-center origin-[50%_59%] scale-[1.34]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[#0F1420]">
                      W
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-8">
            <div className="flex items-center gap-2.5">
              <WurieLogo size="sm" showWordmark={false} />
              <span className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
                {t("A note from the team", "Mot de l'équipe")}
              </span>
            </div>

            <h2 className="text-balance font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              {t(
                "Why we made Wuuri open and free for everyday work.",
                "Pourquoi nous avons rendu Wuuri ouvert et gratuit au quotidien."
              )}
            </h2>

            <p className="max-w-2xl text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              {t(
                "Good software shouldn't start with a paywall, ask you to manage API keys, or break when you switch between French, English, and Standard Fula. Under WurieGroup SAS, we built Wuuri so anyone can finish real writing, coding, file extraction, and local guidance tasks right in the browser, with verified professionals one click away.",
                "Un bon logiciel ne devrait pas imposer un paywall, demander des clés API ou échouer dès qu'on passe du français au Fula standard. Avec WurieGroup SAS, Wuuri permet à chacun de rédiger, coder, analyser des documents et consulter des références locales fiables directement dans le navigateur, avec des experts vérifiés à portée de clic."
              )}
            </p>

            <div className="grid grid-cols-1 gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-xs sm:grid-cols-2">
              <div>
                <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  {t("Direct to Hassana Diallo", "Contact direct Hassana Diallo")}
                </p>
                <a
                  href="mailto:hassana.diallo.wuuri@gmail.com"
                  className="mt-1 block text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#2836D8] dark:hover:text-[#5B76FF]"
                >
                  hassana.diallo.wuuri@gmail.com
                </a>
              </div>
              <div>
                <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  {t("Team & General Inquiries", "Équipe & Partenariats")}
                </p>
                <a
                  href="mailto:lab@wurieai.com"
                  className="mt-1 block text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#2836D8] dark:hover:text-[#5B76FF]"
                >
                  lab@wurieai.com
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-[#2836D8] dark:text-[#5B76FF] hover:underline"
              >
                <span>{t("Read more about WurieAI", "En savoir plus sur WurieAI")}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <span
                aria-hidden="true"
                className="text-[#CDD3E0] dark:text-white/20"
              >
                ·
              </span>
              <Link
                to="/upgrade"
                className="inline-flex items-center gap-1.5 text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
              >
                <span>{t("View sponsor-free upgrades", "Voir les forfaits sans pub")}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
