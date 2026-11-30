import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Cpu,
  FileScan,
  Mic,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { BenchmarkSection } from "@/src/components/BenchmarkSection";
import { Modal } from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";

type ReportCategory = "All" | "Speech" | "Document Vision" | "Edge & Safety";

interface ResearchReport {
  id: string;
  code: string;
  date: string;
  category: Exclude<ReportCategory, "All">;
  title: string;
  subtitle: string;
  abstract: string;
  playgroundHref: string;
  playgroundLabel: string;
  keyMetrics: { label: string; value: string }[];
  methodology: string[];
  limitations: string[];
  bibtex: string;
}

const RESEARCH_REPORTS: ResearchReport[] = [
  {
    id: "wuriespeech-v1-card",
    code: "TR-2026-01",
    date: "November 2026",
    category: "Speech",
    title: "WurieSpeech v1: Tonal & Code-Switched Acoustic Modeling at 88 dB Noise Floors",
    subtitle:
      "Conformer-CTC and neural prosody synthesis for global languages, regional dialects, and mid-sentence code-switching.",
    abstract:
      "Global automatic speech recognition pipelines degrade sharply when operators code-switch mid-sentence under heavy machinery noise. WurieSpeech v1 introduces phoneme-shared tonal adapters and synthetic acoustic augmentation trained across 14,000+ hours of multi-dialect field recordings.",
    playgroundHref: "/wuuri?tab=chat",
    playgroundLabel: "Test Voice in Wuuri",
    keyMetrics: [
      { label: "Multi-Dialect Clean Accuracy", value: "96.4%" },
      { label: "88 dB Industrial SNR", value: "94.2%" },
      { label: "Streaming TTFT", value: "180 ms" },
      { label: "Synthesis MOS", value: "4.42 / 5.0" },
    ],
    methodology: [
      "Dual-stream acoustic encoder isolating pitch contours for tonal disambiguation without inflating frame rate.",
      "Curriculum noise-mixing combining diesel drivetrain spectra, VHF radio static, and berth wind gusts.",
      "Sub-word unified lexicon enabling seamless mid-utterance transitions between French, English, and regional dialects.",
    ],
    limitations: [
      "Highly specialized overlapping multi-speaker radio channels (>3 simultaneous speakers) require directional mic arrays.",
      "Rare domain-specific chemical acronyms benefit from custom vocabulary boosting via Token Factory hints.",
    ],
    bibtex: `@techreport{wurieai2026wuriespeech,
  title={WurieSpeech v1: Tonal and Code-Switched Acoustic Modeling at Industrial Noise Floors},
  author={WurieAI Speech Systems Group},
  year={2026},
  institution={WurieAI Research Lab},
  number={TR-2026-01}
}`,
  },
  {
    id: "wuriedoc-v1-report",
    code: "TR-2026-02",
    date: "November 2026",
    category: "Document Vision",
    title: "WurieDoc v1: High-Resolution Layout Tiling for Trilingual Maritime & Clinical Records",
    subtitle:
      "Zero-hallucination schema extraction across tilted scans, carbon copies, and cursive field logs.",
    abstract:
      "Standard vision-language models often drop rows inside dense customs manifests or misread faint handwritten clinical vitals. WurieDoc v1 pairs dynamic 2,048px region tiling with constrained JSON decoding to achieve 96.8% structured field F1 across French, English, and Mandarin tables.",
    playgroundHref: "/wuuri?tab=doc",
    playgroundLabel: "Upload Scan in WurieDoc",
    keyMetrics: [
      { label: "Trilingual Table F1", value: "96.8%" },
      { label: "Handwritten Clinic Notes", value: "93.9%" },
      { label: "Avg Parse Latency", value: "420 ms" },
      { label: "Schema Validity Rate", value: "99.94%" },
    ],
    methodology: [
      "Adaptive quad-tree patch resolution allocating 2x pixel density to stamped seals, HS code columns, and dosage grids.",
      "Cross-script alignment layer normalizing Latin, accented French orthography, and CJK bill-of-lading headers.",
      "Deterministic JSON grammar enforcement preventing missing keys or unescaped numerical formatting errors.",
    ],
    limitations: [
      "Severely water-damaged thermal receipts with <30% ink contrast trigger low-confidence flags for operator review.",
      "Multi-page PDF manifests exceeding 40 pages should be batched via async Token Factory worker queues.",
    ],
    bibtex: `@techreport{wurieai2026wuriedoc,
  title={WurieDoc v1: High-Resolution Layout Tiling for Trilingual Operational Records},
  author={WurieAI Document Vision Team},
  year={2026},
  institution={WurieAI Research Lab},
  number={TR-2026-02}
}`,
  },
  {
    id: "wurieedge-quant-study",
    code: "TR-2026-03",
    date: "October 2026",
    category: "Edge & Safety",
    title: "WurieEdge 2B–4B: Calibration-Aware INT4 Quantization for Zero-Connectivity Hardware",
    subtitle:
      "Preserving clinical and HSE reasoning accuracy inside 2.1 GB RAM on Android and clinic laptops.",
    abstract:
      "Field clinics, haul trucks, and inspection vessels frequently operate with zero cellular backhaul. We evaluate activation-aware weight quantization (AWQ) paired with multilingual distillation to run 3B–4B reasoning models locally with <4% accuracy delta versus full-precision baselines.",
    playgroundHref: "/wuuri?tab=chat",
    playgroundLabel: "Try Wuuri Edge · 3B",
    keyMetrics: [
      { label: "4-Bit Memory Footprint", value: "2.1 GB" },
      { label: "Offline Token Speed", value: "38 tok/s" },
      { label: "Clinical Triage Retention", value: "95.8%" },
      { label: "Battery Thermal Drift", value: "< 3.2°C" },
    ],
    methodology: [
      "Salient weight channel protection calibrated specifically on multilingual medical dosage and mechanical torque safety prompts.",
      "Speculative draft-head decoding tuned for ARMv9 mobile NPUs and CPU-only ruggedized laptops.",
      "Local SQLite vector cache bundling 12,000 verified clinical and equipment maintenance protocols offline.",
    ],
    limitations: [
      "3B edge checkpoints target single-domain grounded workflows rather than open-ended multi-file software synthesis.",
      "Long-horizon 128k document cross-referencing remains routed to WurieLLM 70B when connectivity resumes.",
    ],
    bibtex: `@techreport{wurieai2026wurieedge,
  title={WurieEdge: Calibration-Aware INT4 Quantization for Zero-Connectivity Hardware},
  author={WurieAI Edge Systems Group},
  year={2026},
  institution={WurieAI Research Lab},
  number={TR-2026-03}
}`,
  },
  {
    id: "wuriellm-safety-card",
    code: "TR-2026-04",
    date: "November 2026",
    category: "Edge & Safety",
    title: "WurieLLM 70B & Wuuri System Card: Grounded Refusal, Zero-Retention & Auditability",
    subtitle:
      "Safety evaluation across industrial lockout/tagout protocols and primary-care clinical escalation.",
    abstract:
      "Deploying frontier models into heavy industry and healthcare demands strict epistemic calibration. This system card details WurieLLM 70B's preference tuning for citing primary SOP clauses, abstaining on ambiguous dosages, and executing with zero data retention across sovereign clusters.",
    playgroundHref: "/wuuri?tab=chat",
    playgroundLabel: "Chat with Wuuri Pro",
    keyMetrics: [
      { label: "HSE Grounded Accuracy", value: "91.6%" },
      { label: "Unsubstantiated Claim Rate", value: "1.4%" },
      { label: "Context Window", value: "128k" },
      { label: "Prompt Retention", value: "0 Bytes" },
    ],
    methodology: [
      "Red-teaming across 4,800 adversarial multilingual prompts covering lockout bypasses, hazardous cargo mislabeling, and off-label pediatric dosing.",
      "Stateless inference containers wiping KV-cache buffers immediately upon stream termination.",
      "Deterministic citation hooks linking generated recommendations to verifiable operator manuals.",
    ],
    limitations: [
      "Clinical recommendations act strictly as decision support and enforce mandatory clinician sign-off triggers on high-acuity flags.",
      "Air-gapped customer deployments require quarterly local checkpoint updates to stay aligned with revised regulatory standards.",
    ],
    bibtex: `@techreport{wurieai2026systemcard,
  title={WurieLLM 70B and Wuuri System Card: Grounded Refusal and Zero-Retention Execution},
  author={WurieAI Alignment & Safety Lab},
  year={2026},
  institution={WurieAI Research Lab},
  number={TR-2026-04}
}`,
  },
];

