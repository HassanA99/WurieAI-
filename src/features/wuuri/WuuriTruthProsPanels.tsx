import * as React from "react";
import {
  ArrowUpRight,
  Award,
  Check,
  Flag,
  MessageSquarePlus,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";
import {
  PRO_SPECIALTY_OPTIONS,
  TRUTH_CATEGORY_OPTIONS,
  WORKSPACE_COUNTRIES,
} from "./wuuriTypes";

export interface LocalTruthEntryItem {
  id: string;
  country: string;
  category: string;
  title: string;
  summary: string;
  metrics: Array<{ label: string; value: string }>;
  sourceName: string;
  sourceUrl: string;
  effectiveDate: string;
  verificationTier: string;
}

interface TruthProposalItem {
  id: string;
  country: string;
  category: string;
  title: string;
  proposedSummary: string;
  sourceName: string;
  upvotesCount: number;
  flagsCount: number;
  status: string;
}

export interface VettedProfessionalItem {
  id: string;
  fullName: string;
  headline: string;
  specialty: string;
  country: string;
  city: string;
  languages: string[];
  licenseRef: string;
  consultationModel: string;
  bio: string;
  verificationStatus: string;
  completedReferrals: number;
}

interface EscalationRecordItem {
  id: string;
  country: string;
  specialty: string;
  language: string;
  threadSummary: string;
  professionalName: string | null;
  status: string;
  proNotes: string;
  createdAt: string;
}

export function LocalTruthPanel({
  countryScope,
  onChangeCountryScope,
  onUseInChat,
}: {
  countryScope: string;
  onChangeCountryScope: (country: string) => void;
  onUseInChat: (promptText: string) => void;
}) {
  const { user, signInWithGoogle, getFreshToken } = useAuth();
  const { t } = useLanguage();
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [entries, setEntries] = React.useState<LocalTruthEntryItem[]>([]);
  const [loading, setLoading] = React.useState(false);

  const [viewMode, setViewMode] = React.useState<"browse" | "propose" | "review">(
    "browse"
  );
  const [proposalQueue, setProposalQueue] = React.useState<TruthProposalItem[]>(
    []
  );
  const [reviewLoading, setReviewLoading] = React.useState(false);

  // Proposal form
  const [propCountry, setPropCountry] = React.useState<string>(
    countryScope !== "All" ? countryScope : "Guinea"
  );
  const [propCategory, setPropCategory] = React.useState<string>("market_price");
  const [propTitle, setPropTitle] = React.useState("");
  const [propSummary, setPropSummary] = React.useState("");
  const [propMetricLabel, setPropMetricLabel] = React.useState("");
  const [propMetricValue, setPropMetricValue] = React.useState("");
  const [propSourceName, setPropSourceName] = React.useState("");
  const [propSourceUrl, setPropSourceUrl] = React.useState("");
  const [submittingProp, setSubmittingProp] = React.useState(false);

  const loadEntries = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        country: countryScope,
        category: categoryFilter,
        search: search.trim(),
      });
      const res = await fetch(`/api/local-truth?${qs.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
    } catch {
      // ignore transient offline error
    } finally {
      setLoading(false);
    }
  }, [countryScope, categoryFilter, search]);

  React.useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const loadProposalsQueue = React.useCallback(async () => {
    if (!user) {
      setProposalQueue([]);
      return;
    }
    setReviewLoading(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/local-truth/proposals/queue", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.queue)) {
        setProposalQueue(data.queue);
      }
    } catch {
      // ignore
    } finally {
      setReviewLoading(false);
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    if (viewMode === "review") {
      void loadProposalsQueue();
    }
  }, [viewMode, loadProposalsQueue]);

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSubmittingProp(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Sign in expired.");
      const metrics =
        propMetricLabel.trim() && propMetricValue.trim()
          ? [{ label: propMetricLabel.trim(), value: propMetricValue.trim() }]
          : [];
      const res = await fetch("/api/local-truth/proposals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          country: propCountry,
          category: propCategory,
          title: propTitle.trim(),
          proposedSummary: propSummary.trim(),
          metrics,
          sourceName: propSourceName.trim() || "Community Field Report",
          sourceUrl: propSourceUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to submit update.");
      toast.success(
        t(
          "Update submitted for community & expert verification.",
          "Mise à jour envoyée pour vérification."
        )
      );
      setPropTitle("");
      setPropSummary("");
      setPropMetricLabel("");
      setPropMetricValue("");
      setPropSourceName("");
      setPropSourceUrl("");
      setViewMode("browse");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmittingProp(false);
    }
  };

  const handleVoteProposal = async (
    id: string,
    vote: "accurate" | "needs_fix"
  ) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/local-truth/proposals/${id}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ vote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Review failed.");
      setProposalQueue((prev) => prev.filter((p) => p.id !== id));
      if (data.expertAutoPromoted) {
        toast.success(
          t(
            "Expert verification applied and published immediately.",
            "Validation experte appliquée et publiée."
          )
        );
        void loadEntries();
      } else {
        toast.success(t("Vote recorded.", "Vote enregistré."));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Vote failed.");
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-3">
        <div>
          <p className="text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
            {t("Verified Local Truth Packs", "Références locales vérifiées")}
          </p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
            {t(
              "Laws, customs tariffs, tax thresholds, and market bands.",
              "Lois, tarifs douaniers, seuils fiscaux et prix de marché."
            )}
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5 text-[11px]">
          {(
            [
              { id: "browse", label: t("Browse", "Consulter") },
              { id: "propose", label: t("Propose", "Proposer") },
              { id: "review", label: t("Verify", "Vérifier") },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                viewMode === mode.id
                  ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                  : "text-[#4E5668] dark:text-[#9CA5B8]"
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {viewMode === "propose" ? (
        <form onSubmit={handleSubmitProposal} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Country"
              value={propCountry}
              onChange={(e) => setPropCountry(e.target.value)}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            >
              {WORKSPACE_COUNTRIES.filter((c) => c !== "All").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Category"
              value={propCategory}
              onChange={(e) => setPropCategory(e.target.value)}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            >
              {TRUTH_CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            minLength={4}
            maxLength={160}
            value={propTitle}
            onChange={(e) => setPropTitle(e.target.value)}
            placeholder={t(
              "Rule or market title (e.g., Labé Rice Price Q4)",
              "Titre de la référence (ex: Prix du riz à Labé)"
            )}
            className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
          />
          <textarea
            rows={3}
            required
            minLength={10}
            maxLength={1500}
            value={propSummary}
            onChange={(e) => setPropSummary(e.target.value)}
            placeholder={t(
              "Clear factual update with dates, office names, or thresholds...",
              "Détails précis avec dates, organismes ou seuils..."
            )}
            className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={60}
              value={propMetricLabel}
              onChange={(e) => setPropMetricLabel(e.target.value)}
              placeholder={t("Key metric label (optional)", "Indicateur (optionnel)")}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
            <input
              type="text"
              maxLength={80}
              value={propMetricValue}
              onChange={(e) => setPropMetricValue(e.target.value)}
              placeholder={t("Value (e.g., 18% VAT / 380k GNF)", "Valeur (ex: TVA 18%)")}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={120}
              value={propSourceName}
              onChange={(e) => setPropSourceName(e.target.value)}
              placeholder={t("Source agency / market", "Source / Marché")}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={propSourceUrl}
              onChange={(e) => setPropSourceUrl(e.target.value)}
              placeholder="https://... (optional)"
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
          </div>
          <Button type="submit" variant="accent" size="sm" disabled={submittingProp}>
            <Plus className="h-3.5 w-3.5" />
            <span>
              {submittingProp
                ? t("Submitting...", "Envoi...")
                : user
                ? t("Submit Update for Review", "Envoyer pour vérification")
                : t("Sign in to Propose", "Connexion pour proposer")}
            </span>
          </Button>
        </form>
      ) : viewMode === "review" ? (
        <div className="space-y-3">
          {!user ? (
            <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 p-4 text-center text-xs">
              <p className="text-[#4E5668] dark:text-[#9CA5B8]">
                {t(
                  "Sign in to peer-verify community tariff and market updates.",
                  "Connectez-vous pour valider les mises à jour communautaires."
                )}
              </p>
              <Button
                type="button"
                variant="accent"
                size="sm"
                className="mt-3"
                onClick={signInWithGoogle}
              >
                {t("Sign in with Google", "Connexion Google")}
              </Button>
            </div>
          ) : reviewLoading ? (
            <p className="py-6 text-center text-xs text-[#6B7280]">
              {t("Loading proposals...", "Chargement...")}
            </p>
          ) : proposalQueue.length === 0 ? (
            <p className="rounded-xl border border-[#E3E6EE] dark:border-white/10 p-4 text-center text-xs text-[#6B7280]">
              {t(
                "No pending proposals to review right now.",
                "Aucune proposition en attente pour le moment."
              )}
            </p>
          ) : (
            proposalQueue.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                  <span className="font-mono text-[#2836D8] dark:text-[#5B76FF]">
                    {item.country} · {item.category.replace("_", " ")}
                  </span>
                  <span className="font-mono tabular-nums">
                    {item.upvotesCount} {t("ok", "ok")} · {item.flagsCount}{" "}
                    {t("flagged", "signalés")}
                  </span>
                </div>
                <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  {item.title}
                </p>
                <p className="text-[#4E5668] dark:text-[#9CA5B8] leading-relaxed">
                  {item.proposedSummary}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-[#6B7280]">
                    {item.sourceName}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleVoteProposal(item.id, "needs_fix")}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] text-rose-600 dark:text-rose-400 cursor-pointer"
                    >
                      <Flag className="h-3 w-3" />
                      <span>{t("Needs fix", "À corriger")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleVoteProposal(item.id, "accurate")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#22C55E] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <Check className="h-3 w-3" />
                      <span>{t("Accurate", "Exact")}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by country"
              value={countryScope}
              onChange={(e) => onChangeCountryScope(e.target.value)}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs font-medium"
            >
              {WORKSPACE_COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? t("All countries", "Tous les pays") : c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="all">{t("All topics", "Tous sujets")}</option>
              {TRUTH_CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace("_", " ")}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[140px]">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#7B8498]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("Search tariff, law, price...", "Rechercher...")}
                className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] py-1.5 pl-8 pr-2.5 text-xs focus:border-[#2836D8] focus:outline-none"
              />
            </div>
          </div>

          {loading ? (
            <p className="py-8 text-center text-xs text-[#6B7280]">
              {t("Loading local references...", "Chargement des références...")}
            </p>
          ) : entries.length === 0 ? (
            <p className="rounded-xl border border-[#E3E6EE] dark:border-white/10 p-5 text-center text-xs text-[#6B7280]">
              {t(
                "No Local Truth entries match this filter yet.",
                "Aucune référence locale pour ce filtre."
              )}
            </p>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    <span className="font-mono text-[#2836D8] dark:text-[#5B76FF]">
                      {entry.country} · {entry.category.replace("_", " ")} ·{" "}
                      {entry.effectiveDate}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                      {entry.verificationTier === "expert_verified" ? (
                        <>
                          <Award className="h-3 w-3" />
                          <span>{t("Expert verified", "Vérifié expert")}</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-3 w-3" />
                          <span>{t("Curated source", "Source validée")}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h4 className="font-display text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    {entry.title}
                  </h4>

                  <p className="text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                    {entry.summary}
                  </p>

                  {entry.metrics.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 border-t border-[#E3E6EE] dark:border-white/10 pt-2.5 sm:grid-cols-3">
                      {entry.metrics.map((m) => (
                        <div key={m.label}>
                          <p className="text-[10px] text-[#6B7280] dark:text-[#7B8498]">
                            {m.label}
                          </p>
                          <p className="font-mono text-xs font-semibold tabular-nums text-[#0F1420] dark:text-[#F4F6FA]">
                            {m.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E6EE] dark:border-white/10 pt-2.5 text-[11px]">
                    {/^https?:\/\//i.test(entry.sourceUrl) ? (
                      <a
                        href={entry.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#2836D8] dark:hover:text-[#5B76FF]"
                      >
                        <span>{entry.sourceName}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-[#6B7280]">{entry.sourceName}</span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onUseInChat(
                          `Using ${entry.country} reference "${entry.title}", explain what steps or numbers apply to my case.`
                        )
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline cursor-pointer"
                    >
                      <MessageSquarePlus className="h-3 w-3" />
                      <span>{t("Ask Wuuri about this", "Utiliser en chat")}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function VettedProsPanel({
  countryScope,
  onStartEscalateWithPro,
}: {
  countryScope: string;
  onStartEscalateWithPro: (pro: VettedProfessionalItem) => void;
}) {
  const { user, signInWithGoogle, getFreshToken } = useAuth();
  const { t } = useLanguage();
  const [subTab, setSubTab] = React.useState<"directory" | "referrals" | "apply">(
    "directory"
  );
  const [countryFilter, setCountryFilter] = React.useState(countryScope || "All");
  const [specialtyFilter, setSpecialtyFilter] = React.useState("All");
  const [search, setSearch] = React.useState("");
  const [pros, setPros] = React.useState<VettedProfessionalItem[]>([]);
  const [loadingPros, setLoadingPros] = React.useState(false);

  const [referrals, setReferrals] = React.useState<EscalationRecordItem[]>([]);
  const [loadingReferrals, setLoadingReferrals] = React.useState(false);

  // Application form
  const [fullName, setFullName] = React.useState("");
  const [headline, setHeadline] = React.useState("");
  const [specialty, setSpecialty] = React.useState<string>(PRO_SPECIALTY_OPTIONS[0]);
  const [country, setCountry] = React.useState<string>("Guinea");
  const [city, setCity] = React.useState("");
  const [licenseRef, setLicenseRef] = React.useState("");
  const [consultationModel, setConsultationModel] = React.useState(
    "Fixed review or hourly advisory"
  );
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [existingStatus, setExistingStatus] = React.useState<string | null>(null);
  const [applying, setApplying] = React.useState(false);

  const loadProfessionals = React.useCallback(async () => {
    setLoadingPros(true);
    try {
      const qs = new URLSearchParams({
        country: countryFilter,
        specialty: specialtyFilter,
        search: search.trim(),
      });
      const res = await fetch(`/api/professionals?${qs.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.professionals)) {
        setPros(data.professionals);
      }
    } catch {
      // ignore
    } finally {
      setLoadingPros(false);
    }
  }, [countryFilter, specialtyFilter, search]);

  React.useEffect(() => {
    void loadProfessionals();
  }, [loadProfessionals]);

  const loadReferrals = React.useCallback(async () => {
    if (!user) return;
    setLoadingReferrals(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/escalations/mine", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.escalations)) {
        setReferrals(data.escalations);
      }
    } catch {
      // ignore
    } finally {
      setLoadingReferrals(false);
    }
  }, [user, getFreshToken]);

  const loadMyApplication = React.useCallback(async () => {
    if (!user) return;
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/professionals/my-application", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.application) {
        const a = data.application;
        setExistingStatus(String(a.verificationStatus || "pending"));
        setFullName(a.fullName || "");
        setHeadline(a.headline || "");
        setSpecialty(a.specialty || PRO_SPECIALTY_OPTIONS[0]);
        setCountry(a.country || "Guinea");
        setCity(a.city || "");
        setLicenseRef(a.licenseRef || "");
        setConsultationModel(a.consultationModel || "");
        setWhatsappNumber(a.whatsappNumber || "");
        setBio(a.bio || "");
      }
    } catch {
      // ignore
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    if (subTab === "referrals") void loadReferrals();
    if (subTab === "apply") void loadMyApplication();
  }, [subTab, loadReferrals, loadMyApplication]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setApplying(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Sign in expired.");
      const res = await fetch("/api/professionals/apply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          headline: headline.trim(),
          specialty,
          country,
          city: city.trim(),
          languages: ["Standard Fula", "French", "English"],
          licenseRef: licenseRef.trim(),
          consultationModel: consultationModel.trim(),
          whatsappNumber: whatsappNumber.trim(),
          bio: bio.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Application failed.");
      setExistingStatus(data.application?.verificationStatus || "pending");
      toast.success(
        t(
          "Application received. WurieGroup will verify your credentials.",
          "Candidature enregistrée pour vérification des diplômes."
        )
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to apply.");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-3">
        <div>
          <p className="text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
            {t("Vetted Professionals Directory", "Annuaire d'experts vérifiés")}
          </p>
          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
            {t(
              "Licensed brokers, lawyers, accountants, and clinicians.",
              "Transitaires agréés, avocats, experts-comptables et cliniciens."
            )}
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5 text-[11px]">
          {(
            [
              { id: "directory", label: t("Directory", "Annuaire") },
              { id: "referrals", label: t("My Handoffs", "Mes demandes") },
              { id: "apply", label: t("Join", "Rejoindre") },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setSubTab(mode.id)}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                subTab === mode.id
                  ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                  : "text-[#4E5668] dark:text-[#9CA5B8]"
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === "referrals" ? (
        <div className="space-y-3">
          {!user ? (
            <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 p-4 text-center text-xs">
              <p className="text-[#4E5668] dark:text-[#9CA5B8]">
                {t(
                  "Sign in to track your professional escalations.",
                  "Connectez-vous pour suivre vos demandes d'expertise."
                )}
              </p>
              <Button
                type="button"
                variant="accent"
                size="sm"
                className="mt-3"
                onClick={signInWithGoogle}
              >
                {t("Sign in with Google", "Connexion Google")}
              </Button>
            </div>
          ) : loadingReferrals ? (
            <p className="py-6 text-center text-xs text-[#6B7280]">
              {t("Loading handoffs...", "Chargement...")}
            </p>
          ) : referrals.length === 0 ? (
            <p className="rounded-xl border border-[#E3E6EE] dark:border-white/10 p-5 text-center text-xs text-[#6B7280]">
              {t(
                "No escalations submitted yet. Click 'Escalate to Pro' on any reply or choose a specialist from the Directory.",
                "Aucune demande envoyée. Cliquez sur « Transférer à un expert » sur une réponse."
              )}
            </p>
          ) : (
            referrals.map((esc) => (
              <div
                key={esc.id}
                className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-3.5 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-[#2836D8] dark:text-[#5B76FF]">
                    {esc.country} · {esc.specialty}
                  </span>
                  <span className="font-mono font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                    {esc.status}
                  </span>
                </div>
                {esc.professionalName && (
                  <p className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    {t("Matched:", "Assigné à :")} {esc.professionalName}
                  </p>
                )}
                <p className="text-[#4E5668] dark:text-[#9CA5B8] leading-relaxed">
                  {esc.threadSummary}
                </p>
                {esc.proNotes && (
                  <p className="border-t border-[#E3E6EE] dark:border-white/10 pt-1.5 text-[11px] text-[#0F1420] dark:text-[#F4F6FA]">
                    {t("Desk note:", "Note :")} {esc.proNotes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      ) : subTab === "apply" ? (
        <form onSubmit={handleApply} className="space-y-3">
          {existingStatus && (
            <div className="rounded-xl border border-[#2836D8]/25 bg-[#2836D8]/8 px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA]">
              {t("Application status:", "Statut du dossier :")}{" "}
              <strong className="font-mono uppercase">{existingStatus}</strong>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t("Full Name", "Nom complet")}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder={t("Title (e.g., OHADA Lawyer)", "Titre (ex: Avocat OHADA)")}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              aria-label="Specialty"
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs"
            >
              {PRO_SPECIALTY_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label="Country"
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs"
            >
              {WORKSPACE_COUNTRIES.filter((c) => c !== "All").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={t("City", "Ville")}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              value={licenseRef}
              onChange={(e) => setLicenseRef(e.target.value)}
              placeholder={t("Bar / License / Registry #", "N° Agrément / Barreau")}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="WhatsApp (+224...)"
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            required
            value={consultationModel}
            onChange={(e) => setConsultationModel(e.target.value)}
            placeholder={t("Consultation fee or model", "Tarif ou mode de consultation")}
            className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs"
          />
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t("Short practice summary and languages spoken...", "Présentation brève et langues parlées...")}
            className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3 text-xs"
          />
          <Button type="submit" variant="accent" size="sm" disabled={applying}>
            <UserCheck className="h-3.5 w-3.5" />
            <span>
              {applying
                ? t("Submitting...", "Envoi...")
                : user
                ? t("Submit Credential Application", "Soumettre ma candidature")
                : t("Sign in to Apply", "Connexion pour postuler")}
            </span>
          </Button>
        </form>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter professionals by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs font-medium"
            >
              {WORKSPACE_COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? t("All countries", "Tous les pays") : c}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter professionals by specialty"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="All">{t("All specialties", "Toutes spécialités")}</option>
              {PRO_SPECIALTY_OPTIONS.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search name or city...", "Rechercher...")}
              className="flex-1 min-w-[130px] rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs"
            />
          </div>

          {loadingPros ? (
            <p className="py-8 text-center text-xs text-[#6B7280]">
              {t("Loading vetted professionals...", "Chargement des experts...")}
            </p>
          ) : pros.length === 0 ? (
            <p className="rounded-xl border border-[#E3E6EE] dark:border-white/10 p-5 text-center text-xs text-[#6B7280]">
              {t(
                "No verified specialists match this filter.",
                "Aucun expert vérifié ne correspond à ce filtre."
              )}
            </p>
          ) : (
            <div className="space-y-3">
              {pros.map((pro) => (
                <div
                  key={pro.id}
                  className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-[#2836D8] dark:text-[#5B76FF]">
                      {pro.specialty} · {pro.country}
                      {pro.city ? ` (${pro.city})` : ""}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="h-3 w-3" />
                      <span>{t("Credential vetted", "Diplôme vérifié")}</span>
                    </span>
                  </div>

                  <div>
                    <h4 className="font-display text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                      {pro.fullName}
                    </h4>
                    <p className="text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                      {pro.headline}
                    </p>
                  </div>

                  {pro.bio && (
                    <p className="text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      {pro.bio}
                    </p>
                  )}

                  <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    {pro.languages.join(" · ")} · {pro.licenseRef} ·{" "}
                    <span className="tabular-nums">
                      {pro.completedReferrals} {t("handoffs", "dossiers")}
                    </span>
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E6EE] dark:border-white/10 pt-2.5">
                    <span className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      {pro.consultationModel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onStartEscalateWithPro(pro)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#22C55E] hover:bg-[#16A34A] px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <span>{t("Request Handoff", "Transférer un dossier")}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
