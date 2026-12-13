import * as React from "react";
import { Award, Check, Flag, LogIn, Pause, Play, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";

export interface ReviewQueueItem {
  id: string;
  language: string;
  sourceText: string;
  correctedText: string;
  contextNotes: string;
  hasAudio: boolean;
  status: string;
  upvotesCount: number;
  flagsCount: number;
  expertSignedBy?: string | null;
  createdAt: string;
}

export interface CoverageSummaryData {
  totalCount: number;
  totalAudioCount: number;
  totalApprovedCount?: number;
  totalReviewVotes?: number;
  byLanguage: Array<{
    language: string;
    totalCount: number;
    audioCount: number;
    approvedCount?: number;
    reviewVotesCount?: number;
  }>;
  bonusQuotaTokens: number;
}

const TARGET_LANGUAGES = [
  "Standard Fula",
  "Susu",
  "Maninka",
  "Krio",
  "French",
  "English",
];

export function CommunityPeerReviewPane({
  onReviewed,
}: {
  onReviewed?: () => void;
}) {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const { t } = useLanguage();
  const [languageFilter, setLanguageFilter] = React.useState("All");
  const [queue, setQueue] = React.useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [submittingId, setSubmittingId] = React.useState<string | null>(null);
  const [playingId, setPlayingId] = React.useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = React.useRef<string | null>(null);

  const loadQueue = React.useCallback(async () => {
    if (!user) {
      setQueue([]);
      return;
    }
    setLoading(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const qs =
        languageFilter !== "All"
          ? `?language=${encodeURIComponent(languageFilter)}`
          : "";
      const res = await fetch(`/api/community/review-queue${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.queue)) {
        setQueue(data.queue);
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [user, getFreshToken, languageFilter]);

  React.useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  React.useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  const handlePlayAudio = async (id: string) => {
    if (playingId === id && audioRef.current) {
      audioRef.current.pause();
      setPlayingId(null);
      return;
    }
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/community/contributions/${id}/audio`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || "Audio unavailable");
      }
      const binary = atob(data.audioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], {
        type: data.audioMimeType || "audio/webm",
      });
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => setPlayingId(null);
      audio.onerror = () => setPlayingId(null);
      void audio.play();
      setPlayingId(id);
    } catch {
      toast.error("Unable to play voice clip.");
    }
  };

  const handleVote = async (
    id: string,
    vote: "accurate" | "needs_fix"
  ) => {
    if (submittingId) return;
    setSubmittingId(id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Sign-in session expired.");
      const res = await fetch(`/api/community/contributions/${id}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ vote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Review failed.");
      setQueue((prev) => prev.filter((item) => item.id !== id));
      onReviewed?.();
      if (data.tokensAwarded > 0) {
        toast.success(
          `Review recorded (+${Number(data.tokensAwarded).toLocaleString()} bonus tokens)`
        );
      } else {
        toast.success("Peer review vote recorded");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit vote.");
    } finally {
      setSubmittingId(null);
    }
  };

  if (!user) {
    return (
      <div className="mt-5 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-6 text-center">
        <p className="text-xs text-[#4E5668] dark:text-[#9CA5B8]">
          Sign in to review peer dialect submissions (+750 bonus tokens per
          review, up to 12/day). Self-voting and duplicate votes are blocked.
        </p>
        <Button
          type="button"
          variant="accent"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="mt-4"
        >
          <LogIn className="h-4 w-4" />
          <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {["All", "Standard Fula", "Susu", "Maninka", "Krio", "French"].map(
            (lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguageFilter(lang)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                  languageFilter === lang
                    ? "bg-[#2836D8] text-white"
                    : "border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] text-[#4E5668] dark:text-[#9CA5B8]"
                )}
              >
                {lang === "All" ? t("All", "Tous") : lang}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => void loadQueue()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-lg border border-[#CDD3E0] dark:border-white/10 px-2.5 py-1 text-xs text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] cursor-pointer"
        >
          <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
          <span>{t("Refresh", "Actualiser")}</span>
        </button>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-[#6B7280]">
          {t("Loading anonymized peer review queue...", "Chargement de la file de relecture...")}
        </div>
      ) : queue.length === 0 ? (
        <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-6 text-center text-xs text-[#4E5668] dark:text-[#9CA5B8]">
          {t(
            "All available entries in this filter have already been reviewed by you. Check back soon or submit a new phrase.",
            "Toutes les entrées de ce filtre ont déjà été relues par vous."
          )}
        </div>
      ) : (
        <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
          {queue.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  <span>
                    {item.language} · {item.status}
                  </span>
                  {item.expertSignedBy && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      · <Award className="h-3 w-3" /> {t("Expert signed", "Validé expert")}
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums">
                  {item.upvotesCount} {t("accurate", "exact")} · {item.flagsCount}{" "}
                  {t("flagged", "signalé")}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                  Source: {item.sourceText}
                </p>
                <p className="text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  Native: {item.correctedText}
                </p>
                {item.contextNotes && (
                  <p className="text-[11px] italic text-[#4E5668] dark:text-[#9CA5B8]">
                    Note: {item.contextNotes}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div>
                  {item.hasAudio && (
                    <button
                      type="button"
                      onClick={() => void handlePlayAudio(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#CDD3E0] dark:border-white/10 px-2.5 py-1 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8] dark:hover:bg-white/10 cursor-pointer"
                    >
                      {playingId === item.id ? (
                        <>
                          <Pause className="h-3 w-3" />
                          <span>Pause Clip</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3" />
                          <span>Listen Clip</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submittingId === item.id}
                    onClick={() => void handleVote(item.id, "needs_fix")}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    <Flag className="h-3 w-3" />
                    <span>Needs Fix</span>
                  </button>
                  <button
                    type="button"
                    disabled={submittingId === item.id}
                    onClick={() => void handleVote(item.id, "accurate")}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                    <span>Accurate (+750)</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CommunityCoveragePane({
  summary,
}: {
  summary: CoverageSummaryData | null;
}) {
  if (!summary) {
    return (
      <div className="mt-5 py-10 text-center text-xs text-[#6B7280]">
        Loading community coverage metrics...
      </div>
    );
  }

  const rowMap = new Map(summary.byLanguage.map((r) => [r.language, r]));
  const languagesToShow = Array.from(
    new Set([...TARGET_LANGUAGES, ...summary.byLanguage.map((r) => r.language)])
  );

  return (
    <div className="mt-5 space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-3.5">
          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
            Total Entries
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
            {summary.totalCount.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-3.5">
          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
            Voice Clips
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
            {summary.totalAudioCount.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-3.5">
          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
            Peer Votes
          </p>
          <p className="mt-1 font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {(summary.totalReviewVotes ?? 0).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
            Regional Dialect Dataset Coverage
          </span>
          <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
            Target Milestone: 50 verified / language
          </span>
        </div>

        <div className="space-y-3">
          {languagesToShow.map((lang) => {
            const row = rowMap.get(lang);
            const count = row?.totalCount ?? 0;
            const audio = row?.audioCount ?? 0;
            const approved = row?.approvedCount ?? 0;
            const pct = Math.min(100, Math.round((count / 50) * 100));
            return (
              <div key={lang} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    {lang}
                  </span>
                  <span className="font-mono text-[11px] text-[#4E5668] dark:text-[#9CA5B8] tabular-nums">
                    {count} phrases · {audio} audio · {approved} peer-approved
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3F4F8] dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#2836D8] dark:bg-[#5B76FF] transition-all"
                    style={{ width: `${Math.max(count > 0 ? 4 : 0, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
