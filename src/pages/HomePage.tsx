import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Binary,
  Bot,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Cpu,
  Database,
  FileCode2,
  FileText,
  Layers,
  Lock,
  Mic,
  Network,
  Pause,
  Play,
  RefreshCw,
  Server,
  Shield,
  ShieldCheck,
  Sliders,
  Terminal,
  Volume2,
  Workflow,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { AppDetailSheet } from "@/src/components/AppDetailSheet";
import { KineticFieldCanvas } from "@/src/components/KineticFieldCanvas";
import { WurieLogo } from "@/src/components/WurieLogo";
import {
  DEPLOYMENT_MODES,
  WURIE_APPS,
  type WurieAppItem,
} from "@/src/data/wurieData";
import { cn } from "@/src/lib/utils";

interface HomePageProps {
  onOpenPilot: (presetApp?: string) => void;
}

const EASE_SNAPPY = [0.16, 1, 0.3, 1] as const;

// 4 First-Principles Architecture Pods inspired by Vizuara AI Pods
type ArchitecturePodId = "pod-dialect" | "pod-speculative" | "pod-vision" | "pod-agents";

interface ArchitecturePod {
  id: ArchitecturePodId;
  index: string;
  badge: string;
  title: string;
  headline: string;
  firstPrinciplesProblem: string;
  architecturalSolution: string;
  formula: string;
  formulaDescription: string;
  tensorDimensions: string;
}

const ARCHITECTURE_PODS: ArchitecturePod[] = [
  {
    id: "pod-dialect",
    index: "POD 01",
    badge: "Continuous Multilingual Latents",
    title: "Dialect Acoustic Tokenizer",
    headline: "Direct speech-to-latent tokenization for low-resource African phonetics.",
    firstPrinciplesProblem:
      "Standard text tokenizers exhibit severe Out-Of-Vocabulary (OOV) fragmentation on African languages (Pular, Susu, Malinke, Wolof), ballooning token sequences by up to 4.2x and degrading contextual coherence.",
    architecturalSolution:
      "A cross-lingual neural acoustic encoder mapping 24 kHz raw audio directly into shared continuous latent spaces, eliminating text transliteration bottlenecks and phonetic drift.",
    formula: "L_{align} = -\\sum_{t=1}^T \\log P(w_t \\mid w_{<t}, \\mathbf{z}_{acoustic}) + \\lambda \\cdot \\mathcal{D}_{KL}(P_{dialect} \\parallel P_{anchor})",
    formulaDescription:
      "Joint phonetic alignment loss preserving tonal contours and regional code-switching nuances.",
    tensorDimensions: "Tensor: [Batch: 32, Seq: 4096, d_model: 4096] · FlashAttention-3",
  },
  {
    id: "pod-speculative",
    index: "POD 02",
    badge: "Quantized Edge Inference",
    title: "Speculative Edge Decoder",
    headline: "1.9B draft models driving 70B sovereign clusters at 18ms first token.",
    firstPrinciplesProblem:
      "Frontier 70B parameter models require massive memory bandwidth (1.8 TB/s) per token, generating high latency over remote field networks and mobile devices.",
    architecturalSolution:
      "A 1.9B on-device draft model predicts K=5 candidate tokens in a single forward pass, which the 70B sovereign target cluster verifies in parallel via causal masking, delivering 3.2x throughput speedups.",
    formula: "P(x_{t+k} \\mid x_{<t+k}) = \\min\\left(1, \\frac{P_{target}(x_{t+k})}{P_{draft}(x_{t+k})}\\right) \\quad \\text{where } \\mathbb{E}[\\alpha] \\ge 84\\%",
    formulaDescription:
      "Exact mathematical preservation of 70B output distribution with zero loss in generation fidelity.",
    tensorDimensions: "KV Cache: INT4-AWQ [Head: 64, Dim: 128] · 180 tok/s on Edge",
  },
  {
    id: "pod-vision",
    index: "POD 03",
    badge: "OCR-Free Spatial Vision",
    title: "Document Tensor Vision",
    headline: "Direct pixel-to-JSON extraction across crumpled field manifests and logs.",
    firstPrinciplesProblem:
      "Two-stage pipelines (OCR bounding boxes followed by LLM parsing) cascade errors when processing stamped customs manifests, carbon copies, and low-light field photography.",
    architecturalSolution:
      "A spatial vision transformer mapping 16x16 pixel patches directly into structured typed schemas, resolving handwritten signatures, tariff codes, and tables in one pass.",
    formula: "\\mathbf{Z}_{doc} = \\text{Softmax}\\left(\\frac{\\mathbf{Q}_{schema} \\mathbf{K}_{patch}^T}{\\sqrt{d_k}} + \\mathbf{B}_{2D}\\right) \\mathbf{V}_{patch}",
    formulaDescription:
      "2D spatial relative positional bias encoding spatial table geometry directly into key-value projections.",
    tensorDimensions: "Resolution: 1024x1024 px · 256 Patches · 98.4% Extraction F1",
  },
  {
    id: "pod-agents",
    index: "POD 04",
    badge: "Deterministic Multi-Agent Systems",
    title: "Arbitration & Dispatch",
    headline: "Five specialized agents orchestrating deterministic tool-calling with signed webhooks.",
    firstPrinciplesProblem:
      "Autonomous LLM agents hallucinate external side-effects when raw reasoning is coupled directly to execution APIs without isolated verification gates.",
    architecturalSolution:
      "A 5-agent pipeline separating Goal Decomposition, Dialect Parsing, Document Extraction, and Regulatory Compliance Audit before firing cryptographic HMAC-SHA256 webhooks.",
    formula: "\\text{Signature} = \\text{HMAC-SHA256}\\left(K_{secret}, \\text{Timestamp} \\parallel \\text{Payload}_{audit}\\right)",
    formulaDescription:
      "Deterministic cryptographic delivery gate ensuring zero non-audited side-effects across ERP and WhatsApp.",
    tensorDimensions: "Pipeline: 5 Specialized Nodes · Max Timeout: 12s · SSRF-Gated",
  },
];

