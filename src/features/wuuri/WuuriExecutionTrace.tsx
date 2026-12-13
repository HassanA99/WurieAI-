import * as React from "react";
import {
  Archive,
  ChevronDown,
  ChevronRight,
  FileJson,
  FileText,
  Globe,
  Loader2,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import { useLanguage } from "@/src/contexts/LanguageContext";
import type { AgentStepTrace, GroundingSource } from "./wuuriTypes";

interface WuuriExecutionTraceProps {
  isStreaming: boolean;
  isActive: boolean;
  latencyMs?: number;
  attachments?: { name: string; mimeType: string }[];
  agentSteps?: AgentStepTrace[];
  sources?: GroundingSource[];
  localCitationsCount?: number;
  fulaVariant?: string;
  hasContent: boolean;
  compactedInfo?: {
    summary: string;
    turnCount: number;
  };
  extractedJson?: Record<string, unknown> | null;
  onOpenFileInDrawer?: (fileName?: string) => void;
}

export function WuuriExecutionTrace({
  isStreaming,
  isActive,
  latencyMs,
  attachments = [],
  agentSteps = [],
  sources = [],
  localCitationsCount = 0,
  fulaVariant,
  hasContent,
  compactedInfo,
  extractedJson,
  onOpenFileInDrawer,
}: WuuriExecutionTraceProps) {
  const { t } = useLanguage();
  const [seconds, setSeconds] = React.useState(1);
  const [isExpanded, setIsExpanded] = React.useState(true);
  const [compactedExpanded, setCompactedExpanded] = React.useState(false);

  React.useEffect(() => {
    if (!isStreaming || !isActive) return;
    setSeconds(1);
    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isStreaming, isActive]);

  const displayTime = latencyMs
    ? `${(latencyMs / 1000).toFixed(1)}s`
    : `${seconds}s`;

  const isWorking = isStreaming && isActive;

  if (
    !isWorking &&
    agentSteps.length === 0 &&
    sources.length === 0 &&
    localCitationsCount === 0 &&
    attachments.length === 0 &&
    !compactedInfo &&
    !extractedJson &&
    hasContent
  ) {
    return null;
  }

  return (
    <div className="mb-3.5 space-y-2 rounded-xl border border-[#E3E6EE]/80 dark:border-white/8 bg-[#F8F9FC] dark:bg-[#11131A] p-3 text-xs transition-colors">
      {/* Freebuff-style live Working timer + trace toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isWorking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2836D8] dark:text-[#5B76FF]" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-[#22C55E]" />
          )}
          <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
            {isWorking
              ? `${t("Working for", "En cours ·")} ${displayTime}`
              : `${t("Completed in", "Terminé en")} ${displayTime}`}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7280] dark:text-[#7B8498] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
        >
          <span>
            {isExpanded
              ? t("Collapse trace", "Réduire")
              : t("Details", "Détails")}
          </span>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Collapsible Compacted Context indicator */}
      {compactedInfo && compactedInfo.summary && (
        <div className="rounded-lg border border-[#E3E6EE]/80 dark:border-white/8 bg-white dark:bg-[#161923] px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => setCompactedExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 text-left text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Archive className="h-3 w-3 text-[#2836D8] dark:text-[#5B76FF]" />
              <span>
                Compacted context · {compactedInfo.turnCount} earlier turns
              </span>
            </span>
            {compactedExpanded ? (
              <ChevronDown className="h-3 w-3 shrink-0" />
            ) : (
              <ChevronRight className="h-3 w-3 shrink-0" />
            )}
          </button>
          {compactedExpanded && (
            <p className="mt-1.5 border-t border-[#E3E6EE]/70 dark:border-white/8 pt-1.5 text-[11px] leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              {compactedInfo.summary}
            </p>
          )}
        </div>
      )}

      {isExpanded && (
        <div className="mt-2 space-y-2 pt-1.5 border-t border-[#E3E6EE]/60 dark:border-white/5">
          <p className="text-[11px] leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
            {isWorking
              ? fulaVariant
                ? `Locking dialect guardrail (${fulaVariant}) and drafting response...`
                : attachments.length > 0
                ? "Reading attached files and evaluating dialect-aware instructions..."
                : agentSteps.length > 0
                ? "Running task pipeline and structuring workspace outputs..."
                : "Synthesizing answer with verified knowledge and language models..."
              : "Finished evaluating context, reasoning steps, and formatting."}
          </p>

          {(attachments.length > 0 || extractedJson) && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {attachments.map((att) => (
                <button
                  key={att.name}
                  type="button"
                  onClick={() => onOpenFileInDrawer?.(att.name)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#CDD3E0]/80 dark:border-white/10 bg-white dark:bg-[#161822] px-2 py-0.5 text-[11px] text-[#0F1420] dark:text-[#E2E6EF] hover:border-[#2836D8]/50 dark:hover:border-[#5B76FF]/50 cursor-pointer transition-colors"
                >
                  <FileText className="h-3 w-3 text-[#2836D8] dark:text-[#5B76FF]" />
                  <span className="truncate max-w-[200px]">
                    Read files/{att.name}
                  </span>
                </button>
              ))}

              {extractedJson && (
                <button
                  type="button"
                  onClick={() => onOpenFileInDrawer?.(attachments[0]?.name)}
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-600/30 bg-emerald-600/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/15 cursor-pointer transition-colors"
                >
                  <FileJson className="h-3 w-3" />
                  <span>View extracted JSON</span>
                </button>
              )}
            </div>
          )}

          {agentSteps.length > 0 && (
            <div className="space-y-1 pt-1">
              {agentSteps.map((step) => (
                <div
                  key={step.agent}
                  className="flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Workflow className="h-3 w-3 text-[#2836D8] dark:text-[#5B76FF] shrink-0" />
                    <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA] shrink-0">
                      {step.agent}:
                    </span>
                    <span className="truncate text-[#4E5668] dark:text-[#9CA5B8]">
                      {step.summary}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#7B8498] tabular-nums">
                    {step.status === "completed"
                      ? `${step.latencyMs}ms`
                      : step.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {localCitationsCount > 0 && (
            <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="h-3 w-3 shrink-0" />
              <span>
                {localCitationsCount}{" "}
                {t(
                  `verified Local Truth ${localCitationsCount === 1 ? "pack" : "packs"} matched`,
                  `${localCitationsCount === 1 ? "référence locale vérifiée" : "références locales vérifiées"}`
                )}
              </span>
            </p>
          )}

          {sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] text-[#7B8498]">Grounded with:</span>
              {sources.slice(0, 3).map((src) => (
                <span
                  key={src.url}
                  className="inline-flex items-center gap-1 text-[10px] text-[#2836D8] dark:text-[#5B76FF] truncate max-w-[160px]"
                >
                  <Globe className="h-2.5 w-2.5 shrink-0" />
                  <span className="truncate">{src.title}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
