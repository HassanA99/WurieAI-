import * as React from "react";
import { Briefcase, Loader2, LogIn, Send, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import type { VettedProfessionalItem } from "@/src/features/wuuri/WuuriTruthProsPanels";
import {
  PRO_SPECIALTY_OPTIONS,
  WORKSPACE_COUNTRIES,
} from "@/src/features/wuuri/wuuriTypes";

interface EscalateProModalProps {
  open: boolean;
  onClose: () => void;
  sessionId: string;
  countryHint: string;
  languageHint: string;
  threadText: string;
  extractedContextJson?: Record<string, unknown> | null;
  preselectedPro?: VettedProfessionalItem | null;
  onSuccess?: () => void;
}

export function EscalateProModal({
  open,
  onClose,
  sessionId,
  countryHint,
  languageHint,
  threadText,
  extractedContextJson,
  preselectedPro,
  onSuccess,
}: EscalateProModalProps) {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const { t } = useLanguage();

  const [country, setCountry] = React.useState(
    preselectedPro?.country || (countryHint !== "All" ? countryHint : "Guinea")
  );
  const [specialty, setSpecialty] = React.useState<string>(
    preselectedPro?.specialty || PRO_SPECIALTY_OPTIONS[0]
  );
  const [language, setLanguage] = React.useState(
    languageHint && languageHint !== "Auto" ? languageHint : "Standard Fula"
  );
  const [summary, setSummary] = React.useState("");
  const [contactChannel, setContactChannel] = React.useState<"email" | "whatsapp">(
    "email"
  );
  const [contactInfo, setContactInfo] = React.useState(user?.email || "");
  const [professionalId, setProfessionalId] = React.useState<string>(
    preselectedPro?.id || ""
  );
  const [availablePros, setAvailablePros] = React.useState<
    VettedProfessionalItem[]
  >([]);
  const [drafting, setDrafting] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setContactInfo(user?.email || "");
    if (preselectedPro) {
      setCountry(preselectedPro.country);
      setSpecialty(preselectedPro.specialty);
      setProfessionalId(preselectedPro.id);
    } else {
      setCountry(countryHint !== "All" ? countryHint : "Guinea");
      setProfessionalId("");
    }
  }, [open, preselectedPro, countryHint, user?.email]);

  // Auto-draft structured brief via Gemini when opened from a chat message
  React.useEffect(() => {
    if (!open) return;
    const cleanText = threadText.trim();
    if (!cleanText) {
      setSummary("");
      return;
    }
    let active = true;
    setDrafting(true);
    (async () => {
      try {
        const res = await fetch("/api/escalations/draft-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            threadText: cleanText,
            countryHint: preselectedPro?.country || countryHint,
            languageHint,
          }),
        });
        const data = await res.json();
        if (active && res.ok && data?.brief) {
          if (!preselectedPro) {
            if (data.brief.country) setCountry(data.brief.country);
            if (data.brief.specialty) setSpecialty(data.brief.specialty);
          }
          if (data.brief.language) setLanguage(data.brief.language);
          if (data.brief.summary) setSummary(data.brief.summary);
        }
      } catch {
        if (active) setSummary(cleanText.slice(0, 480));
      } finally {
        if (active) setDrafting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open, threadText, countryHint, languageHint, preselectedPro]);

  React.useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      try {
        const qs = new URLSearchParams({
          country,
          specialty: "All",
        });
        const res = await fetch(`/api/professionals?${qs.toString()}`);
        const data = await res.json();
        if (active && res.ok && Array.isArray(data.professionals)) {
          setAvailablePros(data.professionals);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [open, country]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (summary.trim().length < 10) {
      toast.error(
        t(
          "Please add a brief summary of at least 10 characters.",
          "Veuillez fournir un résumé d'au moins 10 caractères."
        )
      );
      return;
    }
    setSubmitting(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Sign in expired.");
      const res = await fetch("/api/escalations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          professionalId: professionalId || null,
          sessionId,
          country,
          specialty,
          language,
          threadSummary: summary.trim(),
          extractedContextJson: extractedContextJson ?? null,
          contactChannel,
          contactInfo: contactInfo.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Escalation failed.");
      toast.success(
        t(
          "Handoff submitted! Track progress under Workspace > Vetted Pros.",
          "Demande transmise ! Suivez-la dans Espace > Experts vérifiés."
        )
      );
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Escalation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Escalate to Vetted Professional", "Transférer à un expert")}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[#CDD3E0] dark:border-white/12 bg-white dark:bg-[#11131A] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2836D8] dark:text-[#5B76FF]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t("Verified Human Handoff", "Relais humain vérifié")}</span>
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              {t("Escalate Case to a Vetted Pro", "Transférer à un professionnel vérifié")}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F8] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {t("Country", "Pays")}
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs"
              >
                {WORKSPACE_COUNTRIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {t("Specialty", "Spécialité")}
              </label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs"
              >
                {PRO_SPECIALTY_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {t("Preferred Language", "Langue")}
              </label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
              {t("Select Verified Specialist", "Choisir un expert vérifié")}
            </label>
            <select
              value={professionalId}
              onChange={(e) => setProfessionalId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            >
              <option value="">
                {t(
                  `Auto-match best ${specialty} specialist in ${country}`,
                  `Attribution automatique (${specialty} · ${country})`
                )}
              </option>
              {availablePros.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} — {p.specialty} ({p.city || p.country})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {t("Structured Case Brief", "Synthèse du dossier")}
              </label>
              {drafting && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#2836D8] dark:text-[#5B76FF]">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>{t("Preparing brief...", "Rédaction...")}</span>
                </span>
              )}
            </div>
            <textarea
              rows={4}
              required
              minLength={10}
              maxLength={2000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={t(
                "Describe the question, documents attached, and deadline...",
                "Décrivez la demande, les documents et vos délais..."
              )}
              className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3 text-xs leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {t("Reply Channel", "Canal de réponse")}
              </label>
              <select
                value={contactChannel}
                onChange={(e) =>
                  setContactChannel(
                    e.target.value === "whatsapp" ? "whatsapp" : "email"
                  )
                }
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs"
              >
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {contactChannel === "whatsapp"
                  ? "WhatsApp Number"
                  : t("Your Email", "Votre e-mail")}
              </label>
              <input
                type={contactChannel === "whatsapp" ? "tel" : "email"}
                required
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder={
                  contactChannel === "whatsapp"
                    ? "+224 620 00 00 00"
                    : "you@domain.com"
                }
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
              />
            </div>
          </div>

          {!user ? (
            <Button
              type="button"
              variant="accent"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="w-full"
            >
              <LogIn className="h-4 w-4" />
              <span>
                {signingIn
                  ? t("Signing in...", "Connexion...")
                  : t("Sign in with Google to Submit", "Connexion Google requise")}
              </span>
            </Button>
          ) : (
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose}>
                {t("Cancel", "Annuler")}
              </Button>
              <Button type="submit" variant="accent" disabled={submitting}>
                <Send className="h-3.5 w-3.5" />
                <span>
                  {submitting
                    ? t("Sending brief...", "Envoi...")
                    : t("Submit Handoff", "Envoyer le dossier")}
                </span>
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
