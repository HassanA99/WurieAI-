import * as React from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  Flag,
  LogIn,
  RefreshCw,
  Volume2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { WurieLogo } from "@/src/components/WurieLogo";
import { AdminSponsorsPanel } from "@/src/components/AdminSponsorsPanel";
import { AdminPaymentsPanel } from "@/src/components/AdminPaymentsPanel";
import { AdminTruthProsPanel } from "@/src/components/AdminTruthProsPanel";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface AdminOverview {
  usersCount: number;
  activeApiKeys: number;
  totalApiKeys: number;
  totalRequests: number;
  totalTokens: number;
  totalContributions: number;
  totalAudioClips: number;
  contribByStatus: Record<string, number>;
  totalAgentRuns: number;
  totalPilotRequests: number;
  recentAgentRuns: Array<{
    id: string;
    channel: string;
    goal: string;
    detectedLanguage: string;
    webhookStatus: string;
    totalLatencyMs: number;
    createdAt: string;
  }>;
}

interface AdminContribution {
  id: string;
  language: string;
  sourceText: string;
  correctedText: string;
  contextNotes: string;
  hasAudio: boolean;
  audioMimeType: string | null;
  tokensAwarded: number;
  status: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  expertSignedBy?: string | null;
  createdAt: string;
  contributorEmail: string | null;
  contributorName: string | null;
}

const STATUS_TABS = ["all", "verified", "approved", "flagged"] as const;
const EXPORT_LANGUAGES = [
  "all",
  "Standard Fula",
  "Pular (Guinea)",
  "Pulaar (Senegal)",
  "Fulfulde (Mali / Burkina)",
  "Fulfulde (Nigeria / Cameroon)",
  "Pular",
  "Susu",
  "Maninka",
  "Kissi",
  "Krio",
  "Wolof",
  "French",
  "English",
  "Arabic",
];