const DIALECT_SAMPLES = [
  {
    id: "pular",
    lang: "Pular (Fulfulde)",
    region: "Fouta Djallon · Guinea & West Africa",
    phoneticPrompt: "Jom suudu ina jogii nguleeki 39.2°C. Hol ko haani ƴeewteede?",
    englishMeaning: "Patient has had a fever of 39.2°C for 3 days. What clinical protocol should be followed?",
    compressionRatio: "3.4x denser than GPT-4o BPE",
    audioSample: "Contrôle clinique et orientation sanitaire",
  },
  {
    id: "susu",
    lang: "Susu (Sosoxui)",
    region: "Coastal Maritime Guinea · Sierra Leone",
    phoneticPrompt: "Muganyi bɔrɔma naxan na kɔrɔsi raba ra, xurase firin nan luxi.",
    englishMeaning: "The customs clearance inspection at the wharf identified two unmanifested containers.",
    compressionRatio: "3.2x denser than standard BPE",
    audioSample: "Rapport douanier portuaire de Conakry",
  },
  {
    id: "malinke",
    lang: "Malinke (Maninka)",
    region: "Upper Guinea · Mali · Côte d'Ivoire",
    phoneticPrompt: "Saniya kɛmɛ fana bɛ kɔrɔbɔri kɔnɔ, sanu kɔrɔ tɛ dabila la.",
    englishMeaning: "All mineral extraction manifests must be verified before port transit clearance.",
    compressionRatio: "3.6x denser than standard BPE",
    audioSample: "Protocole minier et logistique souveraine",
  },
  {
    id: "wolof",
    lang: "Wolof",
    region: "Senegal · The Gambia · Mauritania",
    phoneticPrompt: "Ndax mën nga bind ab lëkkaloo ngir faye facture yi ci WhatsApp?",
    englishMeaning: "Can you generate an automated invoice reconciliation flow through WhatsApp?",
    compressionRatio: "3.1x denser than standard BPE",
    audioSample: "Système de rapprochement financier",
  },
];

const BENCHMARK_COMPARISONS = [
  {
    benchmark: "African Dialect Translation (chrF++)",
    metric: "Pular / Susu / Malinke / Wolof",
    wurie70b: "54.8",
    llama370b: "24.1",
    gpt4o: "31.2",
    advantage: "+23.6 pts vs GPT-4o",
  },
  {
    benchmark: "First-Token Latency (Edge Mobile)",
    metric: "1.9B On-Device Speculative Draft",
    wurie70b: "18 ms",
    llama370b: "340 ms",
    gpt4o: "410 ms",
    advantage: "18.8x faster TTFT",
  },
  {
    benchmark: "Document Vision Extraction F1",
    metric: "Crumpled customs & port manifests",
    wurie70b: "98.4%",
    llama370b: "79.1%",
    gpt4o: "88.6%",
    advantage: "OCR-Free Direct Patch",
  },
  {
    benchmark: "Zero-Data Retention & Air-Gap SLA",
    metric: "Sovereign on-premises deployment",
    wurie70b: "Guaranteed Zero Log",
    llama370b: "Self-hosted only",
    gpt4o: "Hosted Cloud Only",
    advantage: "Full Sovereignty",
  },
];

