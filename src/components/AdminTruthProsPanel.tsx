import * as React from "react";
import {
  Award,
  Briefcase,
  Check,
  Flag,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import {
  TRUTH_CATEGORY_OPTIONS,
  WORKSPACE_COUNTRIES,
} from "@/src/features/wuuri/wuuriTypes";
import { cn } from "@/src/lib/utils";

interface AdminProfessional {
  id: string;
  fullName: string;
  headline: string;
  specialty: string;
  country: string;
  city: string;
  licenseRef: string;
  consultationModel: string;
  contactEmail: string;
  whatsappNumber: string;
  verificationStatus: "pending" | "verified" | "suspended";
  completedReferrals: number;
}

interface AdminEscalation {
  id: string;
  country: string;
  specialty: string;
  language: string;
  threadSummary: string;
  professionalId: string | null;
  professionalName: string | null;
  contactChannel: string;
  contactInfo: string;
  status: "submitted" | "matched" | "in_progress" | "completed" | "declined";
  proNotes: string;
  createdAt: string;
}

interface AdminLocalTruthEntry {
  id: string;
  country: string;
  category: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  effectiveDate: string;
  verificationTier: string;
  status: string;
}

interface AdminTruthProposal {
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

interface DialectExpertMember {
  uid: string;
  email: string;
  displayName: string | null;
  isDialectExpert: boolean;
  defaultCountry: string;
}

export function AdminTruthProsPanel() {
  const { getFreshToken } = useAuth();
  const [activeTab, setActiveTab] = React.useState<
    "pros" | "truth" | "experts"
  >("pros");
  const [loading, setLoading] = React.useState(false);

  const [professionals, setProfessionals] = React.useState<AdminProfessional[]>(
    []
  );
  const [escalations, setEscalations] = React.useState<AdminEscalation[]>([]);
  const [entries, setEntries] = React.useState<AdminLocalTruthEntry[]>([]);
  const [proposals, setProposals] = React.useState<AdminTruthProposal[]>([]);
  const [experts, setExperts] = React.useState<DialectExpertMember[]>([]);

  // New Local Truth Form
  const [truthCountry, setTruthCountry] = React.useState("Guinea");
  const [truthCategory, setTruthCategory] = React.useState("customs");
  const [truthTitle, setTruthTitle] = React.useState("");
  const [truthSummary, setTruthSummary] = React.useState("");
  const [truthMetricLabel, setTruthMetricLabel] = React.useState("");
  const [truthMetricValue, setTruthMetricValue] = React.useState("");
  const [truthSourceName, setTruthSourceName] = React.useState("");
  const [truthSourceUrl, setTruthSourceUrl] = React.useState("");
  const [truthTier, setTruthTier] = React.useState<
    "curated" | "expert_verified"
  >("expert_verified");
  const [savingTruth, setSavingTruth] = React.useState(false);

  const [escalationNotes, setEscalationNotes] = React.useState<
    Record<string, string>
  >({});

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };
      const [proRes, truthRes, expRes] = await Promise.all([
        fetch("/api/admin/professionals", { headers }),
        fetch("/api/admin/local-truth", { headers }),
        fetch("/api/admin/dialect-experts", { headers }),
      ]);

      if (proRes.ok) {
        const d = await proRes.json();
        setProfessionals(d.professionals ?? []);
        setEscalations(d.escalations ?? []);
      }
      if (truthRes.ok) {
        const d = await truthRes.json();
        setEntries(d.entries ?? []);
        setProposals(d.proposals ?? []);
      }
      if (expRes.ok) {
        const d = await expRes.json();
        setExperts(d.members ?? []);
      }
    } catch {
      toast.error("Failed to load Verification & Pros Desk.");
    } finally {
      setLoading(false);
    }
  }, [getFreshToken]);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleUpdateProStatus = async (
    id: string,
    verificationStatus: "verified" | "pending" | "suspended"
  ) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/admin/professionals/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ verificationStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      setProfessionals((prev) =>
        prev.map((p) => (p.id === id ? { ...p, verificationStatus } : p))
      );
      toast.success(`Professional marked ${verificationStatus}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handleUpdateEscalation = async (
    id: string,
    patch: {
      status?: AdminEscalation["status"];
      professionalId?: string | null;
      proNotes?: string;
    }
  ) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/admin/escalations/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Escalation update failed.");
      if (data.escalation) {
        setEscalations((prev) =>
          prev.map((e) => (e.id === id ? data.escalation : e))
        );
      }
      toast.success("Escalation updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const handlePublishLocalTruth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTruth(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Sign in expired.");
      const metrics =
        truthMetricLabel.trim() && truthMetricValue.trim()
          ? [{ label: truthMetricLabel.trim(), value: truthMetricValue.trim() }]
          : [];
      const res = await fetch("/api/admin/local-truth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          country: truthCountry,
          category: truthCategory,
          title: truthTitle.trim(),
          summary: truthSummary.trim(),
          metrics,
          sourceName: truthSourceName.trim(),
          sourceUrl: truthSourceUrl.trim(),
          verificationTier: truthTier,
          status: "published",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to publish entry.");
      if (data.entry) {
        setEntries((prev) => [data.entry, ...prev]);
      }
      setTruthTitle("");
      setTruthSummary("");
      setTruthMetricLabel("");
      setTruthMetricValue("");
      setTruthSourceName("");
      setTruthSourceUrl("");
      toast.success("Official Local Truth entry published");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Publish failed.");
    } finally {
      setSavingTruth(false);
    }
  };

  const handleReviewProposal = async (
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
      toast.success(
        vote === "accurate"
          ? "Proposal promoted to Local Truth"
          : "Proposal flagged"
      );
      void loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Review failed.");
    }
  };

  const handleToggleDialectExpert = async (
    uid: string,
    isDialectExpert: boolean
  ) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/admin/dialect-experts/${uid}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isDialectExpert }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update role.");
      setExperts((prev) =>
        prev.map((m) => (m.uid === uid ? { ...m, isDialectExpert } : m))
      );
      toast.success(
        isDialectExpert
          ? "Dialect Expert badge granted"
          : "Dialect Expert badge removed"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  return (
    <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 lg:flex-row lg:items-center">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
            Local Truth, Vetted Pros &amp; Dialect Experts
          </h2>
          <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            Verify professional licenses, route chat escalations, publish
            country reference packs, and appoint Dialect Experts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-1">
            {(
              [
                { id: "pros", label: `Vetted Pros (${professionals.length})` },
                { id: "truth", label: `Local Truth (${entries.length})` },
                { id: "experts", label: `Dialect Experts (${experts.filter((e) => e.isDialectExpert).length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  activeTab === tab.id
                    ? "bg-[#0F1420] text-white dark:bg-[#F4F6FA] dark:text-[#0F1420]"
                    : "text-[#4E5668] dark:text-[#9CA5B8]"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => void loadAll()}
            disabled={loading}
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
            <span>Reload</span>
          </Button>
        </div>
      </div>

      {activeTab === "pros" ? (
        <div className="space-y-8">
          {/* Pro Credential Verification Queue */}
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              <UserCheck className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
              <span>Specialist Directory &amp; Credential Applications</span>
            </h3>
            <div className="mt-3 divide-y divide-[#E3E6EE] dark:divide-white/10">
              {professionals.map((pro) => (
                <div
                  key={pro.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        {pro.fullName}
                      </span>
                      <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                        · {pro.headline}
                      </span>
                      <span
                        className={cn(
                          "font-mono text-[11px] font-semibold uppercase",
                          pro.verificationStatus === "verified"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : pro.verificationStatus === "suspended"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-amber-600 dark:text-amber-400"
                        )}
                      >
                        {pro.verificationStatus}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      {pro.specialty} · {pro.country} ({pro.city || "HQ"}) ·{" "}
                      {pro.licenseRef} · {pro.contactEmail || pro.whatsappNumber}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={
                        pro.verificationStatus === "verified"
                          ? "accent"
                          : "outline"
                      }
                      onClick={() =>
                        void handleUpdateProStatus(pro.id, "verified")
                      }
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>Verify</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void handleUpdateProStatus(pro.id, "suspended")
                      }
                      className="text-rose-600 dark:text-rose-400"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Suspend</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chat-to-Pro Escalation Routing Desk */}
          <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-6">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              <Briefcase className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
              <span>Active Escalation Handoffs ({escalations.length})</span>
            </h3>
            {escalations.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B7280]">
                No client escalations submitted yet.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#E3E6EE] dark:divide-white/10">
                {escalations.map((esc) => (
                  <div key={esc.id} className="space-y-3 py-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[#2836D8] dark:text-[#5B76FF]">
                        {esc.country} · {esc.specialty} · {esc.language} ·{" "}
                        {esc.contactChannel}: {esc.contactInfo}
                      </span>
                      <span className="font-mono font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                        {esc.status}
                      </span>
                    </div>
                    <p className="text-[#4E5668] dark:text-[#9CA5B8] leading-relaxed">
                      {esc.threadSummary}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Assign verified professional"
                        value={esc.professionalId || ""}
                        onChange={(e) =>
                          void handleUpdateEscalation(esc.id, {
                            professionalId: e.target.value || null,
                            status: e.target.value ? "matched" : esc.status,
                          })
                        }
                        className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Unassigned</option>
                        {professionals
                          .filter((p) => p.verificationStatus === "verified")
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.fullName} ({p.country})
                            </option>
                          ))}
                      </select>

                      <select
                        aria-label="Escalation status"
                        value={esc.status}
                        onChange={(e) =>
                          void handleUpdateEscalation(esc.id, {
                            status: e.target.value as AdminEscalation["status"],
                          })
                        }
                        className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs"
                      >
                        <option value="submitted">submitted</option>
                        <option value="matched">matched</option>
                        <option value="in_progress">in_progress</option>
                        <option value="completed">completed</option>
                        <option value="declined">declined</option>
                      </select>

                      <input
                        type="text"
                        value={escalationNotes[esc.id] ?? esc.proNotes ?? ""}
                        onChange={(e) =>
                          setEscalationNotes((prev) => ({
                            ...prev,
                            [esc.id]: e.target.value,
                          }))
                        }
                        placeholder="Desk note or handoff update..."
                        className="flex-1 min-w-[180px] rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-1.5 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void handleUpdateEscalation(esc.id, {
                            proNotes:
                              escalationNotes[esc.id] ?? esc.proNotes ?? "",
                          })
                        }
                      >
                        Save note
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === "truth" ? (
        <div className="space-y-8">
          <form
            onSubmit={handlePublishLocalTruth}
            className="rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-4 space-y-3"
          >
            <p className="text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              Publish Verified Local Truth Entry
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={truthCountry}
                onChange={(e) => setTruthCountry(e.target.value)}
                aria-label="Country"
                className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
              >
                {WORKSPACE_COUNTRIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={truthCategory}
                onChange={(e) => setTruthCategory(e.target.value)}
                aria-label="Category"
                className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
              >
                {TRUTH_CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={truthTier}
                onChange={(e) =>
                  setTruthTier(
                    e.target.value === "curated" ? "curated" : "expert_verified"
                  )
                }
                aria-label="Verification tier"
                className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
              >
                <option value="expert_verified">expert_verified</option>
                <option value="curated">curated</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={truthTitle}
              onChange={(e) => setTruthTitle(e.target.value)}
              placeholder="Title (e.g., Guinea Commercial Customs Duty Schedule)"
              className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              required
              value={truthSummary}
              onChange={(e) => setTruthSummary(e.target.value)}
              placeholder="Verified summary, legal articles, or official threshold details..."
              className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] p-3 text-xs"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <input
                type="text"
                value={truthMetricLabel}
                onChange={(e) => setTruthMetricLabel(e.target.value)}
                placeholder="Metric label"
                className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={truthMetricValue}
                onChange={(e) => setTruthMetricValue(e.target.value)}
                placeholder="Metric value"
                className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={truthSourceName}
                onChange={(e) => setTruthSourceName(e.target.value)}
                placeholder="Official Source Name"
                className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
              />
              <input
                type="url"
                value={truthSourceUrl}
                onChange={(e) => setTruthSourceUrl(e.target.value)}
                placeholder="https://... (optional)"
                className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3 py-2 text-xs"
              />
            </div>
            <Button type="submit" variant="accent" size="sm" disabled={savingTruth}>
              <Plus className="h-3.5 w-3.5" />
              <span>{savingTruth ? "Publishing..." : "Publish Local Truth Entry"}</span>
            </Button>
          </form>

          {proposals.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Community Update Proposals ({proposals.length})
              </h3>
              <div className="divide-y divide-[#E3E6EE] dark:divide-white/10">
                {proposals.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center text-xs"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">
                        {p.country} · {p.category} · {p.status} · {p.upvotesCount} ok / {p.flagsCount} flagged
                      </p>
                      <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        {p.title}
                      </p>
                      <p className="text-[#4E5668] dark:text-[#9CA5B8]">
                        {p.proposedSummary} ({p.sourceName})
                      </p>
                    </div>
                    {p.status === "pending" && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="accent"
                          onClick={() => void handleReviewProposal(p.id, "accurate")}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Promote</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleReviewProposal(p.id, "needs_fix")}
                          className="text-rose-600 dark:text-rose-400"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          <span>Flag</span>
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#E3E6EE] dark:divide-white/10">
          {experts.map((m) => (
            <div
              key={m.uid}
              className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center text-xs"
            >
              <div>
                <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  {m.displayName || m.email}
                </p>
                <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                  {m.email} · Default region: {m.defaultCountry}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant={m.isDialectExpert ? "accent" : "outline"}
                onClick={() =>
                  void handleToggleDialectExpert(m.uid, !m.isDialectExpert)
                }
              >
                <Award className="h-3.5 w-3.5" />
                <span>
                  {m.isDialectExpert
                    ? "Dialect Expert Active"
                    : "Grant Dialect Expert"}
                </span>
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
