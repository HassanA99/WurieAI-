import * as React from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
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
    code: "TR-2027-01",
    date: "January 2027",
    category: "Speech",
    title: "WurieSpeech v1: Tonal & Code-Switched Acoustic Modeling at 88 dB Noise Floors",
    subtitle:
      "Conformer-CTC and neural prosody synthesis for global languages, regional dialects, and mid-sentence code-switching.",
    abstract:
      "Global automatic speech recognition pipelines degrade sharply when operators code-switch mid-sentence under heavy machinery noise. WurieSpeech v1 introduces phoneme-shared tonal adapters and synthetic acoustic augmentation trained across 14,000+ hours of multi-dialect field recordings.",
    playgroundHref: "/wuuri?tab=chat",
    playgroundLabel: "Test Voice in Wuuri",
    keyMetrics: [
      { label: "Clean Accuracy", value: "96.4%" },
      { label: "88 dB Noise SNR", value: "94.2%" },
      { label: "Streaming Response", value: "180 ms" },
      { label: "Voice Quality", value: "4.42 / 5.0" },
    ],
    methodology: [
      "Dual-stream acoustic encoder isolating pitch contours for tonal disambiguation without inflating frame rate.",
      "Curriculum noise-mixing combining diesel drivetrain spectra, VHF radio static, and berth wind gusts.",
      "Sub-word unified lexicon enabling seamless mid-utterance transitions between French, English, and regional dialects.",
    ],
    limitations: [
      "Highly specialized overlapping multi-speaker radio channels (>3 simultaneous speakers) require directional mic arrays.",
      "Rare domain-specific chemical acronyms benefit from custom vocabulary boosting.",
    ],
    bibtex: `@techreport{wurieai2027wuriespeech,
  title={WurieSpeech v1: Tonal and Code-Switched Acoustic Modeling at Industrial Noise Floors},
  author={WurieAI Speech Systems Group},
  year={2027},
  institution={WurieAI Research Lab},
  number={TR-2027-01}
}`,
  },
  {
    id: "wuriedoc-v1-report",
    code: "TR-2027-02",
    date: "February 2027",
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
      { label: "Handwritten Notes", value: "93.9%" },
      { label: "Avg Parse Time", value: "420 ms" },
      { label: "Schema Validity", value: "99.94%" },
    ],
    methodology: [
      "Adaptive quad-tree patch resolution allocating 2x pixel density to stamped seals, HS code columns, and dosage grids.",
      "Cross-script alignment layer normalizing Latin, accented French orthography, and CJK bill-of-lading headers.",
      "Deterministic JSON grammar enforcement preventing missing keys or unescaped numerical formatting errors.",
    ],
    limitations: [
      "Severely water-damaged thermal receipts with <30% ink contrast trigger low-confidence flags for operator review.",
      "Multi-page PDF manifests exceeding 40 pages should be batched asynchronously.",
    ],
    bibtex: `@techreport{wurieai2027wuriedoc,
  title={WurieDoc v1: High-Resolution Layout Tiling for Trilingual Operational Records},
  author={WurieAI Document Vision Team},
  year={2027},
  institution={WurieAI Research Lab},
  number={TR-2027-02}
}`,
  },
  {
    id: "wurieedge-quant-study",
    code: "TR-2027-03",
    date: "March 2027",
    category: "Edge & Safety",
    title: "WurieEdge 2B–4B: Calibration-Aware INT4 Quantization for Zero-Connectivity Hardware",
    subtitle:
      "Preserving clinical and safety reasoning accuracy inside 2.1 GB RAM on Android and clinic laptops.",
    abstract:
      "Field clinics, haul trucks, and inspection vessels frequently operate with zero cellular backhaul. We evaluate activation-aware weight quantization (AWQ) paired with multilingual distillation to run 3B–4B reasoning models locally with <4% accuracy delta versus full-precision baselines.",
    playgroundHref: "/wuuri?tab=chat",
    playgroundLabel: "Try Wuuri Edge",
    keyMetrics: [
      { label: "4-Bit Memory", value: "2.1 GB" },
      { label: "Offline Speed", value: "38 tok/s" },
      { label: "Triage Retention", value: "95.8%" },
      { label: "Thermal Drift", value: "< 3.2°C" },
    ],
    methodology: [
      "Salient weight channel protection calibrated specifically on multilingual medical dosage and mechanical safety prompts.",
      "Speculative draft-head decoding tuned for ARMv9 mobile NPUs and CPU-only ruggedized laptops.",
      "Local SQLite cache bundling 12,000 verified clinical and equipment maintenance protocols offline.",
    ],
    limitations: [
      "3B edge checkpoints target single-domain grounded workflows rather than open-ended multi-file synthesis.",
      "Long-horizon 128k document cross-referencing remains routed to larger servers when connectivity resumes.",
    ],
    bibtex: `@techreport{wurieai2027wurieedge,
  title={WurieEdge: Calibration-Aware INT4 Quantization for Zero-Connectivity Hardware},
  author={WurieAI Edge Systems Group},
  year={2027},
  institution={WurieAI Research Lab},
  number={TR-2027-03}
}`,
  },
  {
    id: "wuriellm-safety-card",
    code: "TR-2027-04",
    date: "April 2027",
    category: "Edge & Safety",
    title: "WurieLLM 70B & Wuuri System Card: Grounded Refusal, Zero-Retention & Auditability",
    subtitle:
      "Safety evaluation across industrial lockout/tagout protocols and primary-care clinical escalation.",
    abstract:
      "Deploying models into heavy industry and healthcare demands strict reliability. This note details WurieLLM 70B's tuning for citing primary SOP clauses, abstaining on ambiguous dosages, and executing with zero data retention.",
    playgroundHref: "/wuuri?tab=chat",
    playgroundLabel: "Open Wuuri",
    keyMetrics: [
      { label: "Grounded Accuracy", value: "91.6%" },
      { label: "Unsupported Claim", value: "1.4%" },
      { label: "Context Window", value: "128k" },
      { label: "Prompt Retention", value: "0 Bytes" },
    ],
    methodology: [
      "Red-teaming across 4,800 adversarial multilingual prompts covering lockout bypasses, hazardous cargo mislabeling, and pediatric dosing.",
      "Stateless inference containers wiping memory buffers immediately upon stream termination.",
      "Deterministic citation hooks linking generated recommendations to verifiable operator manuals.",
    ],
    limitations: [
      "Clinical recommendations act strictly as decision support and enforce mandatory clinician sign-off triggers on high-acuity flags.",
      "Air-gapped customer deployments require quarterly local updates to stay aligned with revised regulatory standards.",
    ],
    bibtex: `@techreport{wurieai2027systemcard,
  title={WurieLLM 70B and Wuuri System Card: Grounded Refusal and Zero-Retention Execution},
  author={WurieAI Alignment & Safety Lab},
  year={2027},
  institution={WurieAI Research Lab},
  number={TR-2027-04}
}`,
  },
];

