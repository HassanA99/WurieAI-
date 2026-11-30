import * as React from "react";
import {
  CheckCircle2,
  Coins,
  Globe2,
  LogIn,
  Mic,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

const CONTRIB_LANGUAGES = [
  "Pular",
  "Susu",
  "Maninka",
  "Krio",
  "French",
  "English",
  "Code-Switched",
] as const;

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
  initialLanguage = "Pular",
  initialSourceText = "",
  initialCorrectedText = "",
  onSuccess,
}: DialectContributeModalProps) {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [language, setLanguage] = React.useState<string>(() =>
    CONTRIB_LANGUAGES.includes(
      initialLanguage as (typeof CONTRIB_LANGUAGES)[number]
    )
      ? initialLanguage
      : "Pular"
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

  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setLanguage(
      CONTRIB_LANGUAGES.includes(
        initialLanguage as (typeof CONTRIB_LANGUAGES)[number]
      )
        ? initialLanguage
        : "Pular"
    );
    setSourceText(initialSourceText);
    setCorrectedText(initialCorrectedText);
    setContextNotes("");
    setEarnedBanner(null);
  }, [open, initialLanguage, initialSourceText, initialCorrectedText]);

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Speak & Earn Credits"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-white/12 bg-white dark:bg-[#121218] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#45148E]/10 text-[#45148E] dark:bg-violet-500/15 dark:text-violet-400">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                Speak & Earn Credits
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Improve African language accuracy & unlock free Wuuri quota tokens
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialect modal"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/10 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2.5 text-xs">
          <Coins className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span className="text-zinc-700 dark:text-zinc-200">
            <strong>+2,500 tokens</strong> per verified translation ·{" "}
            <strong>+5,000 tokens</strong> with a native voice clip (up to 5/day)
          </span>
        </div>

        {earnedBanner ? (
          <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
            <h3 className="mt-2 text-base font-semibold text-zinc-950 dark:text-white">
              {earnedBanner.tokensAwarded > 0
                ? `+${earnedBanner.tokensAwarded.toLocaleString()} Bonus Tokens Credited`
                : "Contribution Saved"}
            </h3>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
              {earnedBanner.capped
                ? "Daily reward cap (5/day) reached, but your dialect phrasing is saved to help improve Wuuri."
                : "Your monthly Wuuri API & workspace quota has been topped up immediately."}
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
              <Button type="button" onClick={onClose}>
                Back to Wuuri
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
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
                        ? "border-[#45148E] bg-[#45148E] text-white"
                        : "border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#191920] text-zinc-700 dark:text-zinc-300 hover:border-zinc-300 dark:hover:border-white/20"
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
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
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
                className="mt-1.5 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-3 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contrib-corrected"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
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
                className="mt-1.5 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-3 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contrib-notes"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Regional / Tone Note{" "}
                <span className="font-normal text-zinc-400">(optional)</span>
              </label>
              <input
                id="contrib-notes"
                type="text"
                maxLength={400}
                value={contextNotes}
                onChange={(e) => setContextNotes(e.target.value)}
                placeholder="e.g., Fouta Djallon respectful greeting"
                className="mt-1.5 w-full rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] px-3 py-2 text-xs text-zinc-950 dark:text-white focus:border-[#45148E] focus:outline-none"
              />
            </div>

            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                    Optional Native Voice Clip (+2,500 extra tokens)
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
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
                        ? "bg-rose-500 text-white"
                        : "border border-zinc-300 dark:border-white/15 bg-white dark:bg-[#191920] text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/10"
                    )}
                  >
                    {isRecording ? (
                      <>
                        <Square className="h-3.5 w-3.5" />
                        <span>Stop Recording</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-[#45148E] dark:text-violet-400" />
                        <span>Record Voice</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={clearAudio}
                    className="inline-flex items-center gap-1 text-xs text-rose-500 hover:underline cursor-pointer"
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
                <Button type="submit" disabled={submitting}>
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
      </div>
    </div>
  );
}
