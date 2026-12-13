import * as React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Globe,
  KeyRound,
  LogIn,
  MessageCircle,
  Save,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import {
  SUPPORTED_COUNTRY_OPTIONS,
  useLanguage,
} from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";

const CHAT_LANGUAGE_OPTIONS = [
  "Auto",
  "English",
  "French",
  "Standard Fula",
  "Susu",
  "Maninka",
] as const;

const SCRIPT_OPTIONS = ["Latin", "Adlam", "N'Ko"] as const;

interface UsageQuotaView {
  plan?: string;
  monthlyQuotaTokens?: number;
  monthlyTokensUsed?: number;
  remainingTokens?: number;
  paidTokensBalance?: number;
  bonusTokensEarned?: number;
}

export function SettingsPage() {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const {
    uiLang,
    setUiLang,
    t,
    defaultCountry,
    defaultChatLanguage,
    defaultScript,
    voiceRepliesEnabled,
    isDialectExpert,
    preferences,
    proApplication,
    loadingPrefs,
    savePreferences,
  } = useLanguage();

  const [displayName, setDisplayName] = React.useState("");
  const [countryDraft, setCountryDraft] = React.useState(defaultCountry);
  const [chatLangDraft, setChatLangDraft] = React.useState(defaultChatLanguage);
  const [scriptDraft, setScriptDraft] = React.useState<
    "Latin" | "Adlam" | "N'Ko"
  >(defaultScript);
  const [voiceDraft, setVoiceDraft] = React.useState(voiceRepliesEnabled);
  const [saving, setSaving] = React.useState(false);

  const [quota, setQuota] = React.useState<UsageQuotaView | null>(null);
  const [whatsappLinked, setWhatsappLinked] = React.useState<string | null>(
    null
  );
  const [activeKeysCount, setActiveKeysCount] = React.useState<number>(0);

  React.useEffect(() => {
    setDisplayName(
      preferences?.displayName ||
        user?.displayName ||
        user?.email?.split("@")[0] ||
        ""
    );
    setCountryDraft(defaultCountry);
    setChatLangDraft(defaultChatLanguage);
    setScriptDraft(defaultScript);
    setVoiceDraft(voiceRepliesEnabled);
  }, [
    preferences,
    user,
    defaultCountry,
    defaultChatLanguage,
    defaultScript,
    voiceRepliesEnabled,
  ]);

  React.useEffect(() => {
    if (!user) {
      setQuota(null);
      setWhatsappLinked(null);
      setActiveKeysCount(0);
      return;
    }
    let active = true;
    (async () => {
      try {
        const token = await getFreshToken();
        if (!token || !active) return;
        const headers = { Authorization: `Bearer ${token}` };
        const [usageRes, keysRes, waRes] = await Promise.all([
          fetch("/api/usage", { headers }),
          fetch("/api/keys", { headers }),
          fetch("/api/whatsapp/link", { headers }),
        ]);
        if (usageRes.ok && active) {
          const uData = await usageRes.json();
          setQuota(uData.quota ?? null);
        }
        if (keysRes.ok && active) {
          const kData = await keysRes.json();
          const list = Array.isArray(kData.keys) ? kData.keys : [];
          setActiveKeysCount(
            list.filter((k: { status?: string }) => k.status === "active")
              .length
          );
        }
        if (waRes.ok && active) {
          const wData = await waRes.json();
          if (wData?.link?.verified && wData?.link?.phoneNumber) {
            setWhatsappLinked(String(wData.link.phoneNumber));
          } else {
            setWhatsappLinked(null);
          }
        }
      } catch {
        // ignore transient network errors
      }
    })();
    return () => {
      active = false;
    };
  }, [user, getFreshToken]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ok = await savePreferences({
        displayName: displayName.trim() || undefined,
        uiLanguage: uiLang,
        defaultCountry: countryDraft,
        defaultChatLanguage: chatLangDraft,
        defaultScript: scriptDraft,
        voiceRepliesEnabled: voiceDraft,
      });
      if (ok) {
        toast.success(t("Settings saved.", "Paramètres enregistrés."));
      } else {
        toast.error(
          t(
            "Unable to sync settings to your account.",
            "Impossible de synchroniser les paramètres."
          )
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                {t("Workspace Preferences", "Préférences de l'espace")}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                {t("Settings", "Paramètres")}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-[#4E5668] dark:text-[#9CA5B8]">
                {t(
                  "Choose French or English for the Wuuri interface, set your default country for Local Truth references, and manage Standard Fula script defaults.",
                  "Choisissez le français ou l'anglais pour l'interface Wuuri, définissez votre pays par défaut pour les références locales et réglez le Fula standard."
                )}
              </p>
            </div>

            <Link
              to="/wuuri"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] px-4 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <span>{t("Open Wuuri", "Ouvrir Wuuri")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <form onSubmit={handleSave} className="space-y-6">
          {/* Card 1: Interface Language (FR / EN) & Profile */}
          <div className="rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-3.5">
              <Globe className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
              <h2 className="font-display text-base font-semibold">
                {t("Interface Language & Profile", "Langue de l'interface et profil")}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                  {t("App Display Language", "Langue d'affichage")}
                </p>
                <div className="mt-2 inline-flex rounded-xl bg-[#ECEEF4] dark:bg-white/8 p-1">
                  {(
                    [
                      { id: "en", label: "English" },
                      { id: "fr", label: "Français" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setUiLang(opt.id)}
                      className={cn(
                        "rounded-lg px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        uiLang === opt.id
                          ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                          : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-white"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                  {t(
                    "Applies across menus, landing sections, drawers, and controls immediately.",
                    "S'applique immédiatement aux menus, à l'accueil, aux tiroirs et aux boutons."
                  )}
                </p>
              </div>

              <div>
                <label
                  htmlFor="settings-display-name"
                  className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                >
                  {t("Display Name", "Nom affiché")}
                </label>
                {user ? (
                  <input
                    id="settings-display-name"
                    type="text"
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={user.email || "Wuuri User"}
                    className="mt-2 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FAFAFB] dark:bg-[#090A0E] px-3.5 py-2 text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                  />
                ) : (
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] px-3.5 py-2.5 text-xs">
                    <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                      {t(
                        "Sign in to sync settings across devices.",
                        "Connectez-vous pour synchroniser vos réglages."
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      disabled={signingIn}
                      className="inline-flex items-center gap-1 font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline cursor-pointer shrink-0"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>{t("Sign in", "Connexion")}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Standard Fula, Country Grounding & Voice Defaults */}
          <div className="rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-3.5">
              <Sliders className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
              <h2 className="font-display text-base font-semibold">
                {t(
                  "Standard Fula, Region & Voice Defaults",
                  "Fula standard, pays et voix par défaut"
                )}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="settings-country"
                  className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                >
                  {t("Default Country Scope", "Pays par défaut")}
                </label>
                <select
                  id="settings-country"
                  value={countryDraft}
                  onChange={(e) => setCountryDraft(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FAFAFB] dark:bg-[#090A0E] px-3 py-2 text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                >
                  {SUPPORTED_COUNTRY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c === "All"
                        ? t("All Countries (Regional)", "Tous les pays (Régional)")
                        : c}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                  {t(
                    "Filters Local Truth customs, tax, legal, and price references automatically.",
                    "Filtre automatiquement les règles locales, taxes et prix."
                  )}
                </p>
              </div>

              <div>
                <label
                  htmlFor="settings-chat-lang"
                  className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                >
                  {t("Default Thread Language", "Langue de discussion")}
                </label>
                <select
                  id="settings-chat-lang"
                  value={chatLangDraft}
                  onChange={(e) => setChatLangDraft(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FAFAFB] dark:bg-[#090A0E] px-3 py-2 text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                >
                  {CHAT_LANGUAGE_OPTIONS.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang === "Standard Fula"
                        ? "Standard Fula (Pular / Pulaar / Fulfulde)"
                        : lang}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="settings-script"
                  className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                >
                  {t("Preferred Writing Script", "Système d'écriture")}
                </label>
                <select
                  id="settings-script"
                  value={scriptDraft}
                  onChange={(e) =>
                    setScriptDraft(e.target.value as "Latin" | "Adlam" | "N'Ko")
                  }
                  className="mt-2 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FAFAFB] dark:bg-[#090A0E] px-3 py-2 text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                >
                  {SCRIPT_OPTIONS.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc === "Adlam"
                        ? "Adlam · 𞤀𞤣𞤤𞤢𞤥"
                        : sc === "N'Ko"
                        ? "N'Ko · ߒߞߏ"
                        : "Latin (ɓ ɗ ƴ ŋ)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={voiceDraft}
                  onChange={(e) => setVoiceDraft(e.target.checked)}
                  className="h-4 w-4 rounded border-[#CDD3E0] text-[#2836D8] focus:ring-[#2836D8]"
                />
                <span className="text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                  {t(
                    "Enable spoken audio replies by default in Wuuri",
                    "Activer la lecture audio des réponses par défaut"
                  )}
                </span>
              </label>

              <Button
                type="submit"
                variant="accent"
                disabled={saving || loadingPrefs}
                className="h-10 px-5"
              >
                {saving ? (
                  <span>{t("Saving...", "Enregistrement...")}</span>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    <span>{t("Save Preferences", "Enregistrer")}</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>

        {/* Card 3: Plan, WhatsApp & Developer Overview */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3E6EE] dark:border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
                <h2 className="font-display text-base font-semibold">
                  {t("Plan & Monthly Quota", "Forfait et quota mensuel")}
                </h2>
              </div>
              <Link
                to="/upgrade"
                className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
              >
                {t("Manage plan", "Gérer")}
              </Link>
            </div>

            {user && quota ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                    {t("Current Plan", "Forfait actif")}
                  </span>
                  <span className="font-mono font-semibold uppercase text-[#0F1420] dark:text-[#F4F6FA]">
                    {quota.plan || "free"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                    {t("Remaining Monthly Tokens", "Jetons restants ce mois")}
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {Number(quota.remainingTokens ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                    {t("Paid + Bonus Credits", "Crédits payés + bonus")}
                  </span>
                  <span className="font-mono tabular-nums text-[#0F1420] dark:text-[#F4F6FA]">
                    {(
                      Number(quota.paidTokensBalance ?? 0) +
                      Number(quota.bonusTokensEarned ?? 0)
                    ).toLocaleString()}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#6B7280] dark:text-[#7B8498]">
                {t(
                  "Sign in to inspect monthly allowance, bonus dialect tokens, and sponsor-free status.",
                  "Connectez-vous pour consulter votre quota mensuel et vos jetons bonus."
                )}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-3 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                {whatsappLinked
                  ? `${t("WhatsApp linked", "WhatsApp lié")}: ${whatsappLinked}`
                  : t("WhatsApp link optional", "Lien WhatsApp optionnel")}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <KeyRound className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
                {activeKeysCount} {t("active API keys", "clés API actives")}
              </span>
            </div>
          </div>

          {/* Card 4: Vetted Pro & Dialect Expert Status */}
          <div className="rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E3E6EE] dark:border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
                <h2 className="font-display text-base font-semibold">
                  {t("Contributors & Vetted Pros", "Contributeurs et experts")}
                </h2>
              </div>
              <Link
                to="/wuuri?drawer=pros"
                className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
              >
                {t("Open Directory", "Ouvrir l'annuaire")}
              </Link>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                  {t("Standard Fula Expert Sign-Off", "Badge Expert Fula Standard")}
                </span>
                {isDialectExpert ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                    <Award className="h-3.5 w-3.5" />
                    <span>{t("Active", "Actif")}</span>
                  </span>
                ) : (
                  <span className="text-[#6B7280] dark:text-[#7B8498]">
                    {t("Community Member", "Membre communauté")}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                  {t("Vetted Professional Profile", "Profil Professionnel Vérifié")}
                </span>
                {proApplication ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 font-mono font-semibold uppercase",
                      proApplication.verificationStatus === "verified"
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    )}
                  >
                    {proApplication.verificationStatus === "verified" && (
                      <Check className="h-3 w-3" />
                    )}
                    <span>{proApplication.verificationStatus}</span>
                  </span>
                ) : (
                  <span className="text-[#6B7280] dark:text-[#7B8498]">
                    {t("Not submitted", "Non soumis")}
                  </span>
                )}
              </div>

              {proApplication && (
                <p className="text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                  {proApplication.fullName} · {proApplication.specialty} ·{" "}
                  {proApplication.country}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-[#E3E6EE] dark:border-white/10 pt-3 text-xs">
              <Link
                to="/wuuri?drawer=pros"
                className="font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
              >
                {proApplication
                  ? t("View or update Pro profile", "Mettre à jour le profil Pro")
                  : t("Apply as Vetted Pro", "Postuler comme expert vérifié")}
              </Link>
              <span aria-hidden="true" className="text-[#CDD3E0]">
                ·
              </span>
              <Link
                to="/wuuri?drawer=truth"
                className="font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-white"
              >
                {t("Browse Local Truth Packs", "Références locales")}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