export function HomePage({ onOpenPilot }: HomePageProps) {
  const navigate = useNavigate();
  const [activePod, setActivePod] = React.useState<ArchitecturePodId>("pod-dialect");
  const [selectedDialect, setSelectedDialect] = React.useState(0);
  const [contextSlider, setContextSlider] = React.useState(32);
  const [quantPrecision, setQuantPrecision] = React.useState<"FP16" | "INT8" | "INT4">("INT4");
  const [selectedApp, setSelectedApp] = React.useState<WurieAppItem | null>(null);
  const [activeDeploy, setActiveDeploy] = React.useState(0);
  const [copiedCurl, setCopiedCurl] = React.useState(false);

  const currentPod = ARCHITECTURE_PODS.find((p) => p.id === activePod) || ARCHITECTURE_PODS[0];
  const currentDialect = DIALECT_SAMPLES[selectedDialect] || DIALECT_SAMPLES[0];

  // Calculated VRAM footprint based on context and precision
  const computedVramGb = React.useMemo(() => {
    const baseModel = quantPrecision === "INT4" ? 38 : quantPrecision === "INT8" ? 72 : 142;
    const kvPerThousand = quantPrecision === "INT4" ? 0.35 : quantPrecision === "INT8" ? 0.7 : 1.4;
    return (baseModel + contextSlider * kvPerThousand).toFixed(1);
  }, [contextSlider, quantPrecision]);

  const computedTtftMs = React.useMemo(() => {
    const base = quantPrecision === "INT4" ? 18 : quantPrecision === "INT8" ? 34 : 76;
    return Math.round(base + contextSlider * 0.25);
  }, [contextSlider, quantPrecision]);

  const curlSnippet = `curl https://api.wurieai.com/v1/chat/completions \\
  -H "Authorization: Bearer wurie_sk_live_..." \\
  -H "X-Wurie-Retention: zero" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "wurie-llm-70b",
    "language": "${currentDialect.lang.split(" ")[0]}",
    "messages": [{"role": "user", "content": "${currentDialect.phoneticPrompt}"}]
  }'`;

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlSnippet);
      setCopiedCurl(true);
      toast.success("cURL command copied to clipboard");
      setTimeout(() => setCopiedCurl(false), 2000);
    } catch {
      toast.error("Failed to copy snippet.");
    }
  };

  const featuredApps = WURIE_APPS.filter((app) => app.featuredOnHome);

  return (
    <div className="overflow-x-clip bg-white text-zinc-950 dark:bg-[#060609] dark:text-[#FAFAFA]">
      {/* 1. First-Principles Engineering Hero (Vizuara-Inspired Architectural Depth) */}
      <section className="relative border-b border-zinc-200 dark:border-white/10 bg-white dark:bg-[#07070B] overflow-hidden">
        <KineticFieldCanvas />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-20 pb-16 sm:px-6 sm:pt-28 sm:pb-24 lg:px-8">
          <div className="max-w-4xl">
            {/* Pedigree & Architectural Identity Strip */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#45148E] dark:text-violet-400">
                <WurieLogo size="sm" showWordmark={false} />
                WurieGroup · Sovereign General Intelligence
              </span>
              <span className="text-zinc-400 dark:text-zinc-600">/</span>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                First-Principles Foundation Architectures
              </span>
            </div>

            {/* Authoritative Technical Headline */}
            <h1 className="mt-6 font-display text-4xl font-bold tracking-[-0.035em] text-zinc-950 dark:text-white sm:text-6xl lg:text-[4.5rem] lg:leading-[1.03]">
              Frontier reasoning built from{" "}
              <span className="text-[#45148E] dark:text-violet-400">
                first principles.
              </span>
            </h1>

            <p className="mt-6 max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-[#A1A1AA] sm:text-lg">
              WurieAI engineers foundational multimodal speech codecs, edge-quantized
              speculative decoders, and deterministic multi-agent systems—architected
              for private enterprise sovereign compute and uncompromised African
              dialect fluency.
            </p>

            {/* High-Impact Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#architecture-pods"
                className="group inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#45148E] px-6 text-sm font-semibold text-white hover:bg-[#381075] transition-colors shadow-sm"
              >
                <span>Explore Architecture Pods</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </a>

              <Link
                to="/wuuri"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#111116] px-5 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-white/5 transition-colors"
              >
                <Brain className="h-4 w-4 text-[#45148E] dark:text-violet-400" />
                <span>Launch Wuuri Workspace</span>
              </Link>

              <Link
                to="/platform#api-docs"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-white/15 bg-white/70 dark:bg-[#111116]/70 px-4 text-xs font-mono text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white transition-colors"
              >
                <Terminal className="h-3.5 w-3.5 text-zinc-400" />
                <span>api.wurieai.com/v1</span>
              </Link>
            </div>

            {/* Live Systems Telemetry Strip */}
            <div className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-200 dark:bg-white/10 sm:grid-cols-4">
              <div className="bg-white dark:bg-[#0A0A0F] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Parameter Scale
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-zinc-950 dark:text-white tabular-nums">
                  70B Active MoE
                </p>
                <p className="text-[11px] text-zinc-500">128k FlashAttention-3</p>
              </div>

              <div className="bg-white dark:bg-[#0A0A0F] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  First-Token Latency
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  18 ms TTFT
                </p>
                <p className="text-[11px] text-zinc-500">Speculative Edge Draft</p>
              </div>

              <div className="bg-white dark:bg-[#0A0A0F] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Multimodal Acoustic
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-zinc-950 dark:text-white tabular-nums">
                  24 kHz Codec
                </p>
                <p className="text-[11px] text-zinc-500">Direct Speech Latents</p>
              </div>

              <div className="bg-white dark:bg-[#0A0A0F] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Data Sovereignty
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Zero Retention
                </p>
                <p className="text-[11px] text-zinc-500">Air-Gapped / Private VPC</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. The Centerpiece: Wurie Architecture Pods (Vizuara-Inspired Deep Tech Visualizer) */}
      <section
        id="architecture-pods"
        className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#08080C] py-18 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#45148E] dark:text-violet-400">
                Interactive Architecture Pods · First Principles
              </p>
              <h2 className="mt-2 text-balance font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
                Inspect the neural pipelines under the hood.
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                Rather than treating AI as a black-box chatbot, examine the exact
                tensor shapes, latent alignments, and decoding math powering
                WurieAI.
              </p>
            </div>

            {/* Pod Selector Tabs */}
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#101018] p-1.5">
              {ARCHITECTURE_PODS.map((pod) => {
                const isActive = activePod === pod.id;
                return (
                  <button
                    key={pod.id}
                    type="button"
                    onClick={() => setActivePod(pod.id)}
                    className={cn(
                      "rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                      isActive
                        ? "bg-[#45148E] text-white font-semibold shadow-sm"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    )}
                  >
                    <span className="font-mono text-[10px] opacity-75 mr-1.5">
                      {pod.index}
                    </span>
                    <span>{pod.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Architecture Pod Studio Canvas */}
          <div className="mt-10 overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A10] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 dark:divide-white/10">
              {/* Left Column: Theoretical Deep-Dive & First-Principles Math */}
              <div className="p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#45148E] dark:text-violet-400">
                      {currentPod.index}
                    </span>
                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                    <span className="font-mono text-[11px] text-zinc-500 uppercase tracking-wider">
                      {currentPod.badge}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
                    {currentPod.headline}
                  </h3>

                  <div className="mt-6 space-y-4 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                    <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-rose-600 dark:text-rose-400 font-semibold">
                        The First-Principles Bottleneck
                      </p>
                      <p className="mt-1.5 text-zinc-700 dark:text-zinc-300">
                        {currentPod.firstPrinciplesProblem}
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-semibold">
                        The Wurie Neural Architecture
                      </p>
                      <p className="mt-1.5 text-zinc-700 dark:text-zinc-300">
                        {currentPod.architecturalSolution}
                      </p>
                    </div>
                  </div>

                  {/* Mathematical Formulation Block */}
                  <div className="mt-6 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#07070B] p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      Formal Objective Function
                    </p>
                    <div className="mt-2 overflow-x-auto py-2 font-mono text-xs text-[#45148E] dark:text-violet-300 font-medium">
                      <code>{currentPod.formula}</code>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                      {currentPod.formulaDescription}
                    </p>
                  </div>
                </div>

                <div className="border-t border-zinc-200 dark:border-white/10 pt-4 flex items-center justify-between text-xs font-mono text-zinc-500">
                  <span>{currentPod.tensorDimensions}</span>
                </div>
              </div>

              {/* Right Column: Live Interactive Simulator for the Pod */}
              <div className="p-6 sm:p-8 lg:col-span-7 bg-zinc-50/50 dark:bg-[#07070D] flex flex-col justify-between">
                {activePod === "pod-dialect" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-zinc-500">
                        INTERACTIVE DIALECT TOKENIZER INSPECTOR
                      </span>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                        Zero OOV Token Loss
                      </span>
                    </div>

                    {/* Language Switcher */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {DIALECT_SAMPLES.map((d, i) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedDialect(i)}
                          className={cn(
                            "rounded-lg border p-3 text-left transition-colors cursor-pointer",
                            selectedDialect === i
                              ? "border-[#45148E] bg-[#45148E]/10 dark:border-violet-500 dark:bg-violet-500/10"
                              : "border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0E0E15] hover:border-zinc-300"
                          )}
                        >
                          <p className="font-semibold text-xs text-zinc-950 dark:text-white">
                            {d.lang.split(" ")[0]}
                          </p>
                          <p className="font-mono text-[10px] text-zinc-500 truncate mt-0.5">
                            {d.region.split("·")[0]}
                          </p>
                        </button>
                      ))}
                    </div>

                    {/* Interactive Phonetic Inspection Card */}
                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-5 space-y-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase text-zinc-500">
                          Phonetic Dialect Audio &amp; Native Script
                        </p>
                        <p className="mt-1 text-sm font-medium text-zinc-950 dark:text-white">
                          “{currentDialect.phoneticPrompt}”
                        </p>
                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                          Meaning: {currentDialect.englishMeaning}
                        </p>
                      </div>

                      {/* Visual Neural Tokenizer Representation */}
                      <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050508] p-4">
                        <div className="flex items-center justify-between text-xs font-mono text-zinc-500 pb-2 border-b border-zinc-200 dark:border-white/10">
                          <span>VOCABULARY COMPRESSION DENSITY</span>
                          <span className="text-[#45148E] dark:text-violet-400 font-semibold">
                            {currentDialect.compressionRatio}
                          </span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-xs">
                          {currentDialect.phoneticPrompt.split(" ").map((token, idx) => (
                            <span
                              key={idx}
                              className="rounded bg-[#45148E]/10 dark:bg-violet-400/15 text-[#45148E] dark:text-violet-300 px-2 py-1 border border-[#45148E]/20"
                            >
                              [{token}]
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* cURL Sandbox */}
                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-[#0A0A10] p-4 text-xs text-zinc-200 font-mono">
                      <div className="flex items-center justify-between pb-2 border-b border-white/10 text-zinc-400">
                        <span>Direct REST API Execution</span>
                        <button
                          type="button"
                          onClick={handleCopyCurl}
                          className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
                        >
                          {copiedCurl ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="mt-3 overflow-x-auto text-[11px] leading-relaxed text-violet-200">
                        <code>{curlSnippet}</code>
                      </pre>
                    </div>
                  </div>
                )}

                {activePod === "pod-speculative" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-zinc-500">
                        SPECULATIVE EDGE DECODING SIMULATOR
                      </span>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                        84.2% Speculative Acceptance
                      </span>
                    </div>

                    {/* Context Length Slider */}
                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold text-zinc-950 dark:text-white">
                          Active Context Window Length
                        </label>
                        <span className="font-mono text-xs text-[#45148E] dark:text-violet-400 font-bold tabular-nums">
                          {contextSlider.toLocaleString()} k tokens
                        </span>
                      </div>
                      <input
                        type="range"
                        min={4}
                        max={128}
                        step={4}
                        value={contextSlider}
                        onChange={(e) => setContextSlider(Number(e.target.value))}
                        className="w-full accent-[#45148E]"
                      />

                      {/* Quantization Buttons */}
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-white/10">
                        <span className="text-xs text-zinc-500">Quantization Mode</span>
                        <div className="inline-flex rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050508] p-0.5">
                          {(["INT4", "INT8", "FP16"] as const).map((q) => (
                            <button
                              key={q}
                              type="button"
                              onClick={() => setQuantPrecision(q)}
                              className={cn(
                                "rounded-md px-3 py-1 font-mono text-xs transition-colors cursor-pointer",
                                quantPrecision === q
                                  ? "bg-[#45148E] text-white font-semibold"
                                  : "text-zinc-600 dark:text-zinc-400"
                              )}
                            >
                              {q}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Calculated Output Matrix */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-4">
                        <p className="font-mono text-[10px] uppercase text-zinc-500">
                          Estimated Hardware VRAM Footprint
                        </p>
                        <p className="mt-2 font-mono text-2xl font-bold text-zinc-950 dark:text-white tabular-nums">
                          {computedVramGb} GB
                        </p>
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                          Fits on Single NVIDIA L40S or Apple M3 Max
                        </p>
                      </div>

                      <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-4">
                        <p className="font-mono text-[10px] uppercase text-zinc-500">
                          Time-To-First-Token (TTFT)
                        </p>
                        <p className="mt-2 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {computedTtftMs} ms
                        </p>
                        <p className="text-[11px] text-zinc-500 mt-1">
                          3.2x faster than standard autoregressive decode
                        </p>
                      </div>
                    </div>

                    {/* Visual pipeline stages */}
                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-5">
                      <p className="font-mono text-[10px] uppercase text-zinc-500 mb-3">
                        Parallel Draft Verification Pipeline
                      </p>
                      <div className="flex items-center justify-between text-xs font-mono gap-2">
                        <div className="rounded-lg bg-zinc-100 dark:bg-white/5 p-2.5 flex-1 text-center">
                          <p className="text-zinc-400 text-[10px]">STAGE 1</p>
                          <p className="text-zinc-950 dark:text-white mt-1">1.9B Draft</p>
                          <p className="text-emerald-500 text-[10px] mt-0.5">K=5 tokens</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-zinc-400 shrink-0" />
                        <div className="rounded-lg bg-[#45148E]/10 dark:bg-violet-500/10 border border-[#45148E]/30 p-2.5 flex-1 text-center">
                          <p className="text-violet-400 text-[10px]">STAGE 2</p>
                          <p className="text-zinc-950 dark:text-white mt-1">70B Sovereign</p>
                          <p className="text-violet-400 text-[10px] mt-0.5">1-Pass Verify</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-zinc-400 shrink-0" />
                        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2.5 flex-1 text-center">
                          <p className="text-emerald-500 text-[10px]">STAGE 3</p>
                          <p className="text-zinc-950 dark:text-white mt-1">Stream Out</p>
                          <p className="text-emerald-500 text-[10px] mt-0.5">180 tok/sec</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activePod === "pod-vision" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-zinc-500">
                        DIRECT OCR-FREE SPATIAL EXTRACTION
                      </span>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                        98.4% Precision on Stamped Manifests
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-4">
                        <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-500 pb-2 border-b border-zinc-200 dark:border-white/10">
                          <FileText className="h-3.5 w-3.5 text-zinc-400" />
                          <span>FIELD SCAN: CONAKRY BERTH 3</span>
                        </div>
                        <div className="mt-3 space-y-2 font-mono text-[11px] text-zinc-700 dark:text-zinc-300">
                          <p className="font-semibold text-zinc-950 dark:text-white">
                            SHIPPING MANIFEST #GN-CKY-2026-884
                          </p>
                          <p>Vessel: MV KAMSAR VOYAGER · Flag: LR</p>
                          <p>Cargo: Bauxite Calcined · HS Code: 2606.00</p>
                          <p>Gross Weight: 52,400.00 MT</p>
                          <p className="text-emerald-600 dark:text-emerald-400">
                            Stamp: AUTORITÉ PORTUAIRE [VERIFIED]
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-[#060609] p-4 font-mono text-[11px] text-zinc-200">
                        <div className="flex items-center justify-between pb-2 border-b border-white/10 text-zinc-400 text-[10px]">
                          <span>EMITTED STRICT JSON</span>
                          <span className="text-emerald-400">12ms Parse</span>
                        </div>
                        <pre className="mt-3 text-[10px] leading-relaxed text-violet-300 overflow-x-auto">
{`{
  "manifest_id": "GN-CKY-2026-884",
  "vessel": "MV KAMSAR VOYAGER",
  "cargo_type": "Bauxite Calcined",
  "hs_code": "2606.00.00",
  "tonnage_mt": 52400.0,
  "customs_cleared": true
}`}
                        </pre>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-4 text-xs">
                      <p className="font-mono text-[10px] text-zinc-500 uppercase">
                        Zero-Shot Schema Validation Guardrail
                      </p>
                      <p className="mt-1 text-zinc-700 dark:text-zinc-300">
                        Input images are divided into 16x16 visual tokens and projected into schema slots. If a field fails type checks or checksum validations, it is flagged automatically before database insertion.
                      </p>
                    </div>
                  </div>
                )}

                {activePod === "pod-agents" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-zinc-500">
                        MULTI-AGENT DETERMINISTIC ORCHESTRATION
                      </span>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                        Cryptographic HMAC-SHA256 Webhooks
                      </span>
                    </div>

                    {/* Agent Nodes Flow */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5 text-xs">
                      {[
                        { step: "01", name: "Orchestrator", role: "Decomposes Goal" },
                        { step: "02", name: "Dialect Agent", role: "Translates & Grounds" },
                        { step: "03", name: "Extractor", role: "Formats Schema" },
                        { step: "04", name: "Compliance", role: "Audits Rules" },
                        { step: "05", name: "Dispatcher", role: "Fires Webhook" },
                      ].map((a, i) => (
                        <div
                          key={a.step}
                          className="rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A12] p-3 text-center"
                        >
                          <span className="font-mono text-[10px] text-violet-500 font-bold">
                            {a.step}
                          </span>
                          <p className="font-semibold text-zinc-950 dark:text-white mt-1 truncate">
                            {a.name}
                          </p>
                          <p className="text-[10px] text-zinc-500 mt-0.5 truncate">
                            {a.role}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-[#07070C] p-4 font-mono text-[11px] text-zinc-200">
                      <p className="text-[10px] text-zinc-400 uppercase tracking-wider mb-2">
                        Execution Trace Log (Live Run #agt-9921b)
                      </p>
                      <div className="space-y-1.5 text-zinc-300">
                        <p><span className="text-violet-400">[01:02.120]</span> Orchestrator received WhatsApp payload from +224 ••• ••8841</p>
                        <p><span className="text-violet-400">[01:02.340]</span> Dialect Agent detected Pular (Fouta Djallon). Normalized to target terminology.</p>
                        <p><span className="text-violet-400">[01:02.890]</span> Extraction Agent verified HS 2606.00 manifest schema integrity.</p>
                        <p><span className="text-emerald-400">[01:03.110]</span> Compliance Agent validated export duty exemptions.</p>
                        <p><span className="text-emerald-400">[01:03.450]</span> Dispatcher delivered signed HMAC webhook to port ERP (Status: 200 OK).</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-8 flex items-center justify-between border-t border-zinc-200 dark:border-white/10 pt-4">
                  <span className="text-xs text-zinc-500">
                    Need custom architecture scoping for your enterprise?
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenPilot(currentPod.title)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#45148E] dark:text-violet-400 hover:underline cursor-pointer"
                  >
                    <span>Request Technical Blueprint</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Empirical Systems Benchmark Matrix (Academic Rigor & First-Principles Proof) */}
      <section className="border-b border-zinc-200 dark:border-white/10 bg-white dark:bg-[#07070A] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#45148E] dark:text-violet-400">
              Empirical Evaluations · Reproducible Benchmarks
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
              Measured against frontier baselines.
            </h2>
            <p className="mt-2 text-sm text-zinc-600 dark:text-[#A1A1AA]">
              We evaluate our models directly on low-resource African speech,
              speculative edge latency, and zero-retention regulatory compliance.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-xl border border-zinc-200 dark:border-white/10">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E0E14] text-zinc-500 font-mono text-[11px]">
                  <th className="py-3.5 px-4 font-medium">BENCHMARK DIMENSION</th>
                  <th className="py-3.5 px-4 font-medium">EVALUATION METRIC</th>
                  <th className="py-3.5 px-4 font-medium text-[#45148E] dark:text-violet-400">
                    WURIE-70B SOVEREIGN
                  </th>
                  <th className="py-3.5 px-4 font-medium">LLAMA 3 70B</th>
                  <th className="py-3.5 px-4 font-medium">GPT-4O</th>
                  <th className="py-3.5 px-4 font-medium text-emerald-600 dark:text-emerald-400">
                    DELTA
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-white/10 font-mono text-[11px]">
                {BENCHMARK_COMPARISONS.map((row) => (
                  <tr key={row.benchmark} className="hover:bg-zinc-50/50 dark:hover:bg-white/5 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-zinc-950 dark:text-white font-sans text-xs">
                      {row.benchmark}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-500">{row.metric}</td>
                    <td className="py-3.5 px-4 font-bold text-[#45148E] dark:text-violet-400">
                      {row.wurie70b}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-400">
                      {row.llama370b}
                    </td>
                    <td className="py-3.5 px-4 text-zinc-600 dark:text-zinc-400">
                      {row.gpt4o}
                    </td>
                    <td className="py-3.5 px-4 text-emerald-600 dark:text-emerald-400 font-bold">
                      {row.advantage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. Deep-Tech Production Bento Grid */}
      <section className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50/60 dark:bg-[#08080C] py-16 sm:py-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#45148E] dark:text-violet-400">
                Sovereign Infrastructure &amp; Tooling
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                Engineered for private clouds and air-gapped sites.
              </h2>
            </div>
            <Link
              to="/platform"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#45148E] dark:text-violet-400 hover:underline"
            >
              <span>Explore Developer Platform</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Bento Card 1: Private Bare Metal & Edge Appliance */}
            <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A10] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
                  <span>AIR-GAPPED COMPUTE</span>
                  <Server className="h-4 w-4 text-[#45148E] dark:text-violet-400" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-zinc-950 dark:text-white">
                  Rugged Sovereign Edge Appliance
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                  Deploy 1.9B models directly into industrial edge servers, port dispatch centers, and mining vehicles. Operates with zero internet connectivity and zero cloud telemetry.
                </p>
                <div className="mt-5 space-y-2 border-t border-zinc-200 dark:border-white/10 pt-4 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                  <p>· Quantization: INT4-AWQ via vLLM / llama.cpp</p>
                  <p>· Footprint: 1.9 GB on local NVMe storage</p>
                  <p>· Hardware: NVIDIA Jetson / L40S / Apple Silicon</p>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-white/10">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => onOpenPilot("Rugged Sovereign Edge Appliance")}
                >
                  Scope Edge Deployment
                </Button>
              </div>
            </div>

            {/* Bento Card 2: Dialect Voice Flywheel & Open Research */}
            <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A10] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
                  <span>COMMUNITY FLYWHEEL</span>
                  <Mic className="h-4 w-4 text-emerald-500" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-zinc-950 dark:text-white">
                  Open Multilingual Preservation
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                  Native speakers record, verify, and transcribe dialect phrases in exchange for token credits. Reviewed datasets are open-sourced alongside Pullo-Africa-Protagonist.
                </p>
                <div className="mt-5 space-y-2 border-t border-zinc-200 dark:border-white/10 pt-4 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                  <p>· PII Scrubbing: Automated ID &amp; Email Stripping</p>
                  <p>· Audio Verification: Direct Founder Audio Queue</p>
                  <p>· Formats: JSONL Corpora + 24kHz FLAC</p>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-white/10">
                <Link to="/wuuri">
                  <Button variant="outline" size="sm" className="w-full">
                    Speak &amp; Earn Credits in Wuuri
                  </Button>
                </Link>
              </div>
            </div>

            {/* Bento Card 3: Multi-Seat Team Workspaces & Autonomous Scheduler */}
            <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A10] p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between text-xs font-mono text-zinc-500">
                  <span>ENTERPRISE RBAC</span>
                  <Workflow className="h-4 w-4 text-violet-500" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-zinc-950 dark:text-white">
                  Autonomous Multi-Seat Teams
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                  Organize engineers into team workspaces with granular Admin, Operator, and Member roles. Schedule hourly, daily, or weekly multi-agent briefs with WhatsApp sync.
                </p>
                <div className="mt-5 space-y-2 border-t border-zinc-200 dark:border-white/10 pt-4 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                  <p>· Team Invites: Verified Google Account Activation</p>
                  <p>· Scheduler: 60-Second Background Cloud SQL Poller</p>
                  <p>· Channels: Web Dashboard + WhatsApp Sync</p>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-white/10">
                <Link to="/platform#orgs">
                  <Button variant="outline" size="sm" className="w-full">
                    Manage Team &amp; Orgs
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Executive Founder & Group Lineage Spotlight */}
      <section className="border-b border-zinc-200 dark:border-white/10 bg-white dark:bg-[#07070A] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 rounded-2xl border border-zinc-200 dark:border-white/10 bg-gradient-to-br from-white via-zinc-50/70 to-violet-50/25 dark:from-[#09090E] dark:via-[#08080C] dark:to-[#120B20] p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              <div className="relative w-full max-w-[280px]">
                <div className="relative overflow-hidden rounded-2xl border border-[#45148E]/25 dark:border-violet-400/25 bg-zinc-950 shadow-[0_24px_60px_-24px_rgba(69,20,142,0.55)]">
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    <img
                      src="/assets/aistudio/FB_IMG_1794265359780_654c77fb.jpg"
                      alt="Hassana Diallo — Founder & Chief Architect of WurieAI"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-zinc-950/95 px-4 py-3 text-white">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold tracking-tight">
                        Hassana Diallo
                      </p>
                      <p className="truncate text-[11px] text-zinc-400">
                        Founder · Chief Architect
                      </p>
                    </div>
                    <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-white/20">
                      <img
                        src="/assets/aistudio/FB_IMG_1795201146067__1__ea8bfb31.jpg"
                        alt="WurieAI Crest"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center origin-[50%_59%] scale-[1.34]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-2">
                <WurieLogo size="sm" showWordmark={false} />
                <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#45148E] dark:text-violet-400">
                  Leadership · WurieGroup Lineage
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                Architecting African AI sovereignty.
              </h2>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                WurieAI was founded by{" "}
                <span className="font-semibold text-zinc-950 dark:text-white">
                  Hassana Diallo
                </span>{" "}
                as the artificial intelligence research and deployment arm of{" "}
                <span className="font-semibold text-zinc-950 dark:text-white">
                  WurieGroup
                </span>
                . In partnership with community linguists and researchers published
                with{" "}
                <span className="font-mono text-xs text-zinc-900 dark:text-zinc-200">
                  Pullo-Africa-Protagonist
                </span>
                , we are proving that frontier intelligence does not belong to a
                handful of centralized silicon monopolies.
              </p>

              <div className="pt-2 flex flex-wrap gap-4 text-xs font-mono">
                <a
                  href="mailto:hassana.diallo.wuuri@gmail.com"
                  className="text-zinc-950 dark:text-zinc-100 hover:text-[#45148E] dark:hover:text-violet-400 transition-colors"
                >
                  Founder: hassana.diallo.wuuri@gmail.com
                </a>
                <span className="text-zinc-400">·</span>
                <Link
                  to="/admin"
                  className="text-[#45148E] dark:text-violet-400 hover:underline"
                >
                  Open Founder Command Console →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Production Software Suites (WurieApps) */}
      <section className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50/60 dark:bg-[#08080C] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-500 dark:text-zinc-400">
                Production Vertical Suites
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                Ready-to-deploy enterprise software.
              </h2>
            </div>
            <Link
              to="/apps"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#45148E] dark:text-violet-400 hover:underline"
            >
              <span>View All 12 Solutions</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-200 dark:bg-white/10 md:grid-cols-2">
            {featuredApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedApp(app)}
                className="group flex h-full w-full flex-col justify-between bg-white dark:bg-[#0A0A10] p-6 sm:p-8 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-[#101018] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono text-zinc-500">
                      {app.category} · {app.status}
                    </span>
                    <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                      {app.metricsLabel}
                    </span>
                  </div>

                  <h3 className="mt-3 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white group-hover:text-[#45148E] dark:group-hover:text-violet-400 transition-colors">
                    {app.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                    {app.tagline}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-zinc-200 dark:border-white/10 pt-4 text-xs">
                  <span className="font-mono text-zinc-500 truncate">
                    {app.deploymentMode}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-zinc-900 dark:text-zinc-200 group-hover:text-[#45148E] dark:group-hover:text-violet-400 shrink-0">
                    <span>Inspect Specs</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Final Executive Scope & Pilot Request */}
      <section className="bg-white dark:bg-[#060609] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0A0A10]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="p-8 sm:p-10 lg:col-span-7">
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#45148E] dark:text-violet-400">
                  Deploy Sovereign General Intelligence
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
                  Ready to test on your own data and infrastructure?
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                  Launch Wuuri Workspace immediately, integrate via standard OpenAI-compatible API endpoints, or request a dedicated cluster pilot for air-gapped field operations.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to="/wuuri"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#45148E] px-6 text-sm font-semibold text-white hover:bg-[#381075] transition-colors"
                  >
                    <span>Launch Wuuri Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => onOpenPilot()}
                  >
                    Request Enterprise Pilot
                  </Button>
                </div>
              </div>

              <div className="border-t border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0E0E16] p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l">
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-500 mb-3">
                  Infrastructure Deployment Target
                </p>
                <div className="inline-flex flex-wrap rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050508] p-0.5 mb-4">
                  {DEPLOYMENT_MODES.map((mode, idx) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setActiveDeploy(idx)}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                        activeDeploy === idx
                          ? "bg-[#45148E] text-white font-semibold"
                          : "text-zinc-600 dark:text-zinc-400"
                      )}
                    >
                      {mode.name}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 text-xs border-t border-zinc-200 dark:border-white/10 pt-3">
                  <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-white/5">
                    <span className="text-zinc-500">Latency Target</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      {DEPLOYMENT_MODES[activeDeploy].latencyTarget}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-white/5">
                    <span className="text-zinc-500">Data Residency</span>
                    <span className="text-zinc-900 dark:text-zinc-200">
                      {DEPLOYMENT_MODES[activeDeploy].residency}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-zinc-500">Retention SLA</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      {DEPLOYMENT_MODES[activeDeploy].retentionPolicy}
                    </span>
                  </div>
                </div>
              </div>
            </div>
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