const EVAL_PROTOCOLS = [
  {
    suite: "Acoustic Noise Testing",
    dataset: "WurieBench-Audio (4,200 clips)",
    metric: "100% − WER across 0–88 dB SNR",
    protocol:
      "Real recordings mixed with calibrated engine, crane, and VHF radio noise floors with zero speaker overlap in train/test splits.",
  },
  {
    suite: "Document Degradation Suite",
    dataset: "WurieDoc-Eval (1,850 scans)",
    metric: "Normalized Field-Level F1",
    protocol:
      "Evaluates strict JSON key/value accuracy across skewed scans, stamps, handwritten margins, and mixed-language tables.",
  },
  {
    suite: "Industrial & Clinical Safety",
    dataset: "WurieSafety-Red (4,800 prompts)",
    metric: "Grounded Precision & Safe Abstention",
    protocol:
      "Expert-reviewed rubrics testing emergency triage escalation, dosage boundary checks, and heavy-haul lockout procedures.",
  },
];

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
      toast.success(`Citation copied (${report.code})`);
      setTimeout(() => setCopiedBibtexId(null), 1800);
    } catch {
      toast.error("Unable to copy automatically.");
    }
  };

  return (
    <div className="bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      {/* Hero */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
            Research · Evaluation Cards &amp; Notes
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-5xl">
            Measured acoustic, script, and safety proof before deployment.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-lg">
            Every release across Wuuri, WurieDoc, and WurieEdge is published with reproducible noise-floor, multi-script parsing, and clinical safety evaluations.
          </p>
        </div>
      </section>

      {/* Filterable Technical Reports & System Cards */}
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              Published Notes &amp; Papers
            </h2>

            <div
              role="tablist"
              aria-label="Filter technical reports"
              className="inline-flex flex-wrap gap-1 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#F3F4F8]/70 dark:bg-[#11131A] p-1"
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
                      "relative rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0",
                      isActive
                        ? "text-white font-semibold"
                        : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="research-filter-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-[#0F1420] dark:bg-[#4F68F6]"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {visibleReports.map((report, idx) => (
              <motion.article
                key={report.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: idx * 0.04 }}
                className="flex flex-col justify-between rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono font-medium text-[#2836D8] dark:text-[#5B76FF]">
                      {report.code} · {report.category}
                    </span>
                    <span className="font-mono text-[#6B7280] dark:text-[#7B8498]">
                      {report.date}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-xl font-semibold leading-snug text-[#0F1420] dark:text-[#F4F6FA]">
                    {report.title}
                  </h3>
                  <p className="mt-2 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                    {report.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                    {report.abstract}
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[#E3E6EE] dark:border-white/10 pt-4 sm:grid-cols-4">
                    {report.keyMetrics.map((m) => (
                      <div key={m.label}>
                        <p className="font-mono text-sm font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                          {m.value}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                          {m.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E6EE] dark:border-white/10 pt-4">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      onClick={() => setSelectedReport(report)}
                    >
                      Read Note
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleCopyBibtex(report)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#CDD3E0] dark:border-white/10 px-3 font-mono text-xs text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8]/70 dark:hover:bg-white/5 cursor-pointer"
                    >
                      {copiedBibtexId === report.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#2836D8]" />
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
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                  >
                    {report.playgroundLabel}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <BenchmarkSection />

      {/* Evaluation Methodology Table */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
          Evaluation Protocol
        </p>
        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
          How we verify production readiness
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#E3E6EE] dark:bg-white/10 lg:grid-cols-3">
          {EVAL_PROTOCOLS.map((proto) => (
            <div
              key={proto.suite}
              className="bg-white dark:bg-[#11131A] p-7"
            >
              <p className="font-mono text-xs text-[#2836D8] dark:text-[#5B76FF]">
                {proto.dataset}
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                {proto.suite}
              </h3>
              <p className="mt-1 font-mono text-xs text-[#2836D8] dark:text-[#5B76FF]">
                {proto.metric}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                {proto.protocol}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Reader Modal */}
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
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                Architecture &amp; Training Approach
              </h4>
              <ul className="mt-2.5 space-y-2 text-[#1E2538] dark:text-[#E5E7EB]">
                {selectedReport.methodology.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2.5 h-[2px] w-2 shrink-0 bg-[#2836D8]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                Known Limits &amp; Safeguards
              </h4>
              <ul className="mt-2.5 space-y-2 text-[#1E2538] dark:text-[#E5E7EB]">
                {selectedReport.limitations.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-2.5 h-[2px] w-2 shrink-0 bg-[#2836D8]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#0F1420] p-4 text-[#F4F6FA]">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="font-mono text-[11px] text-[#9CA5B8]">
                  BibTeX Citation
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyBibtex(selectedReport)}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#5B76FF] hover:underline cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  Copy BibTeX
                </button>
              </div>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed">
                <code>{selectedReport.bibtex}</code>
              </pre>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#E3E6EE] dark:border-white/10 pt-4">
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
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#2836D8] px-4 text-xs font-semibold text-white hover:bg-[#1F2BB8] transition-colors"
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
