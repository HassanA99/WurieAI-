import * as React from "react";
import {
  CheckCircle2,
  Loader2,
  LogIn,
  Mic,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import {
  CommunityCoveragePane,
  CommunityPeerReviewPane,
  type CoverageSummaryData,
} from "@/src/components/CommunityDialectPanel";
import { cn } from "@/src/lib/utils";

const CONTRIB_LANGUAGES = [
  "Standard Fula",
  "Susu",
  "Maninka",
  "Krio",
  "French",
  "English",
  "Code-Switched",
] as const;

const LEGACY_FULA_SET = new Set([
  "fula",
  "pular",
  "pulaar",
  "fulfulde",
  "pular (guinea)",
  "pulaar (senegal)",
  "fulfulde (mali / burkina)",
  "fulfulde (nigeria / cameroon)",
  "standard fula",
]);

function normalizeContribLang(raw?: string): string {
  const val = (raw || "").trim();
  if (LEGACY_FULA_SET.has(val.toLowerCase())) return "Standard Fula";
  if (val && CONTRIB_LANGUAGES.includes(val as (typeof CONTRIB_LANGUAGES)[number])) {
    return val;
  }
  return "Standard Fula";
}

export interface DialectContributionResponse {
  tokensAwarded: number;
  dailyRewardCapReached: boolean;
  quota?: {
    monthlyQuotaTokens: number;
    monthlyTokensUsed: number;
    remainingTokens: number;
  };
}

interface DialectContributeModalProps {
  open: boolean;
  onClose: () => void;
  initialLanguage?: string;
  initialSourceText?: string;
  initialCorrectedText?: string;
  onSuccess?: (res: DialectContributionResponse) => void;
}

export function DialectContributeModal({
  open,
  onClose,
  initialLanguage = "Standard Fula",
  initialSourceText = "",
  initialCorrectedText = "",
  onSuccess,
}: DialectContributeModalProps) {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const { t } = useLanguage();
  const [language, setLanguage] = React.useState<string>(() =>
    normalizeContribLang(initialLanguage)
  );
  const [sourceText, setSourceText] = React.useState(initialSourceText);
  const [correctedText, setCorrectedText] = React.useState(initialCorrectedText);
  const [contextNotes, setContextNotes] = React.useState("");

  const [isRecording, setIsRecording] = React.useState(false);
  const [audioBase64, setAudioBase64] = React.useState<string | null>(null);
  const [audioMimeType, setAudioMimeType] = React.useState<string | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = React.useState<string | null>(
    null
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [earnedBanner, setEarnedBanner] = React.useState<{
    tokensAwarded: number;
    capped: boolean;
  } | null>(null);
  const [modalTab, setModalTab] = React.useState<
    "test" | "submit" | "review" | "coverage"
  >("test");
  const [coverageSummary, setCoverageSummary] =
    React.useState<CoverageSummaryData | null>(null);

  // Standard Fula Studio tester state
  const [testInput, setTestInput] = React.useState(initialSourceText || "");
  const [testingFula, setTestingFula] = React.useState(false);
  const [testResult, setTestResult] = React.useState<{
    latin: string;
    adlam: string;
    orthographyNotes: string[];
    glossaryMatchesUsed: number;
    latencyMs: number;
  } | null>(null);

  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setLanguage(normalizeContribLang(initialLanguage));
    setSourceText(initialSourceText);
    setCorrectedText(initialCorrectedText);
    if (initialSourceText) {
      setTestInput(initialSourceText);
      setModalTab("submit");
    } else {
      setModalTab("test");
    }
    setContextNotes("");
    setEarnedBanner(null);
  }, [open, initialLanguage, initialSourceText, initialCorrectedText]);

  const loadCoverageSummary = React.useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (user) {
        const token = await getFreshToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch("/api/community/contributions", { headers });
      if (!res.ok) return;
      const data = await res.json();
      setCoverageSummary(data as CoverageSummaryData);
    } catch {
      // ignore offline
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    if (!open) return;
    void loadCoverageSummary();
  }, [open, loadCoverageSummary]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  if (!open) return null;

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsRecording(false);
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone recording is unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        if (blob.size < 200) return;
        if (blob.size > 1_000_000) {
          toast.error("Voice clip exceeds 1 MB. Keep clips under 20 seconds.");
          return;
        }
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        const url = URL.createObjectURL(blob);
        setAudioPreviewUrl(url);
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          const base64 = dataUrl.split(",")[1] || "";
          setAudioBase64(base64);
          setAudioMimeType(mime);
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      timerRef.current = window.setTimeout(() => {
        stopRecording();
      }, 20_000);
    } catch {
      toast.error("Please allow microphone access to attach a native voice clip.");
    }
  };

  const clearAudio = () => {
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl(null);
    setAudioBase64(null);
    setAudioMimeType(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!sourceText.trim() || !correctedText.trim()) {
      toast.error("Please enter both the source phrase and native translation.");
      return;
    }
    setSubmitting(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Sign-in session expired.");
      const res = await fetch("/api/community/contributions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          language,
          sourceText: sourceText.trim(),
          correctedText: correctedText.trim(),
          contextNotes: contextNotes.trim(),
          audioBase64: audioBase64 || undefined,
          audioMimeType: audioMimeType || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to save contribution.");
      }

      setEarnedBanner({
        tokensAwarded: Number(data.tokensAwarded ?? 0),
        capped: Boolean(data.dailyRewardCapReached),
      });
      void loadCoverageSummary();
      onSuccess?.(data as DialectContributionResponse);
      if (data.tokensAwarded > 0) {
        toast.success(
          `+${Number(data.tokensAwarded).toLocaleString()} bonus quota tokens added!`
        );
      } else {
        toast.success("Dialect contribution saved to Wuuri Community Flywheel.");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to submit contribution."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunFulaTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = testInput.trim();
    if (clean.length < 2) {
      toast.error(
        t(
          "Enter at least 2 characters to test.",
          "Entrez au moins 2 caractères."
        )
      );
      return;
    }
    setTestingFula(true);
    try {
      const res = await fetch("/api/studio/fula-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceText: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Standard Fula test failed.");
      setTestResult(data.result);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to run Standard Fula check."
      );
    } finally {
      setTestingFula(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Standard Fula Studio", "Studio Fula standard")}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#CDD3E0] dark:border-white/12 bg-[#FFFFFF] dark:bg-[#11131A] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-medium text-[#2836D8] dark:text-[#5B76FF]">
              {t("Standard Fula Studio · Pan-African Orthography", "Studio Fula standard · Orthographe harmonisée")}
            </p>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              {t("Test, Improve & Earn Credits", "Tester, corriger et gagner des crédits")}
            </h2>
            <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              {t(
                "Compare Latin (ɓ ɗ ƴ ŋ) and Adlam (𞤀𞤣𞤤𞤢𞤥) side by side, submit natural phrasings, and verify peer clips.",
                "Comparez Latin (ɓ ɗ ƴ ŋ) et Adlam (𞤀𞤣𞤤𞤢𞤥) côte à côte, proposez des tournures naturelles et validez les clips."
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Standard Fula Studio"
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F3F4F8] dark:hover:bg-white/10 hover:text-[#0F1420] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#F3F4F8]/70 dark:bg-white/5 p-1">
          {(
            [
              { id: "test", label: t("Test & Compare", "Tester") },
              { id: "submit", label: t("Submit Phrase", "Contribuer") },
              { id: "review", label: t("Peer Review", "Relecture") },
              { id: "coverage", label: t("Coverage", "Couverture") },
            ] as const
          ).map((tItem) => (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setModalTab(tItem.id)}
              className={cn(
                "rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer",
                modalTab === tItem.id
                  ? "bg-white dark:bg-[#090A0E] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                  : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-white"
              )}
            >
              {tItem.label}
            </button>
          ))}
        </div>

        {modalTab === "test" ? (
          <div className="mt-5 space-y-4">
            <form onSubmit={handleRunFulaTest} className="space-y-3">
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {t(
                  "Enter an English or French phrase to render in Standard Fula",
                  "Saisissez une phrase en français ou anglais à traduire en Fula standard"
                )}
              </label>
              <textarea
                rows={3}
                value={testInput}
                onChange={(e) => setTestInput(e.target.value)}
                placeholder={t(
                  "e.g., Welcome to our clinic. Please show your registration card at the desk.",
                  "Ex: Bienvenue au centre de santé. Présentez votre carte à l'accueil."
                )}
                className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                  {t(
                    "Uses unified Standard Fula orthography (ɓ ɗ ƴ ŋ) + Adlam",
                    "Utilise l'orthographe unifiée Fula (ɓ ɗ ƴ ŋ) + Adlam"
                  )}
                </span>
                <Button type="submit" variant="accent" size="sm" disabled={testingFula}>
                  {testingFula ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{t("Rendering...", "Génération...")}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{t("Compare Latin & Adlam", "Comparer Latin & Adlam")}</span>
                    </>
                  )}
                </Button>
              </div>
            </form>

            {testResult && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-3.5">
                    <p className="text-[11px] font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                      Standard Fula · Latin (ɓ ɗ ƴ ŋ)
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]">
                      {testResult.latin}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-3.5">
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      Adlam · 𞤀𞤣𞤤𞤢𞤥
                    </p>
                    <p
                      dir="rtl"
                      className="mt-2 font-adlam text-base leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]"
                    >
                      {testResult.adlam}
                    </p>
                  </div>
                </div>

                {testResult.orthographyNotes.length > 0 && (
                  <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 p-3 text-xs text-[#4E5668] dark:text-[#9CA5B8] space-y-1">
                    <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                      {t("Orthography & Harmony Notes", "Notes orthographiques")}
                    </p>
                    {testResult.orthographyNotes.map((n, idx) => (
                      <p key={idx}>· {n}</p>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                  <span className="font-mono tabular-nums">
                    {testResult.latencyMs} ms · {testResult.glossaryMatchesUsed}{" "}
                    {t("verified examples matched", "exemples vérifiés utilisés")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setLanguage("Standard Fula");
                      setSourceText(testInput.trim());
                      setCorrectedText(testResult.latin);
                      setModalTab("submit");
                    }}
                    className="font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline cursor-pointer"
                  >
                    {t(
                      "Use in Submit Phrase →",
                      "Améliorer & soumettre (+2 500) →"
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : modalTab === "review" ? (
          <CommunityPeerReviewPane
            onReviewed={() => {
              void loadCoverageSummary();
              onSuccess?.({
                tokensAwarded: 750,
                dailyRewardCapReached: false,
              });
            }}
          />
        ) : modalTab === "coverage" ? (
          <CommunityCoveragePane summary={coverageSummary} />
        ) : (
          <>
            <div className="mt-4 rounded-xl border border-emerald-600/25 bg-emerald-600/8 px-3.5 py-2.5 text-xs text-[#1E2538] dark:text-[#E5E7EB]">
              <strong className="font-semibold text-emerald-700 dark:text-emerald-400">
                +2,500 tokens
              </strong>{" "}
              per verified translation ·{" "}
              <strong className="font-semibold text-emerald-700 dark:text-emerald-400">
                +5,000 tokens
              </strong>{" "}
              with a native voice clip (up to 5/day)
            </div>

            {earnedBanner ? (
          <div className="mt-5 rounded-2xl border border-emerald-600/30 bg-emerald-600/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600 dark:text-emerald-400" />
            <h3 className="mt-2 font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              {earnedBanner.tokensAwarded > 0
                ? `+${earnedBanner.tokensAwarded.toLocaleString()} Bonus Tokens Credited`
                : "Contribution Saved"}
            </h3>
            <p className="mt-1 text-xs text-[#4E5668] dark:text-[#D5D0C5]">
              {earnedBanner.capped
                ? "Daily reward cap (5/day) reached, and your dialect phrasing is saved to help improve Wuuri."
                : "Your monthly workspace allowance has been topped up right away."}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEarnedBanner(null);
                  clearAudio();
                  setSourceText("");
                  setCorrectedText("");
                  setContextNotes("");
                }}
              >
                Submit Another
              </Button>
              <Button type="button" variant="accent" onClick={onClose}>
                Back to Wuuri
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                Dialect / Language
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {CONTRIB_LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      language === lang
                        ? "border-[#2836D8] bg-[#2836D8] text-white dark:border-[#4F68F6] dark:bg-[#4F68F6]"
                        : "border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] text-[#4E5668] dark:text-[#D5D0C5] hover:border-[#2836D8]/40 dark:hover:border-white/25"
                    )}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="contrib-source"
                className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Original Prompt or Phrase
              </label>
              <textarea
                id="contrib-source"
                rows={2}
                required
                maxLength={1000}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="e.g., How is the morning harvest transport going today?"
                className="mt-1.5 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contrib-corrected"
                className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Natural {language} Phrasing / Correction
              </label>
              <textarea
                id="contrib-corrected"
                rows={3}
                required
                maxLength={1000}
                value={correctedText}
                onChange={(e) => setCorrectedText(e.target.value)}
                placeholder={`Write how a native ${language} speaker naturally says this...`}
                className="mt-1.5 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contrib-notes"
                className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Regional / Tone Note{" "}
                <span className="font-normal text-[#6B7280]">(optional)</span>
              </label>
              <input
                id="contrib-notes"
                type="text"
                maxLength={400}
                value={contextNotes}
                onChange={(e) => setContextNotes(e.target.value)}
                placeholder="e.g., Respectful morning greeting"
                className="mt-1.5 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    Optional Native Voice Clip (+2,500 extra tokens)
                  </p>
                  <p className="text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                    Record up to 20 seconds reading the natural phrasing aloud
                  </p>
                </div>

                {!audioPreviewUrl ? (
                  <button
                    type="button"
                    onClick={isRecording ? stopRecording : startRecording}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      isRecording
                        ? "bg-[#2836D8] text-white"
                        : "border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#11131A] text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
                    )}
                  >
                    {isRecording ? (
                      <>
                        <Square className="h-3.5 w-3.5" />
                        <span>Stop Recording</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
                        <span>Record Voice</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={clearAudio}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove clip</span>
                  </button>
                )}
              </div>

              {audioPreviewUrl && (
                <audio
                  controls
                  src={audioPreviewUrl}
                  className="mt-3 h-9 w-full"
                />
              )}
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
                    ? "Signing in..."
                    : "Sign in with Google to Earn Tokens"}
                </span>
              </Button>
            ) : (
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={submitting}>
                  {submitting
                    ? "Submitting..."
                    : audioBase64
                    ? "Submit Voice + Translation (+5,000)"
                    : "Submit Translation (+2,500)"}
                </Button>
              </div>
            )}
          </form>
        )}
          </>
        )}
      </div>
    </div>
  );
}
