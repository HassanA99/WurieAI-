import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Copy, Pause, Play } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";
import wuuriDeskWorkImg from "@/src/assets/images/wuuri_desk_work_1796866670617.jpg";
import wuuriMobileNotesImg from "@/src/assets/images/wuuri_mobile_notes_1796866669509.jpg";
import {
  DOCUMENT_SAMPLES,
  EASE_OUT,
  FREE_PRINCIPLES,
  VOICE_PREVIEWS,
  type WorkbenchTab,
} from "./homeData";

export function BentoShowcaseSection() {
  const { uiLang, t } = useLanguage();
  const [deskPhotoFailed, setDeskPhotoFailed] = React.useState(false);
  const [mobilePhotoFailed, setMobilePhotoFailed] = React.useState(false);

  // Unified interactive workbench state inside the 7-column bento panel
  const [tab, setTab] = React.useState<WorkbenchTab>("speech");
  const [voiceIndex, setVoiceIndex] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = React.useState(false);
  const [playbackSeconds, setPlaybackSeconds] = React.useState(0);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const [scriptSource, setScriptSource] = React.useState(
    "Hoore ndam ɗam yahi ka danda maayo, kaydi ndii tabitinaama."
  );
  const [targetScript, setTargetScript] = React.useState<
    "Adlam" | "N'Ko" | "Latin"
  >("Adlam");
  const [translitResult, setTranslitResult] = React.useState<string>(
    "𞤖𞤮𞥅𞤪𞤫 𞤲'𞤣𞤢𞤥 𞤯𞤢𞤥 𞤴𞤢𞤸𞤭 𞤳𞤢 𞤣𞤢𞤲𞤣𞤢 𞤥𞤢𞥅𞤴𞤮⹁ 𞤳𞤢𞤴𞤣𞤭 𞤲'𞤣𞤭𞥅 𞤼𞤢𞤦𞤭𞤼𞤭𞤲𞤢𞥅𞤥𞤢."
  );
  const [translating, setTranslating] = React.useState(false);
  const [copiedScript, setCopiedScript] = React.useState(false);

  const [docIndex, setDocIndex] = React.useState(0);
  const [docViewMode, setDocViewMode] = React.useState<
    "summary" | "actions" | "raw"
  >("summary");
  const [checkedActions, setCheckedActions] = React.useState<
    Record<string, boolean>
  >({});

  const currentVoice = VOICE_PREVIEWS[voiceIndex] || VOICE_PREVIEWS[0];
  const currentDoc = DOCUMENT_SAMPLES[docIndex] || DOCUMENT_SAMPLES[0];

  React.useEffect(() => {
    let interval: number | undefined;
    if (isPlaying) {
      interval = window.setInterval(() => {
        setPlaybackSeconds((prev) => {
          if (prev >= currentVoice.durationSeconds) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      setPlaybackSeconds(0);
    }
    return () => {
      if (interval) window.clearInterval(interval);
    };
  }, [isPlaying, currentVoice.durationSeconds]);

  const handleToggleAudio = async () => {
    if (isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsPlaying(false);
      return;
    }

    setIsLoadingAudio(true);
    try {
      const res = await fetch("/api/v1/audio/speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: currentVoice.spokenText,
          language: "English",
        }),
      });
      const data = await res.json();
      if (res.ok && data.base64Wav) {
        const audio = new Audio(`data:audio/wav;base64,${data.base64Wav}`);
        audioRef.current = audio;
        audio.onended = () => {
          setIsPlaying(false);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setIsPlaying(false);
          audioRef.current = null;
        };
        await audio.play();
        setIsPlaying(true);
      } else {
        setIsPlaying(true);
      }
    } catch {
      setIsPlaying(true);
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const handleConvertScript = async (e: React.FormEvent) => {
    e.preventDefault();
    if (translating || !scriptSource.trim()) return;
    setTranslating(true);
    try {
      const res = await fetch("/api/v1/scripts/transliterate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: scriptSource.trim(),
          targetScript,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Conversion failed");
      setTranslitResult(data.transliteratedText || scriptSource);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to convert script right now."
      );
    } finally {
      setTranslating(false);
    }
  };

  const spokenWords = currentVoice.spokenText.split(" ");
  const highlightedWordCount = isPlaying
    ? Math.min(
        spokenWords.length,
        Math.max(
          2,
          Math.ceil(
            ((playbackSeconds + 1) /
              Math.max(1, currentVoice.durationSeconds)) *
              spokenWords.length
          )
        )
      )
    : spokenWords.length;

  return (
    <section className="border-b border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#0D0F16]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              {t("Unified Architecture · Everyday Craft", "Architecture unifiée · Usage quotidien")}
            </p>
            <h2 className="mt-2 text-balance font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-4xl">
              {t(
                "Built for messy desks, Standard Fula fidelity, and local grounding.",
                "Conçu pour vos dossiers réels, le Fula standard et les réalités locales."
              )}
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
            {t(
              "Keep tasks, scans, Local Truth packs, and Vetted Pros inside one collapsible Workspace Drawer instead of bouncing across disconnected apps.",
              "Gardez tâches, scans, références locales et experts vérifiés dans un seul tiroir latéral."
            )}
          </p>
        </div>

        {/* Row 1: Editorial Desk Photo (7 cols) + 3 Numbered Principles (5 cols) */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <figure className="relative overflow-hidden rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#0F1420] lg:col-span-7 min-h-[340px] sm:min-h-[420px]">
            {!deskPhotoFailed ? (
              <img
                src={wuuriDeskWorkImg}
                alt="Person working at a sunlit wooden desk with laptop, receipts, and notebook"
                referrerPolicy="no-referrer"
                onError={() => setDeskPhotoFailed(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full min-h-[340px] w-full items-center justify-center bg-[#141720] p-8 text-sm text-[#9CA5B8]">
                {t("Work, Chat, and Files side by side", "Travail, Discussion et Fichiers réunis")}
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0E]/90 via-[#090A0E]/35 to-transparent"
            />
            <figcaption className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-[#F4F6FA]">
              <p className="font-mono text-xs text-[#9BB0FF]">
                {t("One Thread · Work, Chat & Workspace Drawer", "Un seul fil · Travail, Discussion & Tiroir")}
              </p>
              <h3 className="mt-2 font-display text-xl font-semibold sm:text-2xl">
                {t("Drafts, receipts, and code side by side.", "Brouillons, reçus et code côte à côte.")}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#E3E6EE]">
                {t(
                  "Attach a scan directly in chat, extract structured JSON into the Workspace Drawer, verify country rules, or escalate to a pro without losing your place.",
                  "Joignez un scan en discussion, extrayez le JSON dans le tiroir latéral, vérifiez les règles du pays ou transférez vers un expert."
                )}
              </p>
            </figcaption>
          </figure>

          <div className="flex flex-col justify-between rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-6 sm:p-8 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                {t("Why Wuuri Works This Way", "Pourquoi Wuuri fonctionne ainsi")}
              </p>
              <div className="mt-4 divide-y divide-[#E3E6EE] dark:divide-white/10">
                {FREE_PRINCIPLES.map((item) => (
                  <div key={item.num} className="py-5 first:pt-2 last:pb-2">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#2836D8] dark:text-[#5B76FF]">
                        {item.num}.
                      </span>
                      <h3 className="font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        {uiLang === "fr" ? item.titleFr : item.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 pl-7 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      {uiLang === "fr" ? item.bodyFr : item.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#E3E6EE] dark:border-white/10 pt-4 text-xs">
              <span className="text-[#6B7280] dark:text-[#7B8498]">
                {t("Remove sponsors anytime with Orange Money", "Supprimez les sponsors via Orange Money")}
              </span>
              <Link
                to="/upgrade"
                className="inline-flex items-center gap-1 font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline whitespace-nowrap shrink-0"
              >
                <span>{t("View upgrades", "Voir les forfaits")}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Row 2: Voice Mobile Photo (5 cols) + Interactive Workbench (7 cols) */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <figure className="relative overflow-hidden rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#0F1420] lg:col-span-5 min-h-[340px] sm:min-h-[420px]">
            {!mobilePhotoFailed ? (
              <img
                src={wuuriMobileNotesImg}
                alt="Hands holding a smartphone displaying voice waveform beside a paper notebook"
                referrerPolicy="no-referrer"
                onError={() => setMobilePhotoFailed(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full min-h-[340px] w-full items-center justify-center bg-[#141720] p-8 text-sm text-[#9CA5B8]">
                {t("Speak naturally on the move", "Parlez naturellement sur le terrain")}
              </div>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0E]/90 via-[#090A0E]/35 to-transparent"
            />
            <figcaption className="absolute inset-x-0 bottom-0 p-6 sm:p-7 text-[#F4F6FA]">
              <p className="font-mono text-xs text-[#9BB0FF]">
                Standard Fula · Susu · Maninka · Français · English
              </p>
              <h3 className="mt-2 font-display text-xl font-semibold">
                {t("Harmonized Standard Fula & clean scripts.", "Fula standard harmonisé et écritures soignées.")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E3E6EE]">
                {t(
                  "Dictate voice notes, keep harmonized Standard Fula (ɓ ɗ ƴ ŋ) consistent across Latin and Adlam or N'Ko, and queue offline when signal drops.",
                  "Dictez des notes vocales, gardez un Fula standard cohérent (ɓ ɗ ƴ ŋ) en Latin, Adlam ou N'Ko, même hors ligne."
                )}
              </p>
            </figcaption>
          </figure>

          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] lg:col-span-7">
            {/* Workbench Header & Segmented Switch */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 px-6 py-4">
              <div>
                <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  {t("Live Workbench", "Atelier en direct")}
                </p>
                <p className="text-sm font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  {t(
                    "Test real speech, scripts, and file parsing right here.",
                    "Testez la voix, les écritures et l'analyse de fichiers ici."
                  )}
                </p>
              </div>

              <div className="inline-flex items-center gap-1 rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5">
                {(
                  [
                    { id: "speech", label: t("Voice", "Voix") },
                    { id: "scripts", label: t("Scripts", "Écritures") },
                    { id: "documents", label: t("Files & JSON", "Fichiers & JSON") },
                  ] as const
                ).map((itemTab) => (
                  <button
                    key={itemTab.id}
                    type="button"
                    onClick={() => setTab(itemTab.id)}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                      tab === itemTab.id
                        ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                        : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                    )}
                  >
                    {itemTab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Workbench Content */}
            <div className="flex flex-1 flex-col justify-between p-6">
              <AnimatePresence mode="wait">
                {tab === "speech" && (
                  <motion.div
                    key="wb-speech"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="flex flex-1 flex-col justify-between space-y-5"
                  >
                    <div className="flex flex-wrap gap-1.5">
                      {VOICE_PREVIEWS.map((vp, idx) => (
                        <button
                          key={vp.id}
                          type="button"
                          onClick={() => {
                            if (audioRef.current) {
                              audioRef.current.pause();
                              audioRef.current = null;
                            }
                            setIsPlaying(false);
                            setVoiceIndex(idx);
                          }}
                          className={cn(
                            "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                            voiceIndex === idx
                              ? "border-[#2836D8] bg-[#2836D8]/10 text-[#2836D8] dark:border-[#5B76FF] dark:bg-[#5B76FF]/15 dark:text-[#5B76FF]"
                              : "border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#090A0E] text-[#4E5668] dark:text-[#9CA5B8]"
                          )}
                        >
                          {vp.title}
                        </button>
                      ))}
                    </div>

                    <div className="border-y border-[#E3E6EE] dark:border-white/10 py-4 space-y-4">
                      <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#7B8498]">
                        <span>
                          {currentVoice.language} · {currentVoice.context}
                        </span>
                        <span className="font-mono tabular-nums text-[#2836D8] dark:text-[#5B76FF]">
                          {isPlaying ? "Speaking" : "Ready"} ·{" "}
                          {currentVoice.duration}
                        </span>
                      </div>

                      <p className="font-display text-base sm:text-lg font-medium leading-relaxed">
                        “
                        {spokenWords.map((word, wIdx) => (
                          <span
                            key={`${currentVoice.id}-${wIdx}`}
                            className={cn(
                              "transition-colors duration-200",
                              wIdx < highlightedWordCount
                                ? "text-[#0F1420] dark:text-[#F4F6FA]"
                                : "text-[#CDD3E0] dark:text-white/20"
                            )}
                          >
                            {word}
                            {wIdx < spokenWords.length - 1 ? " " : ""}
                          </span>
                        ))}
                        ”
                      </p>

                      <div className="flex h-8 items-center gap-1">
                        {[
                          34, 68, 52, 90, 60, 28, 84, 98, 66, 42, 76, 56, 94,
                          46, 78, 40, 62, 32, 72, 50, 86, 44, 64, 36,
                        ].map((h, i) => (
                          <motion.span
                            key={i}
                            animate={
                              isPlaying
                                ? {
                                    scaleY: [
                                      0.24,
                                      h / 100,
                                      0.2,
                                      (h * 0.78) / 100,
                                      0.24,
                                    ],
                                  }
                                : { scaleY: 0.22 }
                            }
                            transition={
                              isPlaying
                                ? {
                                    duration: 0.62 + (i % 5) * 0.12,
                                    repeat: Infinity,
                                    ease: "easeInOut",
                                    delay: (i % 6) * 0.04,
                                  }
                                : { duration: 0.2 }
                            }
                            className={cn(
                              "h-full flex-1 rounded-full origin-center transition-colors",
                              isPlaying
                                ? i % 3 === 0
                                  ? "bg-[#2836D8] dark:bg-[#5B76FF]"
                                  : "bg-[#4E5668] dark:bg-white/60"
                                : "bg-[#E3E6EE] dark:bg-white/15"
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Button
                        type="button"
                        variant="accent"
                        size="sm"
                        onClick={handleToggleAudio}
                        disabled={isLoadingAudio}
                        className="h-9 px-4 text-xs"
                      >
                        {isLoadingAudio ? (
                          <span>Preparing voice...</span>
                        ) : isPlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>Listen to Sample</span>
                          </>
                        )}
                      </Button>

                      <Link
                        to="/wuuri"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline whitespace-nowrap"
                      >
                        <span>Start voice chat</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                )}

                {tab === "scripts" && (
                  <motion.div
                    key="wb-scripts"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="flex flex-1 flex-col justify-between space-y-4"
                  >
                    <form onSubmit={handleConvertScript} className="space-y-3">
                      <textarea
                        rows={2}
                        value={scriptSource}
                        onChange={(e) => setScriptSource(e.target.value)}
                        aria-label="Source text for script conversion"
                        className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-3 text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(["Adlam", "N'Ko", "Latin"] as const).map((sc) => (
                            <button
                              key={sc}
                              type="button"
                              onClick={() => setTargetScript(sc)}
                              className={cn(
                                "rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
                                targetScript === sc
                                  ? "border-[#2836D8] bg-[#2836D8] text-white dark:border-[#4F68F6] dark:bg-[#4F68F6]"
                                  : "border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-transparent text-[#4E5668] dark:text-[#9CA5B8]"
                              )}
                            >
                              {sc === "Adlam"
                                ? "Adlam · 𞤀𞤣𞤤𞤢𞤥"
                                : sc === "N'Ko"
                                ? "N'Ko · ߒߞߏ"
                                : "Latin"}
                            </button>
                          ))}
                        </div>

                        <Button
                          type="submit"
                          size="sm"
                          variant="accent"
                          disabled={translating}
                          className="h-9 px-4 text-xs whitespace-nowrap"
                        >
                          {translating ? "Converting..." : "Convert"}
                        </Button>
                      </div>
                    </form>

                    <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#2836D8] dark:text-[#5B76FF]">
                          {targetScript} Output
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(translitResult);
                            setCopiedScript(true);
                            toast.success("Copied script");
                            setTimeout(() => setCopiedScript(false), 1600);
                          }}
                          className="inline-flex items-center gap-1 text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
                        >
                          {copiedScript ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedScript ? "Copied" : "Copy"}</span>
                        </button>
                      </div>
                      <p
                        dir={targetScript === "Latin" ? "ltr" : "rtl"}
                        className={cn(
                          "mt-2 text-lg sm:text-xl font-medium leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]",
                          targetScript === "Adlam"
                            ? "font-adlam"
                            : targetScript === "N'Ko"
                            ? "font-nko"
                            : ""
                        )}
                      >
                        {translitResult}
                      </p>
                    </div>
                  </motion.div>
                )}

                {tab === "documents" && (
                  <motion.div
                    key="wb-docs"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: EASE_OUT }}
                    className="flex flex-1 flex-col justify-between space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {DOCUMENT_SAMPLES.map((doc, idx) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => setDocIndex(idx)}
                            className={cn(
                              "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                              docIndex === idx
                                ? "border-[#2836D8] bg-[#2836D8]/10 text-[#2836D8] dark:border-[#5B76FF] dark:bg-[#5B76FF]/15 dark:text-[#5B76FF]"
                                : "border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#090A0E] text-[#4E5668] dark:text-[#9CA5B8]"
                            )}
                          >
                            {doc.name}
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5 text-[11px]">
                        {(["summary", "actions", "raw"] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setDocViewMode(mode)}
                            className={cn(
                              "rounded-md px-2.5 py-1 transition-colors cursor-pointer whitespace-nowrap",
                              docViewMode === mode
                                ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] font-semibold shadow-xs"
                                : "text-[#4E5668] dark:text-[#9CA5B8]"
                            )}
                          >
                            {mode === "raw"
                              ? "Original"
                              : mode === "actions"
                              ? "Checklist"
                              : "Summary"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="border-y border-[#E3E6EE] dark:border-white/10 py-4 min-h-[150px]">
                      {docViewMode === "summary" && (
                        <div className="space-y-4">
                          <p className="text-sm leading-relaxed text-[#0F1420] dark:text-[#E5E7EB]">
                            {currentDoc.summary}
                          </p>
                          <div className="grid grid-cols-3 divide-x divide-[#E3E6EE] dark:divide-white/10 pt-2">
                            {currentDoc.keyDetails.map((kd) => (
                              <div key={kd.label} className="px-3 first:pl-0">
                                <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                                  {kd.label}
                                </p>
                                <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#0F1420] dark:text-[#F4F6FA]">
                                  {kd.value}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {docViewMode === "actions" && (
                        <div className="divide-y divide-[#E3E6EE] dark:divide-white/10">
                          {currentDoc.actionItems.map((item, idx) => {
                            const key = `${currentDoc.id}-${idx}`;
                            const checked = !!checkedActions[key];
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setCheckedActions((prev) => ({
                                    ...prev,
                                    [key]: !prev[key],
                                  }))
                                }
                                className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-xs cursor-pointer"
                              >
                                <span className="flex items-center gap-2.5">
                                  <span
                                    className={cn(
                                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold",
                                      checked
                                        ? "border-[#2836D8] bg-[#2836D8] text-white"
                                        : "border-[#CDD3E0] dark:border-white/25"
                                    )}
                                  >
                                    {checked ? "✓" : ""}
                                  </span>
                                  <span
                                    className={
                                      checked
                                        ? "line-through text-[#6B7280]"
                                        : "text-[#0F1420] dark:text-[#F4F6FA]"
                                    }
                                  >
                                    {item}
                                  </span>
                                </span>
                                <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                                  {checked ? "Done" : `0${idx + 1}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {docViewMode === "raw" && (
                        <p className="font-mono text-xs leading-relaxed text-[#0F1420] dark:text-[#E5E7EB]">
                          {currentDoc.sourcePreview}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#6B7280] dark:text-[#7B8498]">
                        Extracts JSON straight into the Workspace Drawer
                      </span>
                      <Link
                        to="/wuuri?tab=doc"
                        className="inline-flex items-center gap-1 font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline whitespace-nowrap"
                      >
                        <span>Open Files &amp; JSON</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
