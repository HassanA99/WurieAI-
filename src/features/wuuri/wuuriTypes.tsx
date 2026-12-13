import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/src/lib/utils";

export type WorkspaceMode = "work" | "chat";
export type RightDrawerTab = "files" | "truth" | "pros" | "canvas" | "context";
export type DemoTab = WorkspaceMode;

export type ChatLanguage =
  | "Auto"
  | "English"
  | "French"
  | "Standard Fula"
  | "Susu"
  | "Maninka";

const LEGACY_FULA_NAMES = new Set([
  "fula",
  "pular",
  "pulaar",
  "fulfulde",
  "pular (guinea)",
  "pulaar (senegal)",
  "fulfulde (mali / burkina)",
  "fulfulde (nigeria / cameroon)",
  "standard fula",
]);

export function normalizeChatLanguage(raw?: string | null): ChatLanguage {
  const val = (raw || "").trim();
  if (!val) return "Auto";
  if (LEGACY_FULA_NAMES.has(val.toLowerCase())) {
    return "Standard Fula";
  }
  if (
    val === "Auto" ||
    val === "English" ||
    val === "French" ||
    val === "Standard Fula" ||
    val === "Susu" ||
    val === "Maninka"
  ) {
    return val;
  }
  return "Auto";
}

export type OutputScript = "Latin" | "Adlam" | "N'Ko";

export const WORKSPACE_COUNTRIES = [
  "All",
  "Guinea",
  "Senegal",
  "Mali",
  "Ivory Coast",
  "Burkina Faso",
  "Nigeria",
  "Cameroon",
] as const;

export const PRO_SPECIALTY_OPTIONS = [
  "Customs & Trade",
  "Legal",
  "Accounting & Tax",
  "Clinical",
  "Translation",
  "Engineering",
] as const;

export const TRUTH_CATEGORY_OPTIONS = [
  "customs",
  "law",
  "tax",
  "market_price",
  "health",
] as const;

export interface LocalTruthCitation {
  id: string;
  country: string;
  category: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
  effectiveDate: string;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl?: string;
}

export interface WorkspaceFileItem {
  name: string;
  mimeType: string;
  extractedJson?: Record<string, unknown> | null;
  addedAt: string;
}