export function AdminPage() {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [loading, setLoading] = React.useState(false);
  const [accessState, setAccessState] = React.useState<
    "idle" | "authorized" | "forbidden"
  >("idle");
  const [overview, setOverview] = React.useState<AdminOverview | null>(null);
  const [contributions, setContributions] = React.useState<AdminContribution[]>(
    []
  );
  const [statusFilter, setStatusFilter] =
    React.useState<(typeof STATUS_TABS)[number]>("all");
  const [exportLang, setExportLang] = React.useState("all");
  const [exporting, setExporting] = React.useState(false);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = React.useState<string | null>(
    null
  );
  const [audioUrls, setAudioUrls] = React.useState<Record<string, string>>({});

  const loadAdminConsole = React.useCallback(
    async (filterOverride?: (typeof STATUS_TABS)[number]) => {
      if (!user) {
        setAccessState("idle");
        setOverview(null);
        setContributions([]);
        return;
      }

      const activeFilter = filterOverride ?? statusFilter;
      setLoading(true);
      try {
        const token = await getFreshToken();
        if (!token) {
          setAccessState("idle");
          return;
        }
        const headers = { Authorization: `Bearer ${token}` };

        const [ovRes, contribRes] = await Promise.all([
          fetch("/api/admin/overview", { headers }),
          fetch(
            `/api/admin/contributions?status=${encodeURIComponent(activeFilter)}`,
            { headers }
          ),
        ]);

        if (ovRes.status === 403 || ovRes.status === 401) {
          setAccessState("forbidden");
          setOverview(null);
          setContributions([]);
          return;
        }

        if (!ovRes.ok) {
          const err = await ovRes.json().catch(() => ({}));
          throw new Error(err.error || "Unable to load founder overview.");
        }

        const ovData = await ovRes.json();
        setOverview(ovData.overview ?? null);

        if (contribRes.ok) {
          const cData = await contribRes.json();
          if (Array.isArray(cData.contributions)) {
            setContributions(cData.contributions);
          }
        }
        setAccessState("authorized");
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : "Failed to load founder command console."
        );
      } finally {
        setLoading(false);
      }
    },
    [user, getFreshToken, statusFilter]
  );

  React.useEffect(() => {
    void loadAdminConsole();
  }, [loadAdminConsole]);

  const handleLoadAudio = async (id: string) => {
    if (audioUrls[id]) return;
    setLoadingAudioId(id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/admin/contributions/${id}/audio`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || "Audio clip unavailable.");
      }
      const mime = data.audioMimeType || "audio/webm";
      const src = `data:${mime};base64,${data.audioBase64}`;
      setAudioUrls((prev) => ({ ...prev, [id]: src }));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load audio clip."
      );
    } finally {
      setLoadingAudioId(null);
    }
  };

  const handleModerate = async (
    id: string,
    nextStatus: "approved" | "flagged" | "verified"
  ) => {
    setUpdatingId(id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/admin/contributions/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to update contribution.");
      }
      setContributions((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: data.contribution.status,
                reviewedBy: data.contribution.reviewedBy,
                reviewedAt: data.contribution.reviewedAt,
              }
            : c
        )
      );
      toast.success(`Contribution marked as ${nextStatus}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Moderation update failed."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExpertSignOff = async (id: string) => {
    setUpdatingId(id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(
        `/api/admin/contributions/${id}/expert-signoff`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Expert sign-off failed.");
      setContributions((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                status: data.contribution.status,
                expertSignedBy: data.contribution.expertSignedBy,
                reviewedBy: data.contribution.reviewedBy,
                reviewedAt: data.contribution.reviewedAt,
              }
            : c
        )
      );
      toast.success("Contribution stamped with Dialect Expert sign-off");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-off failed.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleExportDataset = async () => {
    setExporting(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(
        `/api/admin/contributions/export?language=${encodeURIComponent(exportLang)}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Export failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download =
        exportLang === "all"
          ? "wuuri-dialect-dataset.jsonl"
          : `wuuri-dialect-${exportLang.toLowerCase()}.jsonl`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success("Approved JSONL dataset exported (PII stripped)");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-[82vh] bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <WurieLogo size="lg" showWordmark={false} />
              <div>
                <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
                  WurieGroup · Founder Console
                </p>
                <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
                  Dialect Dataset &amp; Operations
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3.5 py-2 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8] dark:hover:bg-white/5 transition-colors"
              >
                <span>Pilot Triage Desk</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {accessState === "authorized" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void loadAdminConsole()}
                  disabled={loading}
                >
                  <RefreshCw
                    className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                  />
                  <span>Refresh</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {!user ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-8 text-center">
            <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              Restricted Access
            </p>
            <h2 className="mt-3 font-display text-2xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              Founder Authentication Required
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              Sign in with your verified founder account (
              <span className="font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                hassana.diallo.wuuri@gmail.com
              </span>{" "}
              or <span className="font-mono text-xs">@wurieai.com</span>) to
              review community dialect audio and export datasets.
            </p>
            <Button
              type="button"
              variant="accent"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="mt-6"
            >
              <LogIn className="h-4 w-4" />
              <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
            </Button>
          </div>
        ) : accessState === "forbidden" ? (
          <div className="mx-auto max-w-lg rounded-3xl border border-rose-600/25 bg-rose-600/5 p-8 text-center">
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              Unauthorized
            </p>
            <h2 className="mt-3 font-display text-2xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              Restricted Founder Workspace
            </h2>
            <p className="mt-2 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              Signed in as{" "}
              <span className="font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                {user.email}
              </span>
              . Platform-wide metrics and dialect dataset exports require a
              verified founder or operator account.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link to="/platform">
                <Button variant="outline">Open Developer Platform</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Founder Identity Strip + Overview KPIs */}
            {overview && (
              <>
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3.5">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl ring-1 ring-[#2836D8]/25 bg-[#0F1420]">
                      <img
                        src="/assets/aistudio/FB_IMG_1794265359780_654c77fb.jpg"
                        alt="Hassana Diallo"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        {user.displayName || "Hassana Diallo"}
                      </p>
                      <p className="font-mono text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                        {user.email} · Verified Founder Access
                      </p>
                    </div>
                  </div>
                  <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    Dataset exports scrub user IDs and emails automatically
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5">
                    <div className="flex items-center justify-between text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                      <span>Registered Users</span>
                      <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">01</span>
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                      {overview.usersCount.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280] dark:text-[#7B8498]">
                      Verified accounts
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5">
                    <div className="flex items-center justify-between text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                      <span>API Gateway Traffic</span>
                      <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">02</span>
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                      {overview.totalRequests.toLocaleString()}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                      {overview.activeApiKeys} active keys ·{" "}
                      {overview.totalTokens.toLocaleString()} tok
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5">
                    <div className="flex items-center justify-between text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                      <span>Dialect Contributions</span>
                      <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">03</span>
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                      {overview.totalContributions.toLocaleString()}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {overview.totalAudioClips} audio clips recorded
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5">
                    <div className="flex items-center justify-between text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                      <span>Workflows &amp; Pilots</span>
                      <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">04</span>
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                      {overview.totalAgentRuns.toLocaleString()}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                      {overview.totalPilotRequests} pilot briefs logged
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* Dialect Moderation & Audio Review Queue */}
            <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 lg:flex-row lg:items-center">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    Dialect Review &amp; Audio Queue
                  </h2>
                  <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                    Audit native phrase corrections, listen to voice
                    recordings, and export training-ready JSONL datasets.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 border border-[#CDD3E0] dark:border-white/10 rounded-xl p-1 bg-[#FFFFFF] dark:bg-[#090A0E]">
                    {STATUS_TABS.map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => {
                          setStatusFilter(tab);
                          void loadAdminConsole(tab);
                        }}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer",
                          statusFilter === tab
                            ? "bg-[#0F1420] text-[#FFFFFF] dark:bg-[#F4F6FA] dark:text-[#0F1420]"
                            : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-white"
                        )}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Dataset export language"
                      value={exportLang}
                      onChange={(e) => setExportLang(e.target.value)}
                      className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E] px-2.5 py-1.5 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                    >
                      {EXPORT_LANGUAGES.map((l) => (
                        <option key={l} value={l}>
                          {l === "all" ? "All languages" : l}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      onClick={() => void handleExportDataset()}
                      disabled={exporting}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>
                        {exporting ? "Exporting..." : "Export JSONL Dataset"}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>

              {contributions.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#6B7280] dark:text-[#7B8498]">
                  No dialect contributions match the selected status filter.
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#E3E6EE] dark:divide-white/10">
                  {contributions.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-4 py-5 lg:flex-row lg:items-start lg:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                            {item.language}
                          </span>
                          <span className="text-[#7B8498]">·</span>
                          <span
                            className={cn(
                              "font-mono text-xs",
                              item.status === "approved"
                                ? "text-emerald-700 dark:text-emerald-400"
                                : item.status === "flagged"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-[#6B7280] dark:text-[#7B8498]"
                            )}
                          >
                            {item.status}
                          </span>
                          <span className="text-[#7B8498]">·</span>
                          <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                            {new Date(item.createdAt).toLocaleDateString()} · +
                            {item.tokensAwarded.toLocaleString()} tok
                          </span>
                          {(item.contributorName || item.contributorEmail) && (
                            <>
                              <span className="text-[#7B8498]">·</span>
                              <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                                {item.contributorName || item.contributorEmail}
                              </span>
                            </>
                          )}
                          {item.expertSignedBy && (
                            <>
                              <span className="text-[#7B8498]">·</span>
                              <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                                <Award className="h-3 w-3" />
                                <span>Expert signed ({item.expertSignedBy})</span>
                              </span>
                            </>
                          )}
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-3">
                            <p className="text-[11px] font-semibold text-[#6B7280] dark:text-[#7B8498]">
                              Source Prompt
                            </p>
                            <p className="mt-1 text-xs text-[#1E2538] dark:text-[#E5E7EB]">
                              {item.sourceText}
                            </p>
                          </div>
                          <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-3">
                            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              Verified Native Translation
                            </p>
                            <p className="mt-1 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                              {item.correctedText}
                            </p>
                          </div>
                        </div>

                        {item.contextNotes && (
                          <p className="text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                            Context: {item.contextNotes}
                          </p>
                        )}

                        {item.hasAudio && (
                          <div className="pt-1">
                            {audioUrls[item.id] ? (
                              <audio
                                controls
                                src={audioUrls[item.id]}
                                className="h-9 max-w-xs"
                              />
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => void handleLoadAudio(item.id)}
                                disabled={loadingAudioId === item.id}
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>
                                  {loadingAudioId === item.id
                                    ? "Loading Audio..."
                                    : "Play Recorded Audio Clip"}
                                </span>
                              </Button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={
                            item.status === "approved" ? "accent" : "outline"
                          }
                          disabled={updatingId === item.id}
                          onClick={() =>
                            void handleModerate(item.id, "approved")
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={item.expertSignedBy ? "accent" : "outline"}
                          disabled={updatingId === item.id}
                          onClick={() => void handleExpertSignOff(item.id)}
                        >
                          <Award className="h-3.5 w-3.5" />
                          <span>Expert Sign-Off</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={updatingId === item.id}
                          onClick={() =>
                            void handleModerate(item.id, "flagged")
                          }
                          className="text-rose-600 dark:text-rose-400 hover:border-rose-500/40"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          <span>Flag</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Cross-Channel Runs */}
            {overview && overview.recentAgentRuns.length > 0 && (
              <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8">
                <h2 className="font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Recent Cross-Channel Workflow Runs ({overview.recentAgentRuns.length})
                </h2>
                <div className="mt-4 divide-y divide-[#E3E6EE] dark:divide-white/10">
                  {overview.recentAgentRuns.map((run) => (
                    <div
                      key={run.id}
                      className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                          {run.goal}
                        </p>
                        <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                          {run.channel} · {run.detectedLanguage} ·{" "}
                          {new Date(run.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {run.totalLatencyMs} ms · {run.webhookStatus}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <AdminTruthProsPanel />

            <AdminPaymentsPanel />

            <AdminSponsorsPanel />
          </div>
        )}
      </section>
    </div>
  );
}
