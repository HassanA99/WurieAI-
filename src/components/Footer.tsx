import * as React from "react";
import { Link } from "react-router-dom";
import { WurieLogo } from "@/src/components/WurieLogo";
import { PWAInstallButton } from "@/src/components/PWAInstallButton";
import { useLanguage } from "@/src/contexts/LanguageContext";

export function Footer() {
  const { uiLang, setUiLang, t } = useLanguage();

  return (
    <footer className="border-t border-[#E3E6EE] dark:border-white/10 bg-[#F3F4F8] dark:bg-[#0D0F16]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <WurieLogo />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              {t(
                "Wuuri is an everyday AI assistant for writing, documents, code, local references, and voice notes built by WurieGroup SAS. Free to use with subtle sponsors, or upgrade to a sponsor-free pass.",
                "Wuuri est un assistant IA quotidien pour l'écriture, les documents, le code, les références locales et les notes vocales conçu par WurieGroup SAS. Gratuit avec sponsors discrets ou sans publicité."
              )}
            </p>
            <p className="mt-3 text-xs text-[#6B7280] dark:text-[#7B8498]">
              wurieai.com · lab@wurieai.com
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <PWAInstallButton variant="compact" />
              <div className="inline-flex items-center rounded-lg border border-[#CDD3E0] dark:border-white/12 bg-white dark:bg-[#11131A] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setUiLang("en")}
                  className={
                    uiLang === "en"
                      ? "rounded-md bg-[#2836D8] px-2.5 py-1 font-semibold text-white cursor-pointer"
                      : "px-2.5 py-1 text-[#4E5668] dark:text-[#9CA5B8] cursor-pointer"
                  }
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setUiLang("fr")}
                  className={
                    uiLang === "fr"
                      ? "rounded-md bg-[#2836D8] px-2.5 py-1 font-semibold text-white cursor-pointer"
                      : "px-2.5 py-1 text-[#4E5668] dark:text-[#9CA5B8] cursor-pointer"
                  }
                >
                  FR
                </button>
              </div>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wide text-[#0F1420] dark:text-[#F4F6FA]">
              Wuuri
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              <li>
                <Link
                  to="/"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  {t("Home", "Accueil")}
                </Link>
              </li>
              <li>
                <Link
                  to="/wuuri"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  {t("Open Wuuri", "Ouvrir Wuuri")}
                </Link>
              </li>
              <li>
                <Link
                  to="/settings"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  {t("Settings & Preferences", "Paramètres et préférences")}
                </Link>
              </li>
              <li>
                <Link
                  to="/upgrade"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  {t("Sponsor-Free Upgrade", "Pass sans sponsor")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wide text-[#0F1420] dark:text-[#F4F6FA]">
              {t("Company", "Entreprise")}
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  {t("About WurieAI", "À propos de WurieAI")}
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  {t("Founder Desk", "Espace fondateur")}
                </Link>
              </li>
              <li>
                <a
                  href="mailto:lab@wurieai.com"
                  className="hover:text-[#2836D8] dark:hover:text-[#5B76FF] transition-colors"
                >
                  {t("Contact Hassana & Team", "Contacter Hassana et l'équipe")}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#CDD3E0] dark:border-white/10 pt-6 text-xs text-[#6B7280] dark:text-[#7B8498] sm:flex-row sm:items-center">
          <p>
            © 2026 WurieAI · {t("Built by", "Développé par")}{" "}
            <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              WurieGroup SAS
            </span>
            .
          </p>
          <p>English · Français · Standard Fula (Adlam / Latin) · Maninka N&apos;Ko · Susu</p>
        </div>
      </div>
    </footer>
  );
}
