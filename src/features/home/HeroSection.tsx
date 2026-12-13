import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Archive,
  ArrowRight,
  ArrowUpRight,
  FileJson,
  FileText,
  FolderOpen,
  MessageSquareText,
  Plus,
  Sparkles,
  Volume2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";
import {
  EASE_OUT,
  HERO_QUICK_TASKS,
  type HeroPreviewMode,
  SCRIPT_SAMPLES,
  VOICE_PREVIEWS,
} from "./homeData";

export function HeroSection() {
  const navigate = useNavigate();
  const { uiLang, t } = useLanguage();
  const [heroPrompt, setHeroPrompt] = React.useState("");
  const [launchMode, setLaunchMode] = React.useState<HeroPreviewMode>("work");
  const [heroScriptIdx, setHeroScriptIdx] = React.useState(0);
  const [heroAudioLoading, setHeroAudioLoading] = React.useState(false);

  const currentHeroScript = SCRIPT_SAMPLES[heroScriptIdx] || SCRIPT_SAMPLES[0];

  const handleLaunchHeroPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = heroPrompt.trim();
    const modeParam = launchMode === "work" ? "mode=work&" : "";
    if (!cleaned) {
      navigate(launchMode === "work" ? "/wuuri?mode=work" : "/wuuri");
      return;
    }
    navigate(`/wuuri?run=1&${modeParam}q=${encodeURIComponent(cleaned)}`);
  };

  const handlePlayHeroVoice = async () => {
    if (heroAudioLoading) return;
    setHeroAudioLoading(true);
    try {
      const res = await fetch("/api/v1/audio/speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: VOICE_PREVIEWS[0].spokenText,
          language: "English",
        }),
      });
      const data = await res.json();
      if (res.ok && data.base64Wav) {
        const audio = new Audio(`data:audio/wav;base64,${data.base64Wav}`);
        await audio.play();
      }
    } catch {
      // ignore browser audio restrictions
    } finally {
      setHeroAudioLoading(false);
    }
  };

  return (
    <section className="border-b border-[#E3E6EE] dark:border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Core Proposition + Direct Workspace Launch */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                {t(
                  "Wuuri by WurieAI · Free Work & Chat Workspace",
                  "Wuuri par WurieAI · Espace Travail & Discussion gratuit"
                )}
              </p>

              <h1 className="mt-4 max-w-xl text-balance font-display text-[clamp(2.4rem,4.5vw,3.85rem)] font-semibold tracking-[-0.032em] text-[#0F1420] dark:text-[#F4F6FA] leading-[1.05]">
                {t(
                  "One workspace for work, chat, and files.",
                  "Un seul espace pour travailler, discuter et analyser vos fichiers."
                )}
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-[17px]">
                {t(
                  "Draft clearly, extract structured JSON from scans, ground answers in Local Truth packs or vetted specialists, and write cleanly in French, English, Standard Fula, Susu, and Maninka.",
                  "Rédigez, extrayez vos scans en JSON structuré, appuyez vos réponses sur des références locales ou des experts vérifiés, et échangez en français, anglais, Fula standard, soussou et maninka."
                )}
              </p>

              <form
                onSubmit={handleLaunchHeroPrompt}
                className="mt-7 rounded-2xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] p-2.5 focus-within:border-[#2836D8] dark:focus-within:border-[#5B76FF] transition-colors"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div
                    role="tablist"
                    aria-label={t("Choose Wuuri start mode", "Choisir le mode Wuuri")}
                    className="inline-flex items-center gap-0.5 rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5 self-start sm:self-auto shrink-0"
                  >
                    {(["work", "chat"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={launchMode === m}
                        onClick={() => setLaunchMode(m)}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap",
                          launchMode === m
                            ? "bg-[#22C55E] text-white font-semibold shadow-xs"
                            : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                        )}
                      >
                        {m === "work"
                          ? t("Work", "Travail")
                          : t("Chat", "Discussion")}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={heroPrompt}
                    onChange={(e) => setHeroPrompt(e.target.value)}
                    aria-label={t("Ask Wuuri to handle a task", "Demander une tâche à Wuuri")}
                    placeholder={
                      launchMode === "work"
                        ? t(
                            "Describe a task, audit, or file workflow...",
                            "Décrivez une tâche, un audit ou un dossier..."
                          )
                        : t(
                            "Ask Wuuri anything or paste text...",
                            "Posez une question à Wuuri..."
                          )
                    }
                    className="h-10 flex-1 min-w-0 bg-transparent px-2 text-sm text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] dark:placeholder:text-[#7B8498] focus:outline-none"
                  />

                  <button
                    type="submit"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] px-5 text-xs font-semibold text-white shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{t("Open Wuuri free", "Ouvrir Wuuri gratuit")}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-2 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  {t("Try:", "Essayer :")}
                </span>
                {HERO_QUICK_TASKS.map((task, idx) => (
                  <React.Fragment key={task.label}>
                    {idx > 0 && (
                      <span
                        aria-hidden="true"
                        className="text-[#CDD3E0] dark:text-white/20"
                      >
                        ·
                      </span>
                    )}
                    <Link
                      to={`/wuuri?run=1&${
                        task.mode === "work" ? "mode=work&" : ""
                      }q=${encodeURIComponent(task.prompt)}`}
                      className="hover:text-[#2836D8] dark:hover:text-[#5B76FF] underline decoration-[#CDD3E0] dark:decoration-white/20 underline-offset-4 transition-colors"
                    >
                      {uiLang === "fr" ? task.labelFr : task.label}
                    </Link>
                  </React.Fragment>
                ))}
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{t("Zero card or API key", "Sans carte ni clé API")}</span>
                <span aria-hidden="true">·</span>
                <span>{t("Local Truth & Vetted Pros", "Références locales & Experts")}</span>
                <span aria-hidden="true">·</span>
                <span>{t("Standard Fula Studio", "Studio Fula Standard")}</span>
              </div>
              <Link
                to="/upgrade"
                className="inline-flex items-center gap-1 font-semibold text-[#0F1420] dark:text-[#F4F6FA] hover:text-[#2836D8] dark:hover:text-[#5B76FF] whitespace-nowrap shrink-0 transition-colors"
              >
                <span>{t("Sponsor-free pass", "Pass sans sponsor")}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive Miniature Wuuri Workspace Frame */}
          <div className="lg:col-span-6 flex">
            <div className="flex w-full overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A]">
              {/* Miniature Slim Icon Rail */}
              <div
                aria-hidden="true"
                className="hidden sm:flex w-11 shrink-0 flex-col items-center justify-between border-r border-[#E3E6EE] dark:border-white/8 bg-[#FAFAFB] dark:bg-[#0B0D13] py-3.5 text-[#6B7280] dark:text-[#7B8498]"
              >
                <div className="flex flex-col items-center gap-3">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]">
                    <MessageSquareText className="h-3.5 w-3.5" />
                  </span>
                  <Plus className="h-3.5 w-3.5" />
                  <FolderOpen className="h-3.5 w-3.5" />
                </div>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2836D8]/12 text-[10px] font-semibold text-[#2836D8] dark:bg-[#5B76FF]/20 dark:text-[#5B76FF]">
                  H
                </span>
              </div>

              {/* Workspace Main Pane */}
              <div className="flex flex-1 min-w-0 flex-col justify-between">
                {/* Miniature Top Mode Bar */}
                <div className="flex items-center justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#141720] px-4 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center gap-0.5 rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5">
                      {(["work", "chat"] as const).map((modeOpt) => (
                        <button
                          key={modeOpt}
                          type="button"
                          onClick={() => setLaunchMode(modeOpt)}
                          className={cn(
                            "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap",
                            launchMode === modeOpt
                              ? "bg-[#22C55E] text-white font-semibold shadow-xs"
                              : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                          )}
                        >
                          {modeOpt === "work"
                            ? t("Work", "Travail")
                            : t("Chat", "Discussion")}
                        </button>
                      ))}
                    </div>
                    <span className="truncate text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      {launchMode === "work"
                        ? t("Supplier Audit & JSON", "Audit fournisseur & JSON")
                        : t("Standard Fula & Scripts", "Fula standard & écritures")}
                    </span>
                  </div>

                  <Link
                    to={launchMode === "work" ? "/wuuri?mode=work" : "/wuuri"}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CDD3E0] dark:border-white/12 px-2.5 py-1 text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] whitespace-nowrap shrink-0"
                  >
                    <FolderOpen className="h-3 w-3" />
                    <span>{t("Workspace", "Espace")}</span>
                  </Link>
                </div>

                {/* Miniature Thread Content */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <AnimatePresence mode="wait">
                    {launchMode === "work" ? (
                      <motion.div
                        key="preview-work"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16, ease: EASE_OUT }}
                        className="flex flex-1 flex-col justify-between space-y-5"
                      >
                        <div className="space-y-3.5">
                          <div className="ml-auto max-w-[90%] rounded-2xl bg-[#F3F4F8] dark:bg-[#161923] px-4 py-2.5 text-xs leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]">
                            {t(
                              "Check invoice_0842.pdf against February freight rates, extract JSON, and draft a concise vendor reply.",
                              "Vérifie invoice_0842.pdf avec les tarifs de février, extrais le JSON et rédige une réponse fournisseur."
                            )}
                          </div>

                          {/* Trace summary */}
                          <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#F8F9FC] dark:bg-[#141720] p-3 text-xs space-y-2">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="inline-flex items-center gap-1.5 font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                                <Sparkles className="h-3.5 w-3.5 text-[#22C55E]" />
                                <span className="tabular-nums">
                                  {t("Completed in 1.8s", "Terminé en 1,8s")}
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1 text-[#6B7280] dark:text-[#7B8498]">
                                <Archive className="h-3 w-3 text-[#2836D8] dark:text-[#5B76FF]" />
                                <span>{t("Compacted · 12 turns", "Compacté · 12 tours")}</span>
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <Link
                                to="/wuuri?tab=doc"
                                className="inline-flex items-center gap-1 rounded-md border border-[#CDD3E0]/80 dark:border-white/10 bg-white dark:bg-[#161822] px-2 py-0.5 text-[11px] text-[#0F1420] dark:text-[#E5E7EB] hover:border-[#2836D8]/50"
                              >
                                <FileText className="h-3 w-3 text-[#2836D8] dark:text-[#5B76FF]" />
                                <span>Read files/invoice_0842.pdf</span>
                              </Link>
                              <Link
                                to="/wuuri?tab=doc"
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-600/30 bg-emerald-600/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400"
                              >
                                <FileJson className="h-3 w-3" />
                                <span>JSON · $3,111.30</span>
                              </Link>
                            </div>
                          </div>

                          <p className="text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                            {t(
                              "Found a +$65.00 freight variance on cost center IT-04. Extracted 5 structured fields to the Files drawer and prepared the vendor note.",
                              "Écart de fret de +65,00 $ détecté sur le centre IT-04. 5 champs JSON extraits dans le tiroir Fichiers."
                            )}
                          </p>
                        </div>

                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              {
                                label: t("Show line-item diff", "Voir le détail"),
                                q: "Show line-item diff",
                              },
                              {
                                label: t("Check Guinea customs", "Douanes Guinée"),
                                q: "Check Conakry customs clearance steps",
                              },
                              {
                                label: t("Escalate to Pro", "Transférer à un expert"),
                                q: "Prepare a specialist handoff summary",
                              },
                            ].map((chip) => (
                              <Link
                                key={chip.q}
                                to={`/wuuri?run=1&mode=work&q=${encodeURIComponent(
                                  chip.q
                                )}`}
                                className="rounded-lg border border-[#CDD3E0] dark:border-white/12 bg-white dark:bg-[#161822] px-2.5 py-1 text-[11px] text-[#0F1420] dark:text-[#E2E6EF] hover:border-[#2836D8]/50 transition-colors"
                              >
                                {chip.label}
                              </Link>
                            ))}
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-[#E3E6EE] dark:border-white/10 pt-3 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#22C55E] font-mono text-[10px] font-bold text-white">
                                W
                              </span>
                              <span className="truncate">
                                {t(
                                  "Quiet text sponsors keep Wuuri free",
                                  "Des sponsors discrets gardent Wuuri gratuit"
                                )}
                              </span>
                            </div>
                            <Link
                              to="/upgrade"
                              className="font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline whitespace-nowrap shrink-0"
                            >
                              {t("Go ad-free", "Sans pub")}
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="preview-chat"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16, ease: EASE_OUT }}
                        className="flex flex-1 flex-col justify-between space-y-5"
                      >
                        <div className="space-y-4">
                          <div className="flex flex-wrap gap-1">
                            {SCRIPT_SAMPLES.map((s, idx) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setHeroScriptIdx(idx)}
                                className={cn(
                                  "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap",
                                  heroScriptIdx === idx
                                    ? "bg-[#2836D8] text-white dark:bg-[#4F68F6]"
                                    : "bg-[#F3F4F8] text-[#4E5668] dark:bg-white/6 dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                                )}
                              >
                                {s.language} · {s.scriptLabel.split(" ")[0]}
                              </button>
                            ))}
                          </div>

                          <div className="border-y border-[#E3E6EE] dark:border-white/10 py-4 space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                              <span className="font-mono text-[#2836D8] dark:text-[#5B76FF]">
                                {currentHeroScript.language} · {currentHeroScript.scriptLabel}
                              </span>
                              <span>{currentHeroScript.useLabel}</span>
                            </div>
                            <p
                              dir={currentHeroScript.scriptClass ? "rtl" : "auto"}
                              className={cn(
                                "text-base sm:text-lg font-medium leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]",
                                currentHeroScript.scriptClass
                              )}
                            >
                              {currentHeroScript.nativeText}
                            </p>
                            <p className="font-mono text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                              {currentHeroScript.latinText}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          <button
                            type="button"
                            onClick={handlePlayHeroVoice}
                            disabled={heroAudioLoading}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#CDD3E0] dark:border-white/15 px-3.5 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8] dark:hover:bg-white/8 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Volume2 className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
                            <span>
                              {heroAudioLoading
                                ? t("Preparing audio...", "Préparation...")
                                : t("Listen", "Écouter")}
                            </span>
                          </button>

                          <Link
                            to={`/wuuri?lang=${encodeURIComponent(
                              currentHeroScript.language
                            )}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline whitespace-nowrap"
                          >
                            <span>
                              {t("Open in", "Ouvrir en")} {currentHeroScript.language}
                            </span>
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
        </div>
      </div>
    </section>
  );
}