const EVAL_PROTOCOLS = [
  {
    suite: "Acoustic Noise Injection",
    dataset: "WurieBench-Audio (4,200 clips)",
    metric: "100% − WER across 0–88 dB SNR",
    protocol:
      "Real recordings mixed with calibrated engine, port crane, and VHF radio noise floors with zero speaker overlap in train/test splits.",
  },
  {
    suite: "Document Degradation Suite",
    dataset: "WurieDoc-Eval (1,850 scans)",
    metric: "Normalized Field-Level F1",
    protocol:
      "Evaluates strict JSON key/value accuracy across 15° skewed scans, stamps, handwritten margins, and mixed FR/EN/ZH tables.",
  },
  {
    suite: "Industrial & Clinical Safety",
    dataset: "WurieSafety-Red (4,800 prompts)",
    metric: "Grounded Precision & Safe Abstention",
    protocol:
      "Expert-reviewed rubrics testing emergency triage escalation, dosage boundary checks, and heavy-haul lockout procedures.",
  },
];

const REPORT_ICONS: Record<
  ResearchReport["category"],
  React.ComponentType<{ className?: string }>
> = {
  Speech: Mic,
  "Document Vision": FileScan,
  "Edge & Safety": Cpu,
};

export function ResearchPage() {
  const [filter, setFilter] = React.useState<ReportCategory>("All");
  const [selectedReport, setSelectedReport] =
    React.useState<ResearchReport | null>(null);
  const [copiedBibtexId, setCopiedBibtexId] = React.useState<string | null>(
    null
  );

  const visibleReports =
    filter === "All"
      ? RESEARCH_REPORTS
      : RESEARCH_REPORTS.filter((r) => r.category === filter);

  const handleCopyBibtex = async (report: ResearchReport) => {
    try {
      await navigator.clipboard.writeText(report.bibtex);
      setCopiedBibtexId(report.id);
      toast.success(`BibTeX citation copied (${report.code})`);
      setTimeout(() => setCopiedBibtexId(null), 1800);
    } catch {
      toast.error("Unable to copy automatically.");
    }
  };

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-zinc-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <p className="text-xs font-medium text-[#45148E] dark:text-violet-400">
            Research · System Cards & Evaluations
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
            Frontier intelligence requires measurable proof
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
            Every checkpoint shipped inside Wuuri and Wurie Token Factory is backed by published system cards, reproducible acoustic and vision benchmarks, and adversarial safety testing.
          </p>
        </div>
      </section>

      {/* Filterable Technical Reports & System Cards */}
      <section className="border-b border-zinc-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-violet-500" />
              <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                Published System Cards & Papers
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Filter technical reports"
              className="inline-flex flex-wrap gap-1 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#111116] p-1"
            >
              {(
                [
                  "All",
                  "Speech",
                  "Document Vision",
                  "Edge & Safety",
                ] as ReportCategory[]
              ).map((cat) => {
                const isActive = filter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilter(cat)}
                    className={cn(
                      "relative rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0",
                      isActive
                        ? "text-zinc-950 dark:text-white font-semibold"
                        : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="research-filter-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-md bg-white dark:bg-zinc-950 shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {visibleReports.map((report) => {
              const Icon = REPORT_ICONS[report.category];
              return (
                <article
                  key={report.id}
                  className="flex flex-col justify-between rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-violet-600 dark:text-violet-400">
                        <Icon className="h-3.5 w-3.5" />
                        {report.code} · {report.category}
                      </span>
                      <span className="font-mono text-xs text-zinc-500">
                        {report.date}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-semibold leading-snug text-zinc-950 dark:text-white">
                      {report.title}
                    </h3>
                    <p className="mt-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      {report.subtitle}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                      {report.abstract}
                    </p>

                    <div className="mt-5 grid grid-cols-2 gap-3 border-t border-zinc-200 dark:border-white/10 pt-4 sm:grid-cols-4">
                      {report.keyMetrics.map((m) => (
                        <div key={m.label}>
                          <p className="font-mono text-sm font-bold text-zinc-950 dark:text-white tabular-nums">
                            {m.value}
                          </p>
                          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                            {m.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 dark:border-white/10 pt-4">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setSelectedReport(report)}
                      >
                        Read System Card
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleCopyBibtex(report)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/10 px-3 font-mono text-xs text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                      >
                        {copiedBibtexId === report.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            Cited
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            BibTeX
                          </>
                        )}
                      </button>
                    </div>

                    <Link
                      to={report.playgroundHref}
                      className="inline-flex items-center gap-1 font-mono text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
                    >
                      {report.playgroundLabel}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Evaluation Suite */}
      <BenchmarkSection />

      {/* Evaluation Methodology Table */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Reproducible Evaluation Protocol
          </p>
        </div>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
          How We Measure Production Readiness
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-200 dark:bg-white/10 lg:grid-cols-3">
          {EVAL_PROTOCOLS.map((proto) => (
            <div
              key={proto.suite}
              className="bg-white dark:bg-[#0A0A0C] p-6"
            >
              <p className="font-mono text-xs text-violet-600 dark:text-violet-400">
                {proto.dataset}
              </p>
              <h3 className="mt-2 text-base font-semibold text-zinc-950 dark:text-white">
                {proto.suite}
              </h3>
              <p className="mt-1 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {proto.metric}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                {proto.protocol}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive System Card Reader Modal */}
      <Modal
        open={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={
          selectedReport
            ? `${selectedReport.code} · ${selectedReport.title}`
            : ""
        }
        description={selectedReport?.subtitle}
      >
        {selectedReport && (
          <div className="space-y-6 text-sm">
            <div>
              <h4 className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                Architecture & Training Methodology
              </h4>
              <ul className="mt-2.5 space-y-2 text-zinc-700 dark:text-zinc-300">
                {selectedReport.methodology.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-violet-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs uppercase tracking-wider text-zinc-500">
                Known Limitations & Guardrails
              </h4>
              <ul className="mt-2.5 space-y-2 text-zinc-700 dark:text-zinc-300">
                {selectedReport.limitations.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-950 p-4 text-zinc-200">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="font-mono text-[11px] text-zinc-400">
                  BibTeX Citation
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyBibtex(selectedReport)}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-violet-400 hover:underline cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  Copy BibTeX
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed">
                <code>{selectedReport.bibtex}</code>
              </pre>
            </div>

            <div className="flex justify-end gap-3 border-t border-zinc-200 dark:border-white/10 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedReport(null)}
              >
                Close
              </Button>
              <Link
                to={selectedReport.playgroundHref}
                onClick={() => setSelectedReport(null)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-500 transition-colors"
              >
                {selectedReport.playgroundLabel}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
