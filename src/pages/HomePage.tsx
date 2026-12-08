import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Copy, Pause, Play, Volume2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { AppDetailSheet } from "@/src/components/AppDetailSheet";
import { WurieLogo } from "@/src/components/WurieLogo";
import { BenchmarkSection } from "@/src/components/BenchmarkSection";
import { WURIE_APPS, type WurieAppItem } from "@/src/data/wurieData";
import { cn } from "@/src/lib/utils";

interface HomePageProps {
  onOpenPilot: (presetApp?: string) => void;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

type HeroTab = "speak" | "scripts" | "documents";
type CapabilityTab = "speech" | "scripts" | "documents" | "hosting";

interface VoicePreview {
  id: string;
  title: string;
  language: string;
  spokenText: string;
  duration: string;
  durationSeconds: number;
  context: string;
}

const VOICE_PREVIEWS: VoicePreview[] = [
  {
    id: "port-dispatch",
    title: "Port Berth Handover",
    language: "French / Susu",
    spokenText:
      "Berth three crane hydraulics are cleared for vessel discharge. Hold truck staging behind line B until customs logs HS code eight-four-one-two on the afternoon manifest.",
    duration: "14s",
    durationSeconds: 14,
    context: "88 dB berth clearance",
  },
  {
    id: "clinic-triage",
    title: "Pediatric Malaria Triage",
    language: "Pular / French",
    spokenText:
      "Record axillary temperature first, run the rapid malaria test, and start oral rehydration salts immediately if the child shows lethargy. Escalate readings above thirty-nine degrees.",
    duration: "15s",
    durationSeconds: 15,
    context: "Primary clinic intake",
  },
  {
    id: "rail-safety",
    title: "Rail Shift Lockout",
    language: "Maninka / English",
    spokenText:
      "Isolate main breaker B4, attach personal padlock tags at the drive cabinet, and verify zero residual hydraulic pressure before opening inspection guards in sector four.",
    duration: "13s",
    durationSeconds: 13,
    context: "Night shift LOTO protocol",
  },
];

interface ScriptSample {
  id: string;
  language: string;
  scriptLabel: string;
  region: string;
  nativeText: string;
  scriptClass?: "font-adlam" | "font-nko";
  latinText: string;
  gloss: string;
}

const SCRIPT_SAMPLES: ScriptSample[] = [
  {
    id: "pular-adlam",
    language: "Pular",
    scriptLabel: "Adlam · 𞤀𞤣𞤤𞤢𞤥",
    region: "Fouta Djallon & Diaspora",
    nativeText: "𞤖𞤮𞥅𞤪𞤫 𞤲'𞤣𞤢𞤥 𞤯𞤢𞤥 𞤴𞤢𞤸𞤭 𞤳𞤢 𞤣𞤢𞤲𞤣𞤢 𞤥𞤢𞥅𞤴𞤮⹁ 𞤩𞤫 𞤳𞤫𞤩𞤮𞤪𞤭 𞤳𞤢𞤴𞤣𞤭 𞤳𞤮 𞤴𞤢𞥅𞤱𞤭.",
    scriptClass: "font-adlam",
    latinText: "Hoore ndam ɗam yahi ka danda maayo, ɓe keɓori kaydi ko yaawi.",
    gloss: "Cargo cleared port inspection cleanly and paperwork arrived on schedule.",
  },
  {
    id: "maninka-nko",
    language: "Maninka",
    scriptLabel: "N'Ko · ߒߞߏ",
    region: "Upper Guinea & Manding",
    nativeText: "ߞߎ߲߬ߘߐ߬ߖߊ߲ ߣߌ߫ ߞߍ߲ߘߍߦߊ ߘߊߕߍ߮ ߟߎ߬ ߓߍ߯ ߛߓߍߣߍ߲߫ ߒߞߏ ߘߐ߫.",
    scriptClass: "font-nko",
    latinText: "Kunndɔjan ni kɛndɛya datɛɛ lu bɛɛ sɛbɛnɛn N'Ko dɔ.",
    gloss: "Clinic triage procedures and hydration sheets are published natively in N'Ko.",
  },
  {
    id: "susu",
    language: "Susu",
    scriptLabel: "Latin Orthography",
    region: "Coastal Maritime Corridor",
    nativeText: "Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ.",
    latinText: "Kɔntɛnɛr na bɛrɛ 4 ma · Susu Dispatch",
    gloss: "Container is staged at Berth 4; its tonnage manifest is pending confirmation.",
  },
  {
    id: "krio",
    language: "Krio",
    scriptLabel: "Mano River Basin",
    region: "Community Care & Trade",
    nativeText: "Di dokta dɔn chɛk di pikin im fiva, mek wi gi am ORS wata wantɛm wantɛm.",
    latinText: "Clinical & community handover",
    gloss: "Clinician checked the fever; begin oral rehydration salts immediately.",
  },
];

interface DocumentSample {
  id: string;
  name: string;
  category: string;
  sourcePreview: string;
  summary: string;
  actionItems: string[];
  keyDetails: { label: string; value: string }[];
}

const DOCUMENT_SAMPLES: DocumentSample[] = [
  {
    id: "manifest",
    name: "Berth 3 Customs Manifest",
    category: "Port Logistics",
    sourcePreview:
      "MV NIMBA HORIZON (IMO 9842110) · Quai 3. Lot 1: 42x Vérins Hydrauliques HD785 | SH 8412.21.00 | 18,450 kg | CIF 214,800 USD. Visa Douane #MP-TRM-09.",
    summary:
      "Verified trilingual vessel manifest for MV Nimba Horizon at Berth 3 covering 42 Komatsu hydraulic cylinders (18,450 kg, HS 8412.21.00) cleared under stamp #MP-TRM-09.",
    actionItems: [
      "Release Lot 1 (42 hydraulic units) to rail flatcar #RF-19",
      "Cross-check serial seals against HS 8412.21.00",
      "Archive signed customs stamp #MP-TRM-09",
    ],
    keyDetails: [
      { label: "Vessel", value: "IMO 9842110" },
      { label: "Gross Weight", value: "18,450 kg" },
      { label: "Clearance", value: "Verified" },
    ],
  },
  {
    id: "medical",
    name: "Clinic Follow-Up & Malaria RDT",
    category: "Clinic Care",
    sourcePreview:
      "Patient RT-2026-4418 (34y, 68 kg). T°: 38.9°C. TDR Paludisme: POSITIF. Artéméther/Luméfantrine 20/120 mg 4 comp x2/j 3j. Contrôle J+3.",
    summary:
      "Positive malaria rapid test with 38.9°C fever. Start Artemether/Lumefantrine 20/120 mg (4 tablets twice daily for 3 days with meals) and schedule Day +3 follow-up.",
    actionItems: [
      "Dispense 24-tablet Artemether/Lumefantrine blister pack",
      "Confirm Day +3 clinic temperature re-check",
      "Log weight-adjusted antipyretic threshold (>38.5°C)",
    ],
    keyDetails: [
      { label: "Malaria RDT", value: "Positive" },
      { label: "Temperature", value: "38.9°C" },
      { label: "Follow-Up", value: "Day +3" },
    ],
  },
  {
    id: "inspection",
    name: "Field Rail & Pit Inspection",
    category: "Safety Engineering",
    sourcePreview:
      "Corridor Km 142 · Engin #EXC-19 (14,822 h). Pression auxiliaire: 192 bar (min 210 bar). Note chef poste: ɗaɗol nebam ina siimta (raccord B).",
    summary:
      "Excavator #EXC-19 shows auxiliary hydraulic pressure at 192 bar (below 210 bar minimum) with a Pular operator note flagging oil weeping at fitting B before night shift.",
    actionItems: [
      "Replace high-pressure hose at fitting B prior to night shift",
      "Verify auxiliary pressure recovers above 210 bar",
      "Commit Pular field inspection note to offline HSE log",
    ],
    keyDetails: [
      { label: "Asset", value: "#EXC-19" },
      { label: "Measured", value: "192 bar" },
      { label: "Window", value: "Pre-Shift" },
    ],
  },
];

const HOSTING_MODES = [
  {
    id: "cloud",
    name: "Regional Cloud",
    latency: "180 ms reply",
    retention: "Zero outside retention",
    footprint: "TLS 1.3 API endpoint",
    headline: "Fast cloud API that does not keep your prompts for outside training.",
    summary:
      "Send voice notes, Adlam or N'Ko script jobs, and scanned paperwork through OpenAI-compatible endpoints without handing over customer data.",
  },
  {
    id: "vpc",
    name: "Private VPC",
    latency: "110 ms cluster local",
    retention: "Single-tenant keys",
    footprint: "Dedicated cloud slice",
    headline: "Isolated team hosting locked to your organization.",
    summary:
      "Run full 70B reasoning, WurieDoc vision, and team schedules inside a private VPC with your own encryption keys and request logs.",
  },
  {
    id: "edge",
    name: "Offline Site & Laptop",
    latency: "38 tok/s offline",
    retention: "Zero internet needed",
    footprint: "2.1 GB compact weights",
    headline: "Keeps running on your clinic desk when mobile signal drops.",
    summary:
      "Signed local packages and compact Android/laptop weights run clinical triage, Pular/Susu voice capture, and safety checklists completely offline.",
  },
];

const TRACE_STEPS = [
  {
    num: 1,
    name: "Voice Note in Real Noise",
    desc: "Operator records a Pular, Susu, or French update beside generators or dock cranes.",
  },
  {
    num: 2,
    name: "Clean Text & Script",
    desc: "Pulls out numbers, customs HS codes, or vital signs in Latin, Adlam, or N'Ko.",
  },
  {
    num: 3,
    name: "Threshold Check",
    desc: "Flags low hydraulic pressure, malaria dosage warnings, or missing manifest stamps.",
  },
  {
    num: 4,
    name: "Saved & Sent",
    desc: "Logs the row in your clinic or ERP sheet and sends a short confirmation on WhatsApp.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Which West African languages and scripts does Wuuri support?",
    answer:
      "Wuuri handles spoken and written Pular, Susu, Maninka, Krio, French, and English, including mixed sentences. It writes Pular in both Latin and Unicode Adlam script and Maninka in both Latin and Unicode N'Ko script.",
  },
  {
    question: "Can I use Wuuri for free or pay with Orange Money Guinea?",
    answer:
      "Yes. Anyone can use Wuuri for free in the browser through the ad-supported tier. When you need higher limits or extra prepaid tokens without ads, you can top up in Guinean Francs using Orange Money (*144# or *146#), CinetPay, or PayCard.",
  },
  {
    question: "Does WurieAI work in rural clinics or mine sites without internet?",
    answer:
      "Yes. WurieEdge models compress down to roughly 2 GB so clinics, midwives, and field supervisors can transcribe voice notes and run triage or safety checklists on ordinary laptops and Android tablets with zero cellular signal.",
  },
  {
    question: "Are patient charts and customs manifests kept private?",
    answer:
      "Teams can send requests with a zero-retention header so prompts and documents are never stored or reused for training. Hospitals, ports, and ministries can also host WurieAI inside their own private cloud or local site server.",
  },
];

export function HomePage({ onOpenPilot }: HomePageProps) {
  const [heroTab, setHeroTab] = React.useState<HeroTab>("speak");
  const [heroScriptIdx, setHeroScriptIdx] = React.useState(0);
  const [heroAudioLoading, setHeroAudioLoading] = React.useState(false);

  const [capTab, setCapTab] = React.useState<CapabilityTab>("speech");

  // Voice Studio state
  const [voiceIndex, setVoiceIndex] = React.useState(0);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = React.useState(false);
  const [playbackSeconds, setPlaybackSeconds] = React.useState(0);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  // Live Transliterator state
  const [scriptSource, setScriptSource] = React.useState(
    "Hoore ndam ɗam yahi ka danda maayo, kaydi ndii tabitinaama."
  );
  const [targetScript, setTargetScript] = React.useState<"Adlam" | "N'Ko" | "Latin">("Adlam");
  const [translitResult, setTranslitResult] = React.useState<string>(
    "𞤖𞤮𞥅𞤪𞤫 𞤲'𞤣𞤢𞤥 𞤯𞤢𞤥 𞤴𞤢𞤸𞤭 𞤳𞤢 𞤣𞤢𞤲𞤣𞤢 𞤥𞤢𞥅𞤴𞤮⹁ 𞤳𞤢𞤴𞤣𞤭 𞤲'𞤣𞤭𞥅 𞤼𞤢𞤦𞤭𞤼𞤭𞤲𞤢𞥅𞤥𞤢."
  );
  const [translating, setTranslating] = React.useState(false);
  const [copiedScript, setCopiedScript] = React.useState(false);

  // Document Reader state
  const [docIndex, setDocIndex] = React.useState(0);
  const [docViewMode, setDocViewMode] = React.useState<"summary" | "actions" | "raw">("summary");
  const [checkedActions, setCheckedActions] = React.useState<Record<string, boolean>>({});

  // Hosting state
  const [hostingIdx, setHostingIdx] = React.useState(0);

  // Trace state
  const [traceStep, setTraceStep] = React.useState<number>(1);
  const [traceAutoPlay, setTraceAutoPlay] = React.useState(true);

  const [selectedApp, setSelectedApp] = React.useState<WurieAppItem | null>(null);

  const currentVoice = VOICE_PREVIEWS[voiceIndex] || VOICE_PREVIEWS[0];
  const currentDoc = DOCUMENT_SAMPLES[docIndex] || DOCUMENT_SAMPLES[0];
  const currentHeroScript = SCRIPT_SAMPLES[heroScriptIdx] || SCRIPT_SAMPLES[0];
  const currentHosting = HOSTING_MODES[hostingIdx] || HOSTING_MODES[0];
  const featuredApps = WURIE_APPS.filter((app) => app.featuredOnHome);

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

  React.useEffect(() => {
    if (!traceAutoPlay) return;
    const timer = window.setInterval(() => {
      setTraceStep((prev) => (prev >= 4 ? 1 : prev + 1));
    }, 2800);
    return () => window.clearInterval(timer);
  }, [traceAutoPlay]);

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
      // ignore playback restrictions
    } finally {
      setHeroAudioLoading(false);
    }
  };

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

  const handleSelectVoice = (idx: number) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setVoiceIndex(idx);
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
      toast.error(err instanceof Error ? err.message : "Unable to convert script right now.");
    } finally {
      setTranslating(false);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(translitResult);
      setCopiedScript(true);
      toast.success("Script copied");
      setTimeout(() => setCopiedScript(false), 1600);
    } catch {
      toast.error("Copy unavailable");
    }
  };

  const spokenWords = currentVoice.spokenText.split(" ");
  const highlightedWordCount = isPlaying
    ? Math.min(
        spokenWords.length,
        Math.max(
          2,
          Math.ceil(
            ((playbackSeconds + 1) / Math.max(1, currentVoice.durationSeconds)) *
              spokenWords.length
          )
        )
      )
    : spokenWords.length;

  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      {/* 1. Editorial Hero */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                WurieGroup SAS · Built in Conakry
              </p>

              <h1 className="mt-4 max-w-xl text-balance font-display text-3xl font-semibold tracking-[-0.03em] text-[#0F1420] dark:text-[#F4F6FA] sm:text-5xl lg:text-[54px] lg:leading-[1.06]">
                AI that understands Pular, Susu, Maninka, and French like people here actually speak.
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-lg">
                Send voice notes, write natively in Adlam and N&apos;Ko, or pull structured rows out of crumpled customs manifests and clinic charts. Use Wuuri free in your browser, or top up in GNF with Orange Money.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/wuuri">
                  <Button
                    size="lg"
                    variant="accent"
                    className="h-11 rounded-xl px-6 text-sm whitespace-nowrap shrink-0"
                  >
                    <span>Try Wuuri Free</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  onClick={() => onOpenPilot()}
                  className="h-11 rounded-xl px-6 text-sm whitespace-nowrap shrink-0"
                >
                  Book a Team Pilot
                </Button>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                <span>Free ad-supported tier</span>
                <span aria-hidden="true">·</span>
                <span>Orange Money *144# / *146#</span>
                <span aria-hidden="true">·</span>
                <span>Offline mode for clinics</span>
              </div>
            </div>

            {/* Right Clean Workbench */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A]">
                <div className="flex items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#141720] px-5 py-3">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: "speak", label: "Voice" },
                        { id: "scripts", label: "Adlam & N'Ko" },
                        { id: "documents", label: "Paper Scan" },
                      ] as const
                    ).map((tab) => {
                      const active = heroTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setHeroTab(tab.id)}
                          className={cn(
                            "rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                            active
                              ? "bg-[#2836D8] text-white dark:bg-[#4F68F6]"
                              : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                          )}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    {heroTab === "speak"
                      ? "88 dB dock audio"
                      : heroTab === "scripts"
                      ? "Unicode RTL + Latin"
                      : "HS 8412.21.00"}
                  </span>
                </div>

                <div className="min-h-[320px] p-6 sm:p-8 flex flex-col justify-between">
                  <AnimatePresence mode="wait">
                    {heroTab === "speak" && (
                      <motion.div
                        key="hero-speak"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="space-y-6"
                      >
                        <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#7B8498]">
                          <span>Susu · French · English Handover</span>
                          <span className="font-mono tabular-nums">180 ms</span>
                        </div>

                        <div className="flex h-14 items-center gap-1.5 py-2">
                          {[
                            26, 54, 82, 46, 94, 64, 38, 88, 72, 98, 56, 36, 78,
                            62, 90, 48, 70, 42, 60, 32,
                          ].map((barHeight, i) => (
                            <motion.span
                              key={i}
                              animate={
                                heroAudioLoading
                                  ? { scaleY: [0.3, barHeight / 100, 0.25] }
                                  : { scaleY: barHeight / 100 }
                              }
                              transition={
                                heroAudioLoading
                                  ? {
                                      duration: 0.55 + (i % 4) * 0.1,
                                      repeat: Infinity,
                                      ease: "easeInOut",
                                    }
                                  : { duration: 0.25 }
                              }
                              className={cn(
                                "h-full flex-1 rounded-full origin-center",
                                i % 3 === 0
                                  ? "bg-[#2836D8] dark:bg-[#5B76FF]"
                                  : "bg-[#CDD3E0] dark:bg-white/20"
                              )}
                            />
                          ))}
                        </div>

                        <p className="font-display text-lg font-medium leading-relaxed text-[#0F1420] dark:text-[#F4F6FA] sm:text-xl">
                          “Kɔntɛnɛr na bɛrɛ 3 ma, déchargement ouvert à 14h30. Hold
                          flatcar lane B until customs stamp #MP-TRM-09 is logged.”
                        </p>

                        <div className="flex items-center justify-between pt-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={handlePlayHeroVoice}
                            disabled={heroAudioLoading}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>
                              {heroAudioLoading ? "Preparing audio..." : "Listen to Sample"}
                            </span>
                          </Button>
                          <Link
                            to="/models"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                          >
                            <span>Speech accuracy notes</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </motion.div>
                    )}

                    {heroTab === "scripts" && (
                      <motion.div
                        key="hero-scripts"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="space-y-5"
                      >
                        <div className="flex flex-wrap gap-1.5">
                          {SCRIPT_SAMPLES.map((s, idx) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setHeroScriptIdx(idx)}
                              className={cn(
                                "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                                heroScriptIdx === idx
                                  ? "bg-[#0F1420] text-white dark:bg-[#F4F6FA] dark:text-[#090A0E]"
                                  : "bg-[#F3F4F8] dark:bg-white/5 text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                              )}
                            >
                              {s.language}
                            </button>
                          ))}
                        </div>

                        <div className="border-y border-[#E3E6EE] dark:border-white/10 py-5 space-y-3">
                          <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                            <span>{currentHeroScript.scriptLabel}</span>
                            <span>{currentHeroScript.region}</span>
                          </div>
                          <p
                            dir={currentHeroScript.scriptClass ? "rtl" : "auto"}
                            className={cn(
                              "text-xl font-medium leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]",
                              currentHeroScript.scriptClass
                            )}
                          >
                            {currentHeroScript.nativeText}
                          </p>
                          <p className="font-mono text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                            {currentHeroScript.latinText}
                          </p>
                        </div>

                        <p className="text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                          “{currentHeroScript.gloss}”
                        </p>
                      </motion.div>
                    )}

                    {heroTab === "documents" && (
                      <motion.div
                        key="hero-documents"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="space-y-5"
                      >
                        <div className="border-y border-[#E3E6EE] dark:border-white/10 py-4 space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280] dark:text-[#7B8498]">
                            <span>MV NIMBA HORIZON · QUAI 3</span>
                            <span className="text-[#2836D8] dark:text-[#5B76FF]">96.8% F1</span>
                          </div>
                          <p className="font-mono text-xs leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]">
                            Lot 1: 42x Vérins Hydrauliques HD785 | SH 8412.21.00 |
                            18,450 kg | Visa #MP-TRM-09
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                              HS Code
                            </p>
                            <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                              8412.21.00
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                              Weight
                            </p>
                            <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                              18,450 kg
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                              Customs Stamp
                            </p>
                            <p className="mt-1 font-mono text-sm font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                              #MP-TRM-09
                            </p>
                          </div>
                        </div>

                        <div className="flex justify-end pt-2">
                          <Link
                            to="/wuuri?tab=doc"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                          >
                            <span>Scan your own paper</span>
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
      </section>

      {/* 2. Real Field Context — Documentary Photography */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#0D0F16]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              Why We Built This Here
            </p>
            <h2 className="mt-2 text-balance font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              Software shaped around Conakry docks, rail yards, and rural clinic desks.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-2">
            <figure className="space-y-4">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#F3F4F8] dark:bg-[#11131A]">
                <img
                  src="/src/assets/images/conakry_port_work_1796436359344.jpg"
                  alt="Port logistics supervisor in Conakry checking cargo manifest on a rugged tablet"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <figcaption className="space-y-1.5">
                <p className="font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Maritime Terminals &amp; Rail Corridors
                </p>
                <p className="text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Crane crews speak Susu and Pular over diesel noise while manifests arrive in French, English, and Chinese. WurieOps logs the voice handover and verifies HS codes before trucks pull away from the berth.
                </p>
              </figcaption>
            </figure>

            <figure className="space-y-4">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#F3F4F8] dark:bg-[#11131A]">
                <img
                  src="/src/assets/images/fouta_clinic_desk_1796436359302.jpg"
                  alt="Clinician writing notes in a handwritten consultation ledger beside a laptop in a Guinea health center"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
              </div>
              <figcaption className="space-y-1.5">
                <p className="font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Primary Clinics &amp; Regional Health Posts
                </p>
                <p className="text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Doctors and midwives consult patients in Pular or Maninka and still need clean French notes when mobile data cuts out. WurieMed runs locally on standard laptops with zero patient records leaving the desk.
                </p>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 3. Try the Tools — Speech, Script Conversion, Paper Scan, Hosting */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                Interactive Workbench
              </p>
              <h2 className="mt-2 text-balance font-display text-3xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-4xl">
                Test voice playback, Adlam &amp; N&apos;Ko writing, or paper scanning right here.
              </h2>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] p-1">
              {[
                { id: "speech", label: "Speech Studio" },
                { id: "scripts", label: "Script Converter" },
                { id: "documents", label: "Paper Reader" },
                { id: "hosting", label: "Where It Runs" },
              ].map((tab) => {
                const active = capTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCapTab(tab.id as CapabilityTab)}
                    className={cn(
                      "rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                      active
                        ? "bg-[#2836D8] text-white dark:bg-[#4F68F6]"
                        : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A]">
            <AnimatePresence mode="wait">
              {capTab === "speech" && (
                <motion.div
                  key="cap-speech"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="grid grid-cols-1 divide-y divide-[#E3E6EE] dark:divide-white/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0"
                >
                  <div className="bg-[#FAFAFB] dark:bg-[#0D0F16] p-6 sm:p-8 lg:col-span-5">
                    <h3 className="font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                      Hear real shift dispatches.
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      Pick a scenario and press Listen. Transcript highlighting follows the spoken cadence word by word.
                    </p>

                    <div className="mt-6 divide-y divide-[#E3E6EE] dark:divide-white/10 border-y border-[#E3E6EE] dark:border-white/10">
                      {VOICE_PREVIEWS.map((vp, idx) => {
                        const selected = voiceIndex === idx;
                        return (
                          <button
                            key={vp.id}
                            type="button"
                            onClick={() => handleSelectVoice(idx)}
                            className={cn(
                              "flex w-full items-center justify-between py-3.5 px-3 text-left text-xs transition-colors cursor-pointer",
                              selected
                                ? "bg-white dark:bg-white/[0.05] font-semibold text-[#2836D8] dark:text-[#5B76FF]"
                                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-white/60 dark:hover:bg-white/[0.02]"
                            )}
                          >
                            <div>
                              <p className="text-sm text-[#0F1420] dark:text-[#F4F6FA]">
                                {vp.title}
                              </p>
                              <p className="mt-0.5 text-[11px] font-normal text-[#6B7280] dark:text-[#7B8498]">
                                {vp.language} · {vp.context}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] tabular-nums text-[#6B7280]">
                              {vp.duration}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-6 sm:p-10 lg:col-span-7 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-[#E3E6EE] dark:border-white/10 pb-4">
                        <div>
                          <p className="font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                            {currentVoice.title}
                          </p>
                          <p className="text-xs text-[#6B7280] dark:text-[#7B8498]">
                            {currentVoice.language} · {currentVoice.context}
                          </p>
                        </div>
                        <span className="font-mono text-xs tabular-nums text-[#2836D8] dark:text-[#5B76FF]">
                          {isPlaying ? "Speaking" : "Ready"}
                        </span>
                      </div>

                      <p className="mt-6 font-display text-lg font-medium leading-relaxed sm:text-xl">
                        “
                        {spokenWords.map((word, wIdx) => {
                          const active = wIdx < highlightedWordCount;
                          return (
                            <span
                              key={`${currentVoice.id}-${wIdx}`}
                              className={cn(
                                "transition-colors duration-200",
                                active
                                  ? "text-[#0F1420] dark:text-[#F4F6FA]"
                                  : "text-[#CDD3E0] dark:text-white/20"
                              )}
                            >
                              {word}
                              {wIdx < spokenWords.length - 1 ? " " : ""}
                            </span>
                          );
                        })}
                        ”
                      </p>
                    </div>

                    <div className="mt-10 border-t border-[#E3E6EE] dark:border-white/10 pt-6">
                      <div className="flex h-12 items-center gap-1.5">
                        {[
                          34, 68, 52, 90, 60, 28, 84, 98, 66, 42, 76, 56, 94, 46,
                          78, 40, 62, 32, 72, 50, 86, 44, 64, 36,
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

                      <div className="mt-3 flex items-center justify-between text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#7B8498]">
                        <span>00:{String(playbackSeconds).padStart(2, "0")}</span>
                        <span>{currentVoice.duration}</span>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                        <Button
                          type="button"
                          variant="accent"
                          onClick={handleToggleAudio}
                          disabled={isLoadingAudio}
                          className="h-10 rounded-xl px-5 text-xs"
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
                              <span>Listen to Dispatch</span>
                            </>
                          )}
                        </Button>

                        <Link
                          to="/wuuri?tab=chat"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                        >
                          <span>Open Voice Workspace</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {capTab === "scripts" && (
                <motion.div
                  key="cap-scripts"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="grid grid-cols-1 divide-y divide-[#E3E6EE] dark:divide-white/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0"
                >
                  <div className="bg-[#FAFAFB] dark:bg-[#0D0F16] p-6 sm:p-9 lg:col-span-6">
                    <h3 className="font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA] sm:text-2xl">
                      Type Latin and convert to Adlam or N&apos;Ko.
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      Convert Pular, Susu, or Maninka into right-to-left Unicode scripts without losing numbers or punctuation.
                    </p>

                    <form onSubmit={handleConvertScript} className="mt-6 space-y-4">
                      <textarea
                        rows={3}
                        value={scriptSource}
                        onChange={(e) => setScriptSource(e.target.value)}
                        aria-label="Source text for script conversion"
                        className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-4 text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5">
                          {(["Adlam", "N'Ko", "Latin"] as const).map((sc) => (
                            <button
                              key={sc}
                              type="button"
                              onClick={() => setTargetScript(sc)}
                              className={cn(
                                "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                                targetScript === sc
                                  ? "border-[#2836D8] bg-[#2836D8] text-white dark:border-[#5B76FF] dark:bg-[#5B76FF] dark:text-[#090A0E]"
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
                        >
                          {translating ? "Converting..." : "Convert Script"}
                        </Button>
                      </div>
                    </form>
                  </div>

                  <div className="p-6 sm:p-9 lg:col-span-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between border-b border-[#E3E6EE] dark:border-white/10 pb-3">
                        <span className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                          Rendered {targetScript} Output
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyScript}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4E5668] hover:text-[#0F1420] dark:text-[#9CA5B8] dark:hover:text-[#F4F6FA] cursor-pointer"
                        >
                          {copiedScript ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#2836D8]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p
                        dir={targetScript === "Latin" ? "ltr" : "rtl"}
                        className={cn(
                          "mt-6 text-2xl font-medium leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]",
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

                    <div className="mt-8 flex items-center justify-between border-t border-[#E3E6EE] dark:border-white/10 pt-4 text-xs">
                      <span className="text-[#6B7280] dark:text-[#7B8498]">
                        Unicode right-to-left isolated formatting
                      </span>
                      <Link
                        to="/wuuri"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                      >
                        <span>Open full converter</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}

              {capTab === "documents" && (
                <motion.div
                  key="cap-documents"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="grid grid-cols-1 divide-y divide-[#E3E6EE] dark:divide-white/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0"
                >
                  <div className="bg-[#FAFAFB] dark:bg-[#0D0F16] p-6 sm:p-9 lg:col-span-5">
                    <h3 className="font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA] sm:text-2xl">
                      Pull clean rows from scanned pages.
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      Switch between the plain summary, tickable safety actions, or raw text pulled from the scan.
                    </p>

                    <div className="mt-6 divide-y divide-[#E3E6EE] dark:divide-white/10 border-y border-[#E3E6EE] dark:border-white/10">
                      {DOCUMENT_SAMPLES.map((doc, idx) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setDocIndex(idx)}
                          className={cn(
                            "flex w-full items-center justify-between py-3.5 px-3 text-left text-xs transition-colors cursor-pointer",
                            docIndex === idx
                              ? "bg-white dark:bg-white/[0.05] font-semibold text-[#2836D8] dark:text-[#5B76FF]"
                              : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-white/60 dark:hover:bg-white/[0.02]"
                          )}
                        >
                          <div>
                            <p className="text-sm text-[#0F1420] dark:text-[#F4F6FA]">
                              {doc.name}
                            </p>
                            <p className="mt-0.5 text-[11px] font-normal text-[#6B7280] dark:text-[#7B8498]">
                              {doc.category}
                            </p>
                          </div>
                          <span className="font-mono text-xs tabular-nums text-[#6B7280]">
                            0{idx + 1}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 sm:p-10 lg:col-span-7 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 pb-4">
                        <div>
                          <p className="font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                            {currentDoc.name}
                          </p>
                          <p className="text-xs text-[#6B7280] dark:text-[#7B8498]">
                            {currentDoc.category}
                          </p>
                        </div>

                        <div className="inline-flex rounded-lg border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-0.5 text-xs">
                          {(["summary", "actions", "raw"] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setDocViewMode(mode)}
                              className={cn(
                                "rounded-md px-3 py-1.5 transition-colors cursor-pointer",
                                docViewMode === mode
                                  ? "bg-[#2836D8] text-white dark:bg-[#4F68F6] font-semibold"
                                  : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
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

                      <div className="mt-6 min-h-[200px]">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={`${currentDoc.id}-${docViewMode}`}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.16, ease: EASE_OUT }}
                          >
                            {docViewMode === "summary" && (
                              <div className="space-y-6">
                                <p className="text-base leading-relaxed text-[#0F1420] dark:text-[#E5E7EB]">
                                  {currentDoc.summary}
                                </p>
                                <div className="grid grid-cols-3 divide-x divide-[#E3E6EE] dark:divide-white/10 border-t border-[#E3E6EE] dark:border-white/10 pt-5">
                                  {currentDoc.keyDetails.map((kd) => (
                                    <div key={kd.label} className="px-3 first:pl-0">
                                      <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                                        {kd.label}
                                      </p>
                                      <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#0F1420] dark:text-[#F4F6FA]">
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
                                      className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-sm transition-colors hover:bg-[#FAFAFB] dark:hover:bg-white/[0.02] cursor-pointer px-1"
                                    >
                                      <div className="flex items-center gap-3.5">
                                        <span
                                          className={cn(
                                            "flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] font-bold transition-colors",
                                            checked
                                              ? "border-[#2836D8] bg-[#2836D8] text-white"
                                              : "border-[#CDD3E0] dark:border-white/25"
                                          )}
                                        >
                                          {checked ? "✓" : ""}
                                        </span>
                                        <span
                                          className={cn(
                                            "transition-colors",
                                            checked
                                              ? "line-through text-[#6B7280]"
                                              : "text-[#0F1420] dark:text-[#F4F6FA]"
                                          )}
                                        >
                                          {item}
                                        </span>
                                      </div>
                                      <span className="font-mono text-[11px] text-[#6B7280]">
                                        {checked ? "Done" : `0${idx + 1}`}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {docViewMode === "raw" && (
                              <p className="font-mono text-xs leading-relaxed text-[#0F1420] dark:text-[#E5E7EB] bg-[#FAFAFB] dark:bg-[#090A0E] p-4 rounded-xl border border-[#E3E6EE] dark:border-white/10">
                                {currentDoc.sourcePreview}
                              </p>
                            )}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E6EE] dark:border-white/10 pt-4 text-xs">
                      <span className="text-[#6B7280] dark:text-[#7B8498]">
                        Reads tilted phone photos, customs stamps, and handwritten slips.
                      </span>
                      <Link
                        to="/wuuri?tab=doc"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                      >
                        <span>Upload a document</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}

              {capTab === "hosting" && (
                <motion.div
                  key="cap-hosting"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: EASE_OUT }}
                  className="grid grid-cols-1 divide-y divide-[#E3E6EE] dark:divide-white/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0"
                >
                  <div className="bg-[#FAFAFB] dark:bg-[#0D0F16] p-6 sm:p-9 lg:col-span-5 space-y-2">
                    <h3 className="font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA] sm:text-2xl">
                      Host on our cloud or your own server.
                    </h3>
                    <p className="text-sm text-[#4E5668] dark:text-[#9CA5B8] pb-4">
                      Compare response times, disk retention, and offline support.
                    </p>
                    {HOSTING_MODES.map((mode, idx) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setHostingIdx(idx)}
                        className={cn(
                          "w-full rounded-xl border p-4 text-left transition-colors cursor-pointer",
                          hostingIdx === idx
                            ? "border-[#2836D8]/40 bg-white dark:bg-white/[0.05]"
                            : "border-transparent hover:bg-white/60 dark:hover:bg-white/[0.02]"
                        )}
                      >
                        <p className="font-display text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                          {mode.name}
                        </p>
                        <p className="mt-1 font-mono text-xs text-[#2836D8] dark:text-[#5B76FF]">
                          {mode.footprint} · {mode.latency}
                        </p>
                      </button>
                    ))}
                  </div>

                  <div className="p-6 sm:p-10 lg:col-span-7 flex flex-col justify-between">
                    <div className="space-y-5">
                      <span className="font-mono text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                        {currentHosting.name}
                      </span>
                      <h4 className="font-display text-2xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        {currentHosting.headline}
                      </h4>
                      <p className="text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-base">
                        {currentHosting.summary}
                      </p>

                      <div className="grid grid-cols-3 gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-5">
                        <div>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">Speed</p>
                          <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
                            {currentHosting.latency}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">Privacy</p>
                          <p className="mt-1 font-mono text-sm font-semibold">
                            {currentHosting.retention}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">Setup</p>
                          <p className="mt-1 font-mono text-sm font-semibold">
                            {currentHosting.footprint}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 flex justify-end border-t border-[#E3E6EE] dark:border-white/10 pt-4">
                      <Link
                        to="/platform#pricing"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                      >
                        <span>Compare plans &amp; Orange Money packs</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 4. How One Voice Note Moves Through the System */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#0D0F16] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                Step by Step
              </p>
              <h2 className="mt-2 text-balance font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
                How a WhatsApp or radio voice note turns into a logged entry.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setTraceAutoPlay((prev) => !prev)}
              className="text-xs font-medium text-[#4E5668] hover:text-[#0F1420] dark:text-[#9CA5B8] dark:hover:text-[#F4F6FA] cursor-pointer"
            >
              {traceAutoPlay ? "Pause steps" : "Resume steps"}
            </button>
          </div>

          <div className="mt-8 h-0.5 w-full overflow-hidden bg-[#E3E6EE] dark:bg-white/10">
            <motion.div
              className="h-full w-full bg-[#2836D8] dark:bg-[#5B76FF]"
              animate={{ scaleX: traceStep / 4 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              style={{ transformOrigin: "left" }}
            />
          </div>

          <div className="grid grid-cols-1 divide-y divide-[#E3E6EE] dark:divide-white/10 sm:grid-cols-4 sm:divide-x sm:divide-y-0 border-b border-[#E3E6EE] dark:border-white/10">
            {TRACE_STEPS.map((step) => {
              const isActive = traceStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => {
                    setTraceStep(step.num);
                    setTraceAutoPlay(false);
                  }}
                  className={cn(
                    "py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0 text-left transition-opacity cursor-pointer",
                    isActive ? "opacity-100" : "opacity-65 hover:opacity-100"
                  )}
                >
                  <span
                    className={cn(
                      "font-mono text-xs font-bold tabular-nums",
                      isActive ? "text-[#2836D8] dark:text-[#5B76FF]" : "text-[#6B7280]"
                    )}
                  >
                    0{step.num}
                  </span>
                  <p className="mt-3 font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    {step.name}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                    {step.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Measured Benchmarks & Live Side-by-Side Test */}
      <BenchmarkSection />

      {/* 6. Note from Hassana Diallo & Field Applications */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/15 bg-[#0F1420] max-w-[300px]">
                <div className="aspect-[4/5] w-full overflow-hidden">
                  <img
                    src="/assets/aistudio/FB_IMG_1794265359780_654c77fb.jpg"
                    alt="Hassana Diallo, Founder of WurieAI"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#0F1420] px-4 py-3.5 text-[#F4F6FA]">
                  <div>
                    <p className="font-display text-sm font-semibold tracking-tight">
                      Hassana Diallo
                    </p>
                    <p className="text-xs text-[#9CA5B8]">
                      Founder · Conakry, Guinea
                    </p>
                  </div>
                  <div className="h-8 w-8 overflow-hidden rounded-lg bg-white ring-1 ring-white/20 shrink-0">
                    <img
                      src="/assets/aistudio/FB_IMG_1795201146067__1__ea8bfb31.jpg"
                      alt="WurieGroup Crest"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center origin-[50%_59%] scale-[1.34]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div className="flex items-center gap-2.5">
                <WurieLogo size="sm" showWordmark={false} />
                <span className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
                  A note from WurieGroup
                </span>
              </div>

              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl text-balance">
                Why we started building Wuuri in Conakry.
              </h2>

              <p className="text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                Most AI products still trip over our accents, scramble Adlam and N&apos;Ko text, and assume everyone has steady fiber internet plus a foreign Visa card. I started WurieAI under{" "}
                <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  WurieGroup SAS
                </span>{" "}
                so students, nurses, port teams, and developers across Guinea and West Africa have voice and document tools in our own languages, payable in Guinean Francs with Orange Money or hosted directly on local servers.
              </p>

              <div className="grid grid-cols-1 gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-5 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    Direct to Hassana Diallo
                  </p>
                  <a
                    href="mailto:hassana.diallo.wuuri@gmail.com"
                    className="mt-1 block text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#2836D8] dark:hover:text-[#5B76FF]"
                  >
                    hassana.diallo.wuuri@gmail.com
                  </a>
                </div>
                <div>
                  <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    Team &amp; Pilot Inquiries
                  </p>
                  <a
                    href="mailto:lab@wurieai.com"
                    className="mt-1 block text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#2836D8] dark:hover:text-[#5B76FF]"
                  >
                    lab@wurieai.com
                  </a>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-semibold">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-1.5 text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                >
                  <span>Read more about WurieGroup</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <span className="text-[#CDD3E0] dark:text-white/20">·</span>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                >
                  <span>Founder Desk</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {/* Field Tools */}
          <div>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  Tools We Ship
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]">
                  Four apps built on the same voice and document core.
                </h2>
              </div>
              <Link
                to="/apps"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
              >
                <span>See all 6 tools</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 divide-y divide-[#E3E6EE] dark:divide-white/10 border-y border-[#E3E6EE] dark:border-white/10 md:grid-cols-2 md:divide-x">
              {featuredApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedApp(app)}
                  className="group flex flex-col justify-between bg-transparent p-7 sm:p-8 text-left transition-colors hover:bg-white dark:hover:bg-[#11131A] cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs text-[#6B7280] dark:text-[#7B8498]">
                      <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                        {app.category}
                      </span>
                      <span>{app.status}</span>
                    </div>
                    <h3 className="mt-4 font-display text-2xl font-semibold text-[#0F1420] dark:text-[#F4F6FA] group-hover:text-[#2836D8] dark:group-hover:text-[#5B76FF] transition-colors">
                      {app.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      {app.tagline}
                    </p>
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-[#E3E6EE] dark:border-white/10 pt-4 text-xs">
                    <span className="text-[#6B7280] dark:text-[#7B8498]">
                      {app.deploymentMode}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0F1420] dark:text-[#F4F6FA] group-hover:text-[#2836D8] dark:group-hover:text-[#5B76FF]">
                      <span>Details</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Direct Answers & Common Questions (GEO + Search Extractable) */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#0D0F16] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
            Quick Answers
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
            Common questions about Wuuri, Orange Money, and offline clinics.
          </h2>

          <dl className="mt-8 divide-y divide-[#E3E6EE] dark:divide-white/10 border-y border-[#E3E6EE] dark:border-white/10">
            {FAQ_ITEMS.map((item) => (
              <div key={item.question} className="py-6">
                <dt className="font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA] sm:text-lg">
                  {item.question}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-base">
                  {item.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 8. Quiet Closing Invitation */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-4xl text-balance">
            Open Wuuri in your browser, or talk to us about hosting.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-[#4E5668] dark:text-[#9CA5B8]">
            Try voice, Adlam and N&apos;Ko writing, and paper scanning for free, or book a call to install WurieAI on your own clinic or site server.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/wuuri">
              <Button size="lg" variant="accent" className="h-11 rounded-xl px-6 text-sm whitespace-nowrap shrink-0">
                <span>Try Wuuri Free</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              size="lg"
              variant="outline"
              onClick={() => onOpenPilot()}
              className="h-11 rounded-xl px-6 text-sm whitespace-nowrap shrink-0"
            >
              Book a Team Pilot
            </Button>
          </div>
        </div>
      </section>

      <AppDetailSheet
        app={selectedApp}
        onClose={() => setSelectedApp(null)}
        onRequestPilot={(appName) => onOpenPilot(appName)}
      />
    </div>
  );
}