export interface DocFilePayload {
  name: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
  previewUrl?: string;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface AgentStepTrace {
  agent: string;
  role: string;
  status: "completed" | "skipped" | "failed";
  summary: string;
  latencyMs: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: string;
  outputScript?: OutputScript;
  model?: string;
  latencyMs?: number;
  feedback?: "up" | "down" | null;
  followUps?: string[];
  extractedJson?: Record<string, unknown> | null;
  quotedMessageId?: string;
  quotedPreview?: string;
  compactedInfo?: {
    summary: string;
    turnCount: number;
  };
  dialectGrounding?: {
    count: number;
    languages: string[];
    fulaVariant?: string;
  };
  localCitations?: LocalTruthCitation[];
  sources?: GroundingSource[];
  agentSteps?: AgentStepTrace[];
  agentReportHtml?: string;
  agentReportTitle?: string;
  webhookStatus?: string;
  queuedOffline?: boolean;
  attachments?: { name: string; mimeType: string; previewUrl?: string }[];
}

export interface ChatSession {
  id: string;
  title: string;
  language: string;
  channel?: string;
  mode?: WorkspaceMode;
  compactedSummary?: string;
  compactedTurnCount?: number;
  workspaceFiles?: WorkspaceFileItem[];
  messages: ChatMessage[];
  updatedAt: string;
}

export const LANGUAGES: { value: ChatLanguage; label: string; hint?: string }[] = [
  { value: "Auto", label: "Auto", hint: "Detects EN, FR, Standard Fula, Susu, Maninka" },
  { value: "English", label: "English" },
  { value: "French", label: "Français / French" },
  {
    value: "Standard Fula",
    label: "Standard Fula",
    hint: "Harmonized Pan-Fula · Latin ɓ ɗ ƴ ŋ & Adlam",
  },
  { value: "Susu", label: "Susu" },
  { value: "Maninka", label: "Maninka" },
];

export const MODEL_OPTIONS = [
  { id: "wurie-llm-70b", label: "Wuuri Pro", detail: "Deep reasoning & code" },
  { id: "wurie-edge-3b-q4", label: "Wuuri Edge", detail: "Fast & lightweight" },
  { id: "wurie-speech-v1", label: "Wuuri Voice", detail: "Natural speech & audio" },
  { id: "wurie-3n-custom", label: "Wurie3n", detail: "Domain-tuned weights" },
];

export const STARTER_SUGGESTIONS: {
  label: string;
  labelFr: string;
  description: string;
  descriptionFr: string;
  prompt: string;
  isDocDrawer?: boolean;
  drawerTab?: RightDrawerTab;
}[] = [
  {
    label: "Make sense of a document",
    labelFr: "Analyser un document",
    description: "Drop a scan or open the Files & JSON drawer",
    descriptionFr: "Déposez un scan ou ouvrez le tiroir Fichiers & JSON",
    prompt: "",
    isDocDrawer: true,
    drawerTab: "files",
  },
  {
    label: "Check local laws & customs",
    labelFr: "Vérifier règles & douanes",
    description: "Query verified Guinea, Senegal, or Mali reference packs",
    descriptionFr: "Consultez les références vérifiées Guinée, Sénégal ou Mali",
    prompt:
      "What customs documents and VAT/tariff rates apply for commercial imports through Conakry Port?",
  },
  {
    label: "Work through a coding problem",
    labelFr: "Résoudre un problème technique",
    description: "Explore an approach and its trade-offs",
    descriptionFr: "Explorer une architecture et ses compromis",
    prompt:
      "Help me design a resilient TypeScript sliding-window rate limiter. Explain the edge cases and trade-offs.",
  },
  {
    label: "Draft in Standard Fula",
    labelFr: "Rédiger en Fula standard",
    description: "Write naturally with Latin (ɓ ɗ ƴ ŋ) and Adlam",
    descriptionFr: "Écrivez en Fula harmonisé (Latin ɓ ɗ ƴ ŋ et Adlam)",
    prompt:
      "Help me write a warm, clear community announcement in Standard Fula and French.",
  },
];

export const EASE_SNAPPY = [0.16, 1, 0.3, 1] as const;

export function WuuriThinkingRing() {
  return (
    <div className="inline-flex items-center gap-2.5 py-1">
      <motion.svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
        <motion.circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="18 10"
          className="text-[#2836D8] dark:text-[#5B76FF]"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
          style={{ transformOrigin: "12px 12px" }}
        />
        <motion.circle
          cx="12"
          cy="12"
          r="2.5"
          className="fill-[#2836D8] dark:fill-[#5B76FF]"
          animate={{ scale: [0.9, 1.25, 0.9] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformOrigin: "12px 12px" }}
        />
      </motion.svg>
      <span className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
        Thinking...
      </span>
    </div>
  );
}

export function renderJsonWithHighlight(jsonObj: Record<string, unknown>) {
  const formatted = JSON.stringify(jsonObj, null, 2);
  return formatted.split("\n").map((line, idx) => {
    const keyMatch = line.match(/^(\s*)"([^"]+)":(.*)$/);
    if (keyMatch) {
      const [, indent, key, rest] = keyMatch;
      const isString = rest.trim().startsWith('"');
      const isBooleanOrNum = /^\s*(true|false|\d+(\.\d+)?),?$/.test(rest);
      return (
        <div key={idx} className="leading-relaxed">
          <span>{indent}</span>
          <span className="text-[#5B76FF]">"{key}"</span>
          <span className="text-[#7B8498]">:</span>
          <span
            className={cn(
              isString
                ? "text-emerald-400"
                : isBooleanOrNum
                ? "text-[#5B76FF]"
                : "text-[#E5E7EB]"
            )}
          >
            {rest}
          </span>
        </div>
      );
    }
    return (
      <div key={idx} className="leading-relaxed text-[#CDD3E0]">
        {line}
      </div>
    );
  });
}

export function isCanvasPreviewable(lang: string): boolean {
  const lower = lang.trim().toLowerCase();
  return lower === "html" || lower === "htm" || lower === "svg";
}

export function buildCanvasSrcDoc(lang: string, code: string): string {
  const lower = lang.trim().toLowerCase();
  if (lower === "svg") {
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:24px;min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#ffffff;font-family:system-ui,-apple-system,sans-serif;}svg{max-width:100%;height:auto;}</style></head><body>${code}</body></html>`;
  }
  if (/<html[\s>]/i.test(code) || /<!doctype/i.test(code)) {
    return code;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:20px;box-sizing:border-box;background:#ffffff;color:#111827;font-family:system-ui,-apple-system,sans-serif;}</style></head><body>${code}</body></html>`;
}
