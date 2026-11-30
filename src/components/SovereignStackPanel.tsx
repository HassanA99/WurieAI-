import * as React from "react";
import { ArrowUpRight, Cpu, FileScan, Mic, Server } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { cn } from "@/src/lib/utils";

const STACK_NODES = [
  {
    id: "speech",
    label: "WurieSpeech v1",
    meta: "Universal ASR & TTS",
    metric: "210 ms TTFA",
    icon: Mic,
    detail:
      "Streaming acoustic recognition and natural neural voice across global languages, tonal dialects, and noisy industrial floors.",
    endpoint: "/v1/audio/transcriptions",
  },
  {
    id: "doc",
    label: "WurieDoc v1",
    meta: "Multilingual Vision OCR",
    metric: "640 ms / pg",
    icon: FileScan,
    detail:
      "Structured JSON extraction from port manifests, multi-script tenders, and handwritten clinical forms.",
    endpoint: "/v1/documents/extract",
  },
  {
    id: "edge",
    label: "WurieEdge 3B",
    meta: "Offline Quantized Q4",
    metric: "2.1 GB RAM",
    icon: Cpu,
    detail:
      "Zero-connectivity inference on clinic laptops and mobile hardware when cellular backhaul is unavailable.",
    endpoint: "local://wurie-edge-3b-q4",
  },
  {
    id: "llm",
    label: "WurieLLM 70B",
    meta: "Domain Reasoning Core",
    metric: "240 ms TTFT",
    icon: Server,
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
    <div className="flex h-full flex-col justify-between rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111114] p-5 sm:p-6">
      <div>
        <div className="flex items-center justify-between border-b border-zinc-200 dark:border-white/10 pb-4">
          <div>
            <p className="font-mono text-xs text-[#45148E] dark:text-violet-400">
              WurieCore Architecture
            </p>
            <h2 className="mt-0.5 text-sm font-semibold text-zinc-950 dark:text-[#FAFAFA]">
              Sovereign Inference Stack · WurieCore
            </h2>
          </div>
          <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
            Zero-Retention
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {STACK_NODES.map((node) => {
            const Icon = node.icon;
            const isSelected = node.id === selectedId;
            return (
              <motion.button
                key={node.id}
                type="button"
                whileTap={{ scale: 0.99 }}
                onClick={() => setSelectedId(node.id)}
                className={cn(
                  "flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors duration-150 cursor-pointer",
                  isSelected
                    ? "border-[#45148E]/60 dark:border-violet-500/70 bg-[#45148E]/5 dark:bg-violet-500/10"
                    : "border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#09090B]/60 hover:border-zinc-300 dark:hover:border-white/20"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-950 dark:text-[#FAFAFA]">
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5",
                        isSelected
                          ? "text-[#45148E] dark:text-violet-400"
                          : "text-zinc-500 dark:text-zinc-400"
                      )}
                    />
                    {node.label}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {node.metric}
                  </span>
                </div>
                <span className="mt-1.5 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                  {node.meta}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090B] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 truncate">
            {active.endpoint}
          </span>
          <Link
            to="/models"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#45148E] dark:text-violet-400 hover:underline whitespace-nowrap shrink-0"
          >
            Specs <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          {active.detail}
        </p>
        <div className="mt-3 flex items-center justify-between border-t border-zinc-200 dark:border-white/10 pt-3 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>Routing: Token Factory → Vertical Apps</span>
          <span className="text-emerald-600 dark:text-emerald-400">
            Cloud · VPC · Air-Gapped
          </span>
        </div>
      </div>
    </div>
  );
}
