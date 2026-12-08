import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { cn } from "@/src/lib/utils";

const STACK_NODES = [
  {
    id: "speech",
    num: "01",
    label: "WurieSpeech v1",
    meta: "Universal ASR & TTS",
    metric: "210 ms TTFA",
    detail:
      "Streaming acoustic recognition and natural neural voice across global languages, tonal dialects, and noisy industrial floors.",
    endpoint: "/v1/audio/transcriptions",
  },
  {
    id: "doc",
    num: "02",
    label: "WurieDoc v1",
    meta: "Multilingual Vision OCR",
    metric: "640 ms / pg",
    detail:
      "Structured JSON extraction from port manifests, multi-script tenders, and handwritten clinical forms.",
    endpoint: "/v1/documents/extract",
  },
  {
    id: "edge",
    num: "03",
    label: "WurieEdge 3B",
    meta: "Offline Quantized Q4",
    metric: "2.1 GB RAM",
    detail:
      "Zero-connectivity inference on clinic laptops and mobile hardware when cellular backhaul is unavailable.",
    endpoint: "local://wurie-edge-3b-q4",
  },
  {
    id: "llm",
    num: "04",
    label: "WurieLLM 70B",
    meta: "Domain Reasoning Core",
    metric: "240 ms TTFT",
    detail:
      "Instruction-tuned general reasoning grounded in enterprise workflows, engineering SOPs, and clinical protocols.",
    endpoint: "/v1/chat/completions",
  },
];

export function SovereignStackPanel() {
  const [selectedId, setSelectedId] = React.useState<string>("speech");
  const active =
    STACK_NODES.find((node) => node.id === selectedId) || STACK_NODES[0];

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5 sm:p-6">
      <div>
        <div className="flex items-center justify-between border-b border-[#E3E6EE] dark:border-white/10 pb-4">
          <div>
            <p className="font-mono text-xs text-[#2836D8] dark:text-[#5B76FF]">
              WurieCore Architecture
            </p>
            <h2 className="mt-0.5 font-display text-base font-normal text-[#0F1420] dark:text-[#F4F6FA]">
              Sovereign Inference Stack · WurieCore
            </h2>
          </div>
          <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            Zero-Retention
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {STACK_NODES.map((node) => {
            const isSelected = node.id === selectedId;
            return (
              <motion.button
                key={node.id}
                type="button"
                whileTap={{ scale: 0.99 }}
                onClick={() => setSelectedId(node.id)}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors duration-150 cursor-pointer",
                  isSelected
                    ? "border-[#2836D8]/60 dark:border-[#5B76FF]/60 bg-[#2836D8]/[0.05] dark:bg-[#5B76FF]/[0.08]"
                    : "border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E]/70 hover:border-[#C5BEB0] dark:hover:border-white/20"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    <span
                      className={cn(
                        "font-mono text-[11px]",
                        isSelected
                          ? "text-[#2836D8] dark:text-[#5B76FF]"
                          : "text-[#2836D8] dark:text-[#5B76FF]"
                      )}
                    >
                      {node.num}
                    </span>
                    {node.label}
                  </span>
                  <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                    {node.metric}
                  </span>
                </div>
                <span className="mt-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  {node.meta}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-[#4E5668] dark:text-[#9CA5B8] truncate">
            {active.endpoint}
          </span>
          <Link
            to="/models"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2836D8] dark:text-[#5B76FF] hover:underline whitespace-nowrap shrink-0"
          >
            Specs <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
          {active.detail}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-[#E3E6EE] dark:border-white/10 pt-3 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
          <span>Routing: Token Factory → Vertical Apps</span>
          <span className="text-emerald-700 dark:text-emerald-400">
            Cloud · VPC · Air-Gapped
          </span>
        </div>
      </div>
    </div>
  );
}
