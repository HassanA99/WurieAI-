import * as React from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowUp,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  CloudOff,
  Copy,
  Download,
  FileText,
  Globe,
  Languages,
  LogIn,
  MessageCircle,
  Mic,
  PanelLeft,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Volume2,
  Workflow,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  PLAYGROUND_CHAT_SAMPLES,
  PLAYGROUND_DOC_SAMPLES,
} from "@/src/data/wurieData";
import { Button } from "@/src/components/ui/button";
import { WurieLogo } from "@/src/components/WurieLogo";
import { SgiVoiceRing } from "@/src/components/SgiVoiceRing";
import { MarkdownText } from "@/src/components/MarkdownText";
import { PWAInstallButton } from "@/src/components/PWAInstallButton";
import { DialectContributeModal } from "@/src/components/DialectContributeModal";
import { AudioDubbingStudio } from "@/src/components/AudioDubbingStudio";
import { WuuriSponsorBar } from "@/src/components/WuuriSponsorBar";
import { useAuth } from "@/src/contexts/AuthContext";
import { useOnlineStatus } from "@/src/hooks/usePWA";
import {
  enqueueOfflineTurn,
  listOfflineTurns,
  OFFLINE_QUEUE_EVENT,
  removeOfflineTurn,
} from "@/src/lib/offlineQueue";
import { cn } from "@/src/lib/utils";

type DemoTab = "chat" | "doc" | "studio";
type ChatLanguage =
  | "Auto"
  | "English"
  | "French"
  | "Pular"
  | "Susu"
  | "Maninka";

type OutputScript = "Latin" | "Adlam" | "N'Ko";

interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl?: string;
}

interface GroundingSource {
  title: string;
  url: string;
}

interface AgentStepTrace {
  agent: string;
  role: string;
  status: "completed" | "skipped" | "failed";
  summary: string;
  latencyMs: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: string;
  outputScript?: OutputScript;
  model?: string;
  latencyMs?: number;
  dialectGrounding?: {
    count: number;
    languages: string[];
  };
  sources?: GroundingSource[];
  agentSteps?: AgentStepTrace[];
  agentReportHtml?: string;
  agentReportTitle?: string;
  webhookStatus?: string;
  queuedOffline?: boolean;
  attachments?: { name: string; mimeType: string; previewUrl?: string }[];
}

interface ChatSession {
  id: string;
  title: string;
  language: string;
  channel?: string;
  messages: ChatMessage[];
  updatedAt: string;
}

const LANGUAGES: { value: ChatLanguage; label: string; hint?: string }[] = [
  { value: "Auto", label: "Auto", hint: "Detects any language" },
  { value: "English", label: "English" },
  { value: "French", label: "French" },
  { value: "Pular", label: "Pular" },
  { value: "Susu", label: "Susu" },
  { value: "Maninka", label: "Maninka" },
];

const MODEL_OPTIONS = [
  { id: "wurie-llm-70b", label: "Wuuri Pro", detail: "Deep reasoning & code" },
  { id: "wurie-edge-3b-q4", label: "Wuuri Edge", detail: "Fast & lightweight" },
  { id: "wurie-speech-v1", label: "Wuuri Voice", detail: "Natural speech & audio" },
  { id: "wurie-3n-custom", label: "Wurie3n", detail: "Custom sovereign weights" },
];

const STARTER_SUGGESTIONS: {
  num: string;
  label: string;
  prompt: string;
  isDocTab?: boolean;
}[] = [
  {
    num: "01",
    label: "Draft clinic triage in Pular",
    prompt:
      "Draft concise pediatric fever and malaria RDT triage instructions in Pular with Adlam script greeting.",
  },
  {
    num: "02",
    label: "Clear a berth manifest hold",
    prompt:
      "Berth 3 container #CNK-408 is held pending Certificate of Origin. Outline clearance steps in French and Susu.",
  },
  {
    num: "03",
    label: "Write resilient TypeScript code",
    prompt:
      "Write a clean, resilient TypeScript sliding-window rate limiter and explain edge cases.",
  },
  {
    num: "04",
    label: "Parse a manifest or prescription",
    isDocTab: true,
    prompt: "",
  },
];

const EASE_SNAPPY = [0.16, 1, 0.3, 1] as const;

function WuuriThinkingRing() {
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

function renderJsonWithHighlight(jsonObj: Record<string, unknown>) {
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

function isCanvasPreviewable(lang: string): boolean {
  const lower = lang.trim().toLowerCase();
  return lower === "html" || lower === "htm" || lower === "svg";
}

function buildCanvasSrcDoc(lang: string, code: string): string {
  const lower = lang.trim().toLowerCase();
  if (lower === "svg") {
    return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:24px;min-height:100vh;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#ffffff;font-family:system-ui,-apple-system,sans-serif;}svg{max-width:100%;height:auto;}</style></head><body>${code}</body></html>`;
  }
  if (/<html[\s>]/i.test(code) || /<!doctype/i.test(code)) {
    return code;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:20px;box-sizing:border-box;background:#ffffff;color:#111827;font-family:system-ui,-apple-system,sans-serif;}</style></head><body>${code}</body></html>`;
}

export function PlaygroundPage() {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const initialTab: DemoTab =
    initialTabParam === "doc"
      ? "doc"
      : initialTabParam === "studio"
      ? "studio"
      : "chat";
  const [activeTab, setActiveTab] = React.useState<DemoTab>(initialTab);
  const [sidebarOpen, setSidebarOpen] = React.useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );
  const [historySearch, setHistorySearch] = React.useState("");
  const [modelMenuOpen, setModelMenuOpen] = React.useState(false);
  const [langMenuOpen, setLangMenuOpen] = React.useState(false);

  const [sessions, setSessions] = React.useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = React.useState<string>(
    () => `sess-${Date.now()}`
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [selectedModel, setSelectedModel] = React.useState("wurie-llm-70b");
  const [language, setLanguage] = React.useState<ChatLanguage>(() => {
    const paramLang = searchParams.get("lang");
    if (
      paramLang === "Auto" ||
      paramLang === "English" ||
      paramLang === "French" ||
      paramLang === "Pular" ||
      paramLang === "Susu" ||
      paramLang === "Maninka"
    ) {
      return paramLang;
    }
    return "Auto";
  });

  const [inputPrompt, setInputPrompt] = React.useState("");
  const [attachments, setAttachments] = React.useState<AttachmentItem[]>([]);
  const [isRecording, setIsRecording] = React.useState(false);
  const [isTranscribing, setIsTranscribing] = React.useState(false);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [useWebSearch, setUseWebSearch] = React.useState(false);
  const [agentMode, setAgentMode] = React.useState(false);
  const [outputScript, setOutputScript] = React.useState<OutputScript>("Latin");
  const [translitOpen, setTranslitOpen] = React.useState(false);
  const [translitInput, setTranslitInput] = React.useState("");
  const [translitTarget, setTranslitTarget] = React.useState<OutputScript>("Adlam");
  const [translitOutput, setTranslitOutput] = React.useState("");
  const [translitDetected, setTranslitDetected] = React.useState("");
  const [translitLoading, setTranslitLoading] = React.useState(false);
  const isOnline = useOnlineStatus();
  const [offlineQueueCount, setOfflineQueueCount] = React.useState(0);
  const [syncingOffline, setSyncingOffline] = React.useState(false);
  const [communitySummary, setCommunitySummary] = React.useState<{
    totalCount: number;
    bonusQuotaTokens: number;
  } | null>(null);
  const [knowledgeBases, setKnowledgeBases] = React.useState<
    Array<{ id: string; name: string; docCount: number }>
  >([]);
  const [selectedKbId, setSelectedKbId] = React.useState<string>("");
  const [dialectModalOpen, setDialectModalOpen] = React.useState(false);
  const [dialectSeed, setDialectSeed] = React.useState<{
    language: string;
    sourceText: string;
    correctedText: string;
  }>({ language: "Pular", sourceText: "", correctedText: "" });
  const [chatError, setChatError] = React.useState<string | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = React.useState<number | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = React.useState<string | null>(
    null
  );
  const [voiceModeActive, setVoiceModeActive] = React.useState(false);
  const [voicePhase, setVoicePhase] = React.useState<
    "idle" | "listening" | "thinking" | "speaking"
  >("idle");
  const [audioLevel, setAudioLevel] = React.useState(0);
  const [canvasArtifact, setCanvasArtifact] = React.useState<{
    lang: string;
    code: string;
  } | null>(null);
  const [canvasMode, setCanvasMode] = React.useState<"preview" | "code">(
    "preview"
  );
  const [copiedCanvas, setCopiedCanvas] = React.useState(false);
  const [resolvedPlan, setResolvedPlan] = React.useState<string>("guest");
  const [isPaidAdFree, setIsPaidAdFree] = React.useState<boolean>(false);

  const handlePlanResolved = React.useCallback(
    (plan: string, adFree: boolean) => {
      setResolvedPlan(plan);
      setIsPaidAdFree(adFree);
    },
    []
  );

  const threadEndRef = React.useRef<HTMLDivElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const modelMenuRef = React.useRef<HTMLDivElement | null>(null);
  const langMenuRef = React.useRef<HTMLDivElement | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const activeAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const analyserRafRef = React.useRef<number | null>(null);
  const autoQueryFiredRef = React.useRef(false);
  const voiceModeActiveRef = React.useRef(false);
  const voiceSendPendingRef = React.useRef(false);

  // Tab B: WurieDoc Live State
  const [selectedDocId, setSelectedDocId] = React.useState(
    PLAYGROUND_DOC_SAMPLES[0].id
  );
  const [docTitle, setDocTitle] = React.useState(PLAYGROUND_DOC_SAMPLES[0].title);
  const [docRawText, setDocRawText] = React.useState(
    PLAYGROUND_DOC_SAMPLES[0].rawText
  );
  const [extractedJson, setExtractedJson] = React.useState<Record<
    string,
    unknown
  > | null>(PLAYGROUND_DOC_SAMPLES[0].extractedJson);
  const [docLatencyMs, setDocLatencyMs] = React.useState<number>(
    PLAYGROUND_DOC_SAMPLES[0].latencyMs
  );
  const [isExtracting, setIsExtracting] = React.useState(false);
  const [docError, setDocError] = React.useState<string | null>(null);
  const [copiedJson, setCopiedJson] = React.useState(false);
  const [docDragOver, setDocDragOver] = React.useState(false);
  const [docFile, setDocFile] = React.useState<{
    name: string;
    mimeType: string;
    sizeBytes: number;
    base64Data: string;
    previewUrl?: string;
  } | null>(null);
  const docFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const fetchSessions = React.useCallback(async () => {
    if (!user) {
      setSessions([]);
      return;
    }
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/playground/sessions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.sessions)) {
        setSessions(data.sessions);
      }
    } catch {
      // ignore initial fetch error
    }
  }, [user, getFreshToken]);

  const fetchCommunitySummary = React.useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (user) {
        const token = await getFreshToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch("/api/community/contributions", { headers });
      if (!res.ok) return;
      const data = await res.json();
      setCommunitySummary({
        totalCount: Number(data.totalCount ?? 0),
        bonusQuotaTokens: Number(data.bonusQuotaTokens ?? 0),
      });
    } catch {
      // ignore offline
    }
  }, [user, getFreshToken]);

  const fetchKnowledgeBases = React.useCallback(async () => {
    if (!user) {
      setKnowledgeBases([]);
      setSelectedKbId("");
      return;
    }
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/knowledge-bases", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.knowledgeBases)) {
        setKnowledgeBases(data.knowledgeBases);
      }
    } catch {
      // ignore transient errors
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    fetchSessions();
    fetchCommunitySummary();
    void fetchKnowledgeBases();
  }, [fetchSessions, fetchCommunitySummary, fetchKnowledgeBases]);

  React.useEffect(() => {
    listOfflineTurns().then((items) => setOfflineQueueCount(items.length));
    const onQueueEvt = (ev: Event) => {
      const detail = (ev as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") {
        setOfflineQueueCount(detail.count);
      } else {
        listOfflineTurns().then((items) => setOfflineQueueCount(items.length));
      }
    };
    window.addEventListener(OFFLINE_QUEUE_EVENT, onQueueEvt);
    return () => window.removeEventListener(OFFLINE_QUEUE_EVENT, onQueueEvt);
  }, []);

  React.useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab === "doc" || paramTab === "chat" || paramTab === "studio") {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  React.useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputPrompt, messages.length]);

  React.useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (modelMenuRef.current && !modelMenuRef.current.contains(target)) {
        setModelMenuOpen(false);
      }
      if (langMenuRef.current && !langMenuRef.current.contains(target)) {
        setLangMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModelMenuOpen(false);
        setLangMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  React.useEffect(() => {
    return () => {
      voiceModeActiveRef.current = false;
      if (analyserRafRef.current !== null) {
        cancelAnimationFrame(analyserRafRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const sendPrompt = React.useCallback(
    async (
      promptToSend: string,
      targetLang: ChatLanguage,
      explicitAttachments?: AttachmentItem[],
      baseMessages?: ChatMessage[],
      overrideFlags?: { agentMode?: boolean; useWebSearch?: boolean; modelId?: string }
    ): Promise<{ assistantId: string; text: string } | null> => {
      const trimmed = promptToSend.trim();
      const currentAttachments = explicitAttachments ?? attachments;
      if (!trimmed && currentAttachments.length === 0) return null;
      if (isStreaming) return null;

      const finalPrompt =
        trimmed ||
        `Analyze the attached file(s): ${currentAttachments
          .map((a) => a.name)
          .join(", ")}`;

      const effectiveAgentMode = overrideFlags?.agentMode ?? agentMode;
      const effectiveSearch = overrideFlags?.useWebSearch ?? useWebSearch;
      const effectiveModel = overrideFlags?.modelId ?? selectedModel;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        language: targetLang,
        content: finalPrompt,
        attachments: currentAttachments.map((a) => ({
          name: a.name,
          mimeType: a.mimeType,
          previewUrl: a.previewUrl,
        })),
      };

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await enqueueOfflineTurn({
          kind: "chat",
          prompt: finalPrompt,
          language: targetLang,
          modelId: effectiveModel,
          useWebSearch: effectiveSearch,
          agentMode: effectiveAgentMode,
          sessionId: activeSessionId,
        });
        const prior = baseMessages ?? messages;
        setMessages([...prior, { ...userMsg, queuedOffline: true }]);
        setInputPrompt("");
        setAttachments([]);
        toast.info("Offline — prompt queued and will send when signal returns.");
        return null;
      }

      setChatError(null);
      setIsStreaming(true);

      const assistantPlaceholderId = `a-${Date.now() + 1}`;
      const priorMessages = baseMessages ?? messages;
      const historySnapshot = priorMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setMessages([
        ...priorMessages,
        userMsg,
        {
          id: assistantPlaceholderId,
          role: "assistant",
          language: targetLang,
          model: effectiveAgentMode ? "wuuri-multi-agent" : effectiveModel,
          content: "",
          agentSteps: effectiveAgentMode ? [] : undefined,
        },
      ]);
      setInputPrompt("");
      setAttachments([]);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const token = await getFreshToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const response = await fetch("/api/v1/chat/completions", {
          method: "POST",
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            sessionId: activeSessionId,
            prompt: finalPrompt,
            language: targetLang,
            outputScript,
            modelId: effectiveModel,
            useWebSearch: effectiveSearch,
            agentMode: effectiveAgentMode,
            knowledgeBaseId: selectedKbId || undefined,
            attachments: currentAttachments.map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              base64Data: a.base64Data,
            })),
            history: historySnapshot,
          }),
        });

        if (!response.ok || !response.body) {
          const errPayload = await response.json().catch(() => ({}));
          const errText =
            typeof errPayload?.error === "string"
              ? errPayload.error
              : errPayload?.error?.message ||
                `Server returned ${response.status}`;
          throw new Error(errText);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        let accumulatedText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() || "";

          for (const evt of events) {
            const line = evt.trim();
            if (!line.startsWith("data: ")) continue;
            const payload = JSON.parse(line.slice(6)) as {
              type:
                | "dialect_grounding"
                | "delta"
                | "sources"
                | "agent_step"
                | "agent_artifact"
                | "done"
                | "error";
              count?: number;
              languages?: string[];
              content?: string;
              sources?: GroundingSource[];
              step?: AgentStepTrace;
              html?: string;
              title?: string;
              webhookStatus?: string;
              latencyMs?: number;
              model?: string;
              outputScript?: OutputScript;
              error?: string;
              session?: ChatSession;
            };

            if (
              payload.type === "dialect_grounding" &&
              typeof payload.count === "number" &&
              payload.count > 0
            ) {
              const groundingCount = payload.count;
              const groundingLangs = Array.isArray(payload.languages)
                ? payload.languages
                : [];
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? {
                        ...m,
                        dialectGrounding: {
                          count: groundingCount,
                          languages: groundingLangs,
                        },
                      }
                    : m
                )
              );
            } else if (payload.type === "agent_step" && payload.step) {
              const step = payload.step;
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== assistantPlaceholderId) return m;
                  const existing = m.agentSteps ?? [];
                  const filtered = existing.filter((s) => s.agent !== step.agent);
                  return { ...m, agentSteps: [...filtered, step] };
                })
              );
            } else if (payload.type === "agent_artifact" && payload.html) {
              const reportHtml = payload.html;
              const reportTitle = payload.title || "Multi-Agent Operational Report";
              const whStatus = payload.webhookStatus;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? {
                        ...m,
                        agentReportHtml: reportHtml,
                        agentReportTitle: reportTitle,
                        webhookStatus: whStatus,
                      }
                    : m
                )
              );
              setCanvasArtifact({ lang: "html", code: reportHtml });
              setCanvasMode("preview");
            } else if (payload.type === "delta" && payload.content) {
              accumulatedText += payload.content;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? { ...m, content: m.content + payload.content }
                    : m
                )
              );
            } else if (
              payload.type === "sources" &&
              Array.isArray(payload.sources)
            ) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? { ...m, sources: payload.sources }
                    : m
                )
              );
            } else if (payload.type === "done") {
              if (payload.latencyMs) setLastLatencyMs(payload.latencyMs);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? {
                        ...m,
                        latencyMs: payload.latencyMs,
                        model: payload.model,
                        outputScript: payload.outputScript || outputScript,
                      }
                    : m
                )
              );
              if (payload.session) {
                setSessions((prev) => {
                  const filtered = prev.filter(
                    (s) => s.id !== payload.session!.id
                  );
                  return [payload.session!, ...filtered];
                });
              }
            } else if (payload.type === "error") {
              throw new Error(payload.error || "Inference stream error.");
            }
          }
        }
        return {
          assistantId: assistantPlaceholderId,
          text: accumulatedText.trim(),
        };
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          toast.info("Generation stopped");
        } else if (typeof navigator !== "undefined" && !navigator.onLine) {
          await enqueueOfflineTurn({
            kind: "chat",
            prompt: finalPrompt,
            language: targetLang,
            modelId: effectiveModel,
            useWebSearch: effectiveSearch,
            agentMode: effectiveAgentMode,
            sessionId: activeSessionId,
          });
          setMessages((prev) =>
            prev
              .filter((m) => m.id !== assistantPlaceholderId)
              .map((m) =>
                m.id === userMsg.id ? { ...m, queuedOffline: true } : m
              )
          );
          toast.info("Network dropped — saved to offline queue.");
        } else {
          const message =
            err instanceof Error
              ? err.message
              : "Unable to complete response.";
          setChatError(message);
          setMessages((prev) =>
            prev.filter((m) => m.id !== assistantPlaceholderId)
          );
        }
        return null;
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [
      activeSessionId,
      agentMode,
      attachments,
      getFreshToken,
      isStreaming,
      messages,
      outputScript,
      selectedKbId,
      selectedModel,
      useWebSearch,
    ]
  );

  const handleRunTransliterate = React.useCallback(async () => {
    const cleanText = translitInput.trim();
    if (!cleanText || translitLoading) return;
    setTranslitLoading(true);
    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/v1/scripts/transliterate", {
        method: "POST",
        headers,
        body: JSON.stringify({
          text: cleanText,
          sourceScript: "Auto",
          targetScript: translitTarget,
          languageHint: language === "Auto" ? "Pular" : language,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Script conversion failed.");
      }
      setTranslitOutput(json.transliteratedText || "");
      setTranslitDetected(json.detectedSourceScript || "Auto");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to transliterate script."
      );
    } finally {
      setTranslitLoading(false);
    }
  }, [getFreshToken, language, translitInput, translitLoading, translitTarget]);

  const syncOfflineQueue = React.useCallback(async () => {
    if (syncingOffline || !navigator.onLine) return;
    const queued = await listOfflineTurns();
    if (queued.length === 0) return;

    setSyncingOffline(true);
    let syncedCount = 0;
    try {
      const token = await getFreshToken();
      for (const item of queued) {
        try {
          let resolvedPrompt = item.prompt || "";
          if (item.kind === "voice" && item.base64Audio) {
            const headers: Record<string, string> = {
              "Content-Type": "application/json",
            };
            if (token) headers.Authorization = `Bearer ${token}`;
            const trRes = await fetch("/api/v1/audio/transcriptions", {
              method: "POST",
              headers,
              body: JSON.stringify({
                base64Audio: item.base64Audio,
                mimeType: item.mimeType || "audio/webm",
                languageHint:
                  item.language === "Auto" ? undefined : item.language,
              }),
            });
            if (!trRes.ok) continue;
            const trData = await trRes.json();
            resolvedPrompt = String(trData.text || "").trim();
            if (!resolvedPrompt) {
              await removeOfflineTurn(item.id);
              continue;
            }
          }

          if (resolvedPrompt) {
            const langChoice: ChatLanguage =
              item.language === "English" ||
              item.language === "French" ||
              item.language === "Pular" ||
              item.language === "Susu" ||
              item.language === "Maninka"
                ? item.language
                : "Auto";
            await sendPrompt(resolvedPrompt, langChoice, [], undefined, {
              agentMode: item.agentMode,
              useWebSearch: item.useWebSearch,
              modelId: item.modelId,
            });
            syncedCount += 1;
          }
          await removeOfflineTurn(item.id);
        } catch {
          // keep remaining items queued for next sync attempt
        }
      }
      if (syncedCount > 0) {
        setMessages((prev) =>
          prev.map((m) =>
            m.queuedOffline ? { ...m, queuedOffline: false } : m
          )
        );
        toast.success(
          `Synced ${syncedCount} offline field item${syncedCount > 1 ? "s" : ""}`
        );
      }
    } finally {
      setSyncingOffline(false);
    }
  }, [getFreshToken, sendPrompt, syncingOffline]);

  React.useEffect(() => {
    if (isOnline && offlineQueueCount > 0 && !syncingOffline && !isStreaming) {
      void syncOfflineQueue();
    }
  }, [isOnline, offlineQueueCount, syncingOffline, isStreaming, syncOfflineQueue]);

  React.useEffect(() => {
    const queryPrompt = searchParams.get("q");
    if (queryPrompt && !autoQueryFiredRef.current) {
      autoQueryFiredRef.current = true;
      const paramLang = searchParams.get("lang");
      const targetLang: ChatLanguage =
        paramLang === "Auto" ||
        paramLang === "French" ||
        paramLang === "Pular" ||
        paramLang === "Susu" ||
        paramLang === "Maninka" ||
        paramLang === "English"
          ? paramLang
          : "Auto";
      setLanguage(targetLang);
      void sendPrompt(queryPrompt, targetLang, [], []);
    }
  }, [searchParams, sendPrompt]);

  const handleStopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleRegenerate = (assistantIdx: number) => {
    if (isStreaming) return;
    const precedingMessages = messages.slice(0, assistantIdx);
    const lastUserMsg = [...precedingMessages]
      .reverse()
      .find((m) => m.role === "user");
    if (!lastUserMsg) return;
    const baseWithoutPair = messages.slice(
      0,
      precedingMessages.lastIndexOf(lastUserMsg)
    );
    sendPrompt(lastUserMsg.content, language, [], baseWithoutPair);
  };

  const handleListenSpeech = React.useCallback(
    async (
      msgId: string,
      text: string,
      options?: { onPlaybackFinished?: () => void }
    ) => {
      if (speakingMessageId === msgId && !options?.onPlaybackFinished) {
        if (activeAudioRef.current) {
          activeAudioRef.current.pause();
          activeAudioRef.current = null;
        }
        setSpeakingMessageId(null);
        return;
      }

      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }

      setSpeakingMessageId(msgId);
      try {
        const token = await getFreshToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers.Authorization = `Bearer ${token}`;
        const speechText = text.replace(/```[\s\S]*?```/g, " Code block omitted. ").slice(0, 580);
        const res = await fetch("/api/v1/audio/speech", {
          method: "POST",
          headers,
          body: JSON.stringify({ text: speechText, language }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Unable to synthesize speech.");
        }

        const audio = new Audio(`data:audio/wav;base64,${data.base64Wav}`);
        activeAudioRef.current = audio;
        audio.onended = () => {
          setSpeakingMessageId(null);
          activeAudioRef.current = null;
          options?.onPlaybackFinished?.();
        };
        audio.onerror = () => {
          setSpeakingMessageId(null);
          activeAudioRef.current = null;
          options?.onPlaybackFinished?.();
        };
        await audio.play();
      } catch (err) {
        setSpeakingMessageId(null);
        toast.error(
          err instanceof Error ? err.message : "Audio playback failed."
        );
        options?.onPlaybackFinished?.();
      }
    },
    [getFreshToken, language, speakingMessageId]
  );

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const allowedRasterImages = new Set([
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/gif",
    ]);
    const allowedDocs = new Set([
      "application/pdf",
      "text/plain",
      "text/csv",
      "text/markdown",
      "application/json",
    ]);
    const files = Array.from(e.target.files || []);
    for (const file of files.slice(0, 3)) {
      if (file.size > 6 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 6 MB limit.`);
        continue;
      }
      const mimeType = (file.type || "text/plain").toLowerCase();
      const isImage = allowedRasterImages.has(mimeType);
      if (!isImage && !allowedDocs.has(mimeType)) {
        toast.error(
          `${file.name}: unsupported format. Use PNG, JPG, WebP, GIF, PDF, or text.`
        );
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const resultStr = String(reader.result || "");
        const commaIndex = resultStr.indexOf(",");
        const base64Data =
          commaIndex !== -1 ? resultStr.slice(commaIndex + 1) : resultStr;
        setAttachments((prev) => [
          ...prev,
          {
            id: `att-${Date.now()}-${Math.random()}`,
            name: file.name,
            mimeType,
            base64Data,
            previewUrl: isImage ? resultStr : undefined,
          },
        ]);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  };

  const stopAudioMeter = React.useCallback(() => {
    if (analyserRafRef.current !== null) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const startAudioMeter = React.useCallback(
    (stream: MediaStream) => {
      stopAudioMeter();
      try {
        const AudioContextCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioContextCtor) return;
        const ctx = new AudioContextCtor();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);
        const dataArray = new Uint8Array(analyser.fftSize);

        const tick = () => {
          if (!audioCtxRef.current) return;
          analyser.getByteTimeDomainData(dataArray);
          let sumSq = 0;
          for (let i = 0; i < dataArray.length; i += 1) {
            const centered = (dataArray[i] - 128) / 128;
            sumSq += centered * centered;
          }
          const rms = Math.sqrt(sumSq / dataArray.length);
          const normalized = Math.min(1, Math.max(0, rms * 3.6));
          setAudioLevel(normalized);
          analyserRafRef.current = requestAnimationFrame(tick);
        };
        analyserRafRef.current = requestAnimationFrame(tick);
      } catch {
        // Fallback smoothly if browser blocks Web Audio metering
      }
    },
    [stopAudioMeter]
  );

  const stopVoiceConversation = React.useCallback(() => {
    voiceModeActiveRef.current = false;
    voiceSendPendingRef.current = false;
    setVoiceModeActive(false);
    setVoicePhase("idle");
    setIsRecording(false);
    stopAudioMeter();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    setSpeakingMessageId(null);
  }, [stopAudioMeter]);

  const beginVoiceListening = React.useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone access is required for Voice Conversation.");
      stopVoiceConversation();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!voiceModeActiveRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      startAudioMeter(stream);
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stopAudioMeter();
        stream.getTracks().forEach((t) => t.stop());
        if (!voiceModeActiveRef.current || !voiceSendPendingRef.current) {
          setIsRecording(false);
          return;
        }
        voiceSendPendingRef.current = false;
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 200) {
          if (voiceModeActiveRef.current) {
            beginVoiceListening();
          }
          return;
        }
        setVoicePhase("thinking");
        setIsTranscribing(true);
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const dataUrl = String(reader.result || "");
            const base64Audio = dataUrl.split(",")[1] || "";
            const token = await getFreshToken();
            const headers: Record<string, string> = {
              "Content-Type": "application/json",
            };
            if (token) headers.Authorization = `Bearer ${token}`;
            const res = await fetch("/api/v1/audio/transcriptions", {
              method: "POST",
              headers,
              body: JSON.stringify({
                base64Audio,
                mimeType: blob.type || "audio/webm",
                languageHint: language === "Auto" ? undefined : language,
              }),
            });
            const payload = await res.json();
            if (!res.ok) {
              throw new Error(payload.error || "Transcription failed.");
            }
            const transcript = String(payload.text || "").trim();
            setIsTranscribing(false);
            if (!transcript || !voiceModeActiveRef.current) {
              if (voiceModeActiveRef.current) {
                setVoicePhase("listening");
                beginVoiceListening();
              }
              return;
            }
            const reply = await sendPrompt(transcript, language);
            if (!reply?.text || !voiceModeActiveRef.current) {
              if (voiceModeActiveRef.current) {
                setVoicePhase("listening");
                beginVoiceListening();
              }
              return;
            }
            setVoicePhase("speaking");
            await handleListenSpeech(reply.assistantId, reply.text, {
              onPlaybackFinished: () => {
                if (voiceModeActiveRef.current) {
                  setVoicePhase("listening");
                  void beginVoiceListening();
                } else {
                  setVoicePhase("idle");
                }
              },
            });
          } catch (err) {
            setIsTranscribing(false);
            toast.error(
              err instanceof Error
                ? err.message
                : "Voice conversation step failed."
            );
            stopVoiceConversation();
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setVoicePhase("listening");
    } catch {
      toast.error("Please allow microphone access to start Voice Conversation.");
      stopVoiceConversation();
    }
  }, [
    getFreshToken,
    handleListenSpeech,
    language,
    sendPrompt,
    startAudioMeter,
    stopAudioMeter,
    stopVoiceConversation,
  ]);

  const handleToggleVoiceConversation = async () => {
    if (voiceModeActive) {
      stopVoiceConversation();
      return;
    }
    if (isRecording && mediaRecorderRef.current?.state !== "inactive") {
      mediaRecorderRef.current?.stop();
    }
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
      setSpeakingMessageId(null);
    }
    voiceModeActiveRef.current = true;
    setVoiceModeActive(true);
    setVoicePhase("listening");
    await beginVoiceListening();
  };

  const handleVoiceSubmitTurn = () => {
    if (voicePhase === "listening" && mediaRecorderRef.current?.state !== "inactive") {
      voiceSendPendingRef.current = true;
      setIsRecording(false);
      mediaRecorderRef.current?.stop();
    } else if (voicePhase === "speaking") {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      setSpeakingMessageId(null);
      if (voiceModeActiveRef.current) {
        setVoicePhase("listening");
        void beginVoiceListening();
      }
    }
  };

  const handleToggleMic = async () => {
    if (voiceModeActive) {
      handleVoiceSubmitTurn();
      return;
    }
    if (isRecording) {
      setIsRecording(false);
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      const matched =
        PLAYGROUND_CHAT_SAMPLES.find((s) => s.language === language) ||
        PLAYGROUND_CHAT_SAMPLES[0];
      setInputPrompt(matched.voiceTranscript);
      toast.info("Browser microphone unavailable — loaded a sample voice note");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      startAudioMeter(stream);
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stopAudioMeter();
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 200) return;

        const reader = new FileReader();
        reader.onload = async () => {
          const dataUrl = String(reader.result || "");
          const base64Audio = dataUrl.split(",")[1] || "";

          if (typeof navigator !== "undefined" && !navigator.onLine) {
            await enqueueOfflineTurn({
              kind: "voice",
              base64Audio,
              mimeType: blob.type || "audio/webm",
              language,
              modelId: selectedModel,
              useWebSearch,
              agentMode,
              sessionId: activeSessionId,
            });
            setMessages((prev) => [
              ...prev,
              {
                id: `u-voice-${Date.now()}`,
                role: "user",
                language,
                content: "[Voice note recorded offline — queued for transcription]",
                queuedOffline: true,
              },
            ]);
            setIsTranscribing(false);
            toast.info("Voice note saved offline — will auto-sync when online.");
            return;
          }

          setIsTranscribing(true);
          try {
            const token = await getFreshToken();
            const headers: Record<string, string> = {
              "Content-Type": "application/json",
            };
            if (token) headers.Authorization = `Bearer ${token}`;
            const res = await fetch("/api/v1/audio/transcriptions", {
              method: "POST",
              headers,
              body: JSON.stringify({
                base64Audio,
                mimeType: blob.type || "audio/webm",
                languageHint: language === "Auto" ? undefined : language,
              }),
            });
            const payload = await res.json();
            if (!res.ok) {
              throw new Error(payload.error || "Transcription failed.");
            }
            if (payload.text) {
              setInputPrompt((prev) =>
                prev ? `${prev} ${payload.text}` : payload.text
              );
              toast.success(`Transcribed in ${payload.latencyMs} ms`);
            }
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Audio transcription failed."
            );
          } finally {
            setIsTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      const matched =
        PLAYGROUND_CHAT_SAMPLES.find((s) => s.language === language) ||
        PLAYGROUND_CHAT_SAMPLES[0];
      setInputPrompt(matched.voiceTranscript);
      toast.info("Microphone permission not granted — loaded a sample note");
    }
  };

  const handleNewChat = () => {
    stopVoiceConversation();
    setActiveTab("chat");
    setActiveSessionId(`sess-${Date.now()}`);
    setMessages([]);
    setChatError(null);
    setLastLatencyMs(null);
    setAttachments([]);
    setCanvasArtifact(null);
    setSearchParams({ tab: "chat" });
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleLoadSession = (session: ChatSession) => {
    stopVoiceConversation();
    setActiveTab("chat");
    setActiveSessionId(session.id);
    setMessages(session.messages);
    if (
      session.language === "Auto" ||
      session.language === "English" ||
      session.language === "French" ||
      session.language === "Pular" ||
      session.language === "Susu" ||
      session.language === "Maninka"
    ) {
      setLanguage(session.language);
    }
    setChatError(null);
    setCanvasArtifact(null);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };

  const handleDeleteSession = async (
    e: React.MouseEvent,
    sessionId: string
  ) => {
    e.stopPropagation();
    try {
      const token = await getFreshToken();
      if (!token) return;
      await fetch(`/api/playground/sessions/${sessionId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        handleNewChat();
      }
      toast.success("Conversation deleted");
    } catch {
      toast.error("Failed to delete conversation");
    }
  };

  const handleExportMarkdown = () => {
    if (messages.length === 0) return;
    const md = messages
      .map(
        (m) =>
          `### ${m.role === "user" ? "You" : "Wuuri"}\n\n${m.content}`
      )
      .join("\n\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wuuri-${activeSessionId}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported as Markdown");
  };

  const handleDocFileSelect = (file: File) => {
    if (file.size > 8 * 1024 * 1024) {
      toast.error(`${file.name} exceeds 8 MB limit.`);
      return;
    }

    const mimeType = file.type || "application/octet-stream";
    const isTextLike =
      mimeType.startsWith("text/") ||
      file.name.endsWith(".txt") ||
      file.name.endsWith(".csv") ||
      file.name.endsWith(".md");

    if (isTextLike) {
      const reader = new FileReader();
      reader.onload = () => {
        setDocFile(null);
        setSelectedDocId("custom");
        setDocTitle(file.name);
        setDocRawText(String(reader.result || ""));
        setDocError(null);
        toast.success(`Loaded ${file.name}`);
      };
      reader.readAsText(file);
      return;
    }

    const isSupportedVisual =
      mimeType.startsWith("image/") || mimeType === "application/pdf";
    if (!isSupportedVisual) {
      toast.error("Please upload a PNG, JPG, WebP, PDF, or text file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultStr = String(reader.result || "");
      const commaIndex = resultStr.indexOf(",");
      const base64Data =
        commaIndex !== -1 ? resultStr.slice(commaIndex + 1) : resultStr;
      setDocFile({
        name: file.name,
        mimeType,
        sizeBytes: file.size,
        base64Data,
        previewUrl: mimeType.startsWith("image/") ? resultStr : undefined,
      });
      setSelectedDocId("custom");
      setDocTitle(file.name);
      setDocRawText("");
      setDocError(null);
      toast.success(`Ready to extract ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handleExtractDoc = async () => {
    if ((!docRawText.trim() && !docFile) || isExtracting) return;
    setIsExtracting(true);
    setDocError(null);

    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch("/api/v1/documents/extract", {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: docTitle,
          rawText: docRawText,
          documentHint: docTitle,
          fileAttachment: docFile
            ? {
                name: docFile.name,
                mimeType: docFile.mimeType,
                base64Data: docFile.base64Data,
              }
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Document extraction failed.");
      }

      setExtractedJson(data.extractedJson);
      setDocLatencyMs(data.latencyMs);
      toast.success(`Structured JSON extracted in ${data.latencyMs} ms`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to extract document.";
      setDocError(message);
      toast.error(message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleDownloadJson = () => {
    if (!extractedJson) return;
    const blob = new Blob([JSON.stringify(extractedJson, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wuriedoc-${docTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON downloaded");
  };

  const handleCopyJson = async () => {
    if (!extractedJson) return;
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(extractedJson, null, 2)
      );
      setCopiedJson(true);
      toast.success("JSON copied");
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      toast.error("Unable to copy automatically.");
    }
  };

  const filteredSessions = sessions.filter((s) =>
    s.title.toLowerCase().includes(historySearch.trim().toLowerCase())
  );
  const currentModelObj =
    MODEL_OPTIONS.find((m) => m.id === selectedModel) || MODEL_OPTIONS[0];
  const firstName = user?.displayName?.split(" ")[0];

  const renderComposer = (centered: boolean) => (
    <motion.form
      layoutId="wuuri-composer-shell"
      transition={{ duration: 0.28, ease: EASE_SNAPPY }}
      onSubmit={(e) => {
        e.preventDefault();
        sendPrompt(inputPrompt, language);
      }}
      className={cn(
        "rounded-[28px] border border-[#CDD3E0] dark:border-white/12 bg-[#FFFFFF] dark:bg-[#11131A] px-4 pt-3.5 pb-3 transition-colors focus-within:border-[#2836D8]/60 dark:focus-within:border-[#5B76FF]/60 focus-within:bg-white dark:focus-within:bg-[#161923]",
        centered
          ? "shadow-[0_18px_48px_-24px_rgba(20,21,24,0.14)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)]"
          : ""
      )}
    >
      {attachments.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-2 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] px-3 py-1.5 text-xs"
            >
              {att.previewUrl && (
                <img
                  src={att.previewUrl}
                  alt={att.name}
                  className="h-6 w-6 rounded-md object-cover"
                />
              )}
              <span className="max-w-[160px] truncate text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                {att.name}
              </span>
              <button
                type="button"
                onClick={() =>
                  setAttachments((prev) =>
                    prev.filter((item) => item.id !== att.id)
                  )
                }
                aria-label={`Remove ${att.name}`}
                className="text-[#6B7280] hover:text-[#0F1420] dark:text-[#7B8498] dark:hover:text-[#F4F6FA] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        rows={centered ? 2 : 1}
        value={inputPrompt}
        onChange={(e) => setInputPrompt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendPrompt(inputPrompt, language);
          }
        }}
        placeholder="Message Wuuri in Pular, Susu, Maninka, French, or English..."
        className="w-full resize-none bg-transparent px-1.5 text-[15px] leading-relaxed text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] dark:placeholder:text-[#7B8498] focus:outline-none"
      />

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.txt,.csv,.json,.md"
            onChange={handleFileAttach}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach file or image"
            aria-label="Attach file or image"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setUseWebSearch((v) => !v)}
            aria-pressed={useWebSearch}
            title="Ground answers with live web search"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
              useWebSearch
                ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
            )}
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => setAgentMode((v) => !v)}
            aria-pressed={agentMode}
            title="Run 5-agent Wuuri orchestration & Canvas report"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
              agentMode
                ? "bg-[#2836D8] text-white dark:bg-[#4F68F6] shadow-xs"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
            )}
          >
            <Workflow className="h-3.5 w-3.5" />
            <span>Agents</span>
          </button>

          {user && knowledgeBases.length > 0 && (
            <label
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                selectedKbId
                  ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                  : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
              )}
              title="Ground answers with a Workspace Knowledge Base"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <select
                aria-label="Workspace Knowledge Base"
                value={selectedKbId}
                onChange={(e) => setSelectedKbId(e.target.value)}
                className="max-w-[115px] truncate bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                <option value="">No KB</option>
                {knowledgeBases.map((kb) => (
                  <option key={kb.id} value={kb.id}>
                    {kb.name} ({kb.docCount})
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={() => {
              setActiveTab("doc");
              setSearchParams({ tab: "doc" });
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="hidden sm:inline">Documents</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("studio");
              setSearchParams({ tab: "studio" });
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="hidden sm:inline">Studio</span>
          </button>

          <button
            type="button"
            onClick={() => setTranslitOpen((v) => !v)}
            aria-pressed={translitOpen}
            title="Open Latin / Adlam / N'Ko script converter"
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
              translitOpen
                ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
            )}
          >
            <Languages className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Scripts</span>
          </button>

          <select
            aria-label="Reply writing script"
            title="Select reply writing script (Latin, Adlam, or N'Ko)"
            value={outputScript}
            onChange={(e) => setOutputScript(e.target.value as OutputScript)}
            className={cn(
              "h-8 rounded-full border px-2.5 text-xs font-medium focus:outline-none cursor-pointer",
              outputScript !== "Latin"
                ? "border-[#2836D8]/45 bg-[#2836D8]/10 text-[#2836D8] dark:border-[#5B76FF]/45 dark:bg-[#5B76FF]/15 dark:text-[#5B76FF]"
                : "border-[#CDD3E0] dark:border-white/12 bg-transparent text-[#4E5668] dark:text-[#9CA5B8]"
            )}
          >
            <option value="Latin">Latin</option>
            <option value="Adlam">Adlam · 𞤀𞤣𞤤𞤢𞤥</option>
            <option value="N'Ko">N&apos;Ko · ߒߞߏ</option>
          </select>

          <div className="relative" ref={langMenuRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5 text-[#6B7280] dark:text-[#7B8498]" />
              <span>{language === "Auto" ? "Auto" : language}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {langMenuOpen && (
              <div className="absolute bottom-10 left-0 z-30 w-48 rounded-2xl border border-[#CDD3E0] dark:border-white/12 bg-[#FFFFFF] dark:bg-[#11131A] p-1.5 shadow-xl">
                {LANGUAGES.map((langOpt) => (
                  <button
                    key={langOpt.value}
                    type="button"
                    onClick={() => {
                      setLanguage(langOpt.value);
                      setLangMenuOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs transition-colors cursor-pointer",
                      language === langOpt.value
                        ? "bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 text-[#2836D8] dark:text-[#5B76FF] font-semibold"
                        : "text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/5"
                    )}
                  >
                    <div>
                      <span className="block">{langOpt.label}</span>
                      {langOpt.hint && (
                        <span className="block text-[10px] font-normal text-[#6B7280] dark:text-[#7B8498]">
                          {langOpt.hint}
                        </span>
                      )}
                    </div>
                    {language === langOpt.value && <Check className="h-3 w-3 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isRecording && !voiceModeActive && (
            <div aria-hidden="true" className="flex items-center gap-1 mr-1">
              {[0.55, 0.95, 0.72, 1.1, 0.65].map((weight, idx) => (
                <span
                  key={idx}
                  style={{
                    height: "18px",
                    transform: `scaleY(${Math.max(
                      0.25,
                      Math.min(1.25, 0.25 + audioLevel * weight * 1.1)
                    )})`,
                  }}
                  className="w-0.5 rounded-full bg-rose-500 transition-transform duration-75"
                />
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleMic}
            disabled={isTranscribing}
            aria-label={isRecording ? "Stop recording" : "Dictate voice"}
            title={isRecording ? "Stop dictation" : "Dictate text"}
            className={cn(
              "inline-flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full transition-colors cursor-pointer",
              isRecording && !voiceModeActive
                ? "bg-rose-600 text-white"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
            )}
          >
            {isRecording && !voiceModeActive ? (
              <Square className="h-3.5 w-3.5" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleVoiceConversation}
            aria-label={
              voiceModeActive
                ? "End voice conversation"
                : "Start live voice conversation"
            }
            title={
              voiceModeActive
                ? "End voice conversation"
                : "Hands-free voice conversation"
            }
            className={cn(
              "inline-flex h-11 md:h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
              voiceModeActive
                ? "bg-[#2836D8] text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6]"
                : "text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
            )}
          >
            <AudioLines className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {voiceModeActive ? "Live" : "Voice"}
            </span>
          </button>

          {isStreaming ? (
            <button
              type="button"
              onClick={handleStopStreaming}
              aria-label="Stop response"
              className="inline-flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full bg-[#0F1420] text-[#FFFFFF] dark:bg-[#F4F6FA] dark:text-[#0F1420] cursor-pointer"
            >
              <Square className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!inputPrompt.trim() && attachments.length === 0}
              aria-label="Send message"
              className={cn(
                "inline-flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full transition-all cursor-pointer",
                inputPrompt.trim() || attachments.length > 0
                  ? "bg-[#2836D8] text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6]"
                  : "bg-[#E3E6EE] text-[#7B8498] dark:bg-white/10 dark:text-[#6B7280] cursor-not-allowed"
              )}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {translitOpen && (
        <div className="mt-3 rounded-2xl border border-[#CDD3E0] dark:border-white/12 bg-white dark:bg-[#0D0F16] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-2.5">
            <div className="flex items-center gap-2 text-xs">
              <Languages className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
              <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Script Converter
              </span>
              <span className="text-[#6B7280] dark:text-[#7B8498]">
                · Latin ↔ Adlam (𞤀𞤣𞤤𞤢𞤥) ↔ N&apos;Ko (ߒߞߏ)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTranslitOpen(false)}
              aria-label="Close script converter"
              className="text-[#6B7280] hover:text-[#0F1420] dark:text-[#7B8498] dark:hover:text-[#F4F6FA] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={translitInput}
              onChange={(e) => setTranslitInput(e.target.value)}
              placeholder="Paste Latin, Adlam, or N'Ko text to convert..."
              className="flex-1 rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
              dir="auto"
            />
            <select
              value={translitTarget}
              onChange={(e) => setTranslitTarget(e.target.value as OutputScript)}
              aria-label="Target script"
              className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E] px-2.5 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:outline-none"
            >
              <option value="Adlam">To Adlam (𞤀𞤣𞤤𞤢𞤥)</option>
              <option value="N'Ko">To N&apos;Ko (ߒߞߏ)</option>
              <option value="Latin">To Latin Orthography</option>
            </select>
            <Button
              type="button"
              size="sm"
              disabled={translitLoading || !translitInput.trim()}
              onClick={handleRunTransliterate}
            >
              {translitLoading ? "Converting..." : "Convert"}
            </Button>
          </div>

          {translitOutput && (
            <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-3">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                <span>
                  {translitDetected} → {translitTarget}
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(translitOutput);
                      toast.success("Converted script copied");
                    }}
                    className="font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:underline cursor-pointer"
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInputPrompt(translitOutput);
                      textareaRef.current?.focus();
                    }}
                    className="font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline cursor-pointer"
                  >
                    Insert in prompt
                  </button>
                </div>
              </div>
              <p
                dir={translitTarget === "Latin" ? "ltr" : "rtl"}
                className={cn(
                  "mt-2 text-base font-medium leading-relaxed text-[#0F1420] dark:text-[#F4F6FA]",
                  translitTarget === "Adlam"
                    ? "font-adlam"
                    : translitTarget === "N'Ko"
                    ? "font-nko"
                    : ""
                )}
              >
                {translitOutput}
              </p>
            </div>
          )}
        </div>
      )}

      {voiceModeActive && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2836D8]/25 dark:border-[#5B76FF]/30 bg-[#2836D8]/[0.04] dark:bg-[#5B76FF]/[0.08] px-3.5 py-2.5">
          <div className="flex items-center gap-3">
            <SgiVoiceRing phase={voicePhase} level={audioLevel} size={42} />
            <div className="text-xs">
              <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                {voicePhase === "listening"
                  ? "Listening to you..."
                  : voicePhase === "thinking"
                  ? "Wuuri is thinking..."
                  : voicePhase === "speaking"
                  ? "Wuuri is speaking..."
                  : "Voice mode ready"}
              </p>
              <p className="text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                {voicePhase === "listening"
                  ? "Speak naturally, then tap Send turn when ready."
                  : voicePhase === "speaking"
                  ? "Tap Interrupt to speak next, or wait to auto-listen."
                  : "Auto-detecting your language"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(voicePhase === "listening" || voicePhase === "speaking") && (
              <button
                type="button"
                onClick={handleVoiceSubmitTurn}
                className="min-h-[36px] rounded-full bg-[#2836D8] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] transition-colors cursor-pointer"
              >
                {voicePhase === "listening" ? "Send turn" : "Interrupt"}
              </button>
            )}
            <button
              type="button"
              onClick={stopVoiceConversation}
              className="min-h-[36px] rounded-full border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3.5 py-1.5 text-[11px] font-medium text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              End voice
            </button>
          </div>
        </div>
      )}
    </motion.form>
  );

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col md:flex-row bg-[#FAFAFB] dark:bg-[#090A0E]">
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 top-16 z-30 bg-black/45 backdrop-blur-xs md:hidden"
        />
      )}

      {/* Editorial Collapsible Left Rail (Overlay on Mobile, Docked on Desktop) */}
      <aside
        className={cn(
          "border-r border-[#E3E6EE] dark:border-white/8 bg-[#FFFFFF] dark:bg-[#0D0F16] shrink-0 transition-all",
          sidebarOpen
            ? "fixed inset-y-0 top-16 left-0 z-40 w-72 shadow-2xl md:static md:inset-auto md:z-auto md:w-68 md:shadow-none"
            : "hidden"
        )}
      >
        <div className="flex h-full flex-col justify-between overflow-y-auto p-3.5">
          <div>
            <div className="flex items-center justify-between px-1.5 pb-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Collapse sidebar"
                className="inline-flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
              <span className="font-display text-sm font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                Wuuri
              </span>
            </div>

            <button
              type="button"
              onClick={handleNewChat}
              className="flex min-h-[44px] md:min-h-[40px] w-full items-center gap-2.5 rounded-full bg-white dark:bg-[#161923] border border-[#CDD3E0] dark:border-white/10 px-4 py-2.5 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
              <span>New chat</span>
            </button>

            <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-[#F3F4F8]/80 dark:bg-white/5 p-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("chat");
                  setSearchParams({ tab: "chat" });
                  if (typeof window !== "undefined" && window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                }}
                className={cn(
                  "min-h-[38px] md:min-h-0 rounded-full py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  activeTab === "chat"
                    ? "bg-white dark:bg-[#1A1E2B] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                    : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                )}
              >
                Chat
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("doc");
                  setSearchParams({ tab: "doc" });
                  if (typeof window !== "undefined" && window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                }}
                className={cn(
                  "min-h-[38px] md:min-h-0 rounded-full py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  activeTab === "doc"
                    ? "bg-white dark:bg-[#1A1E2B] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                    : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                )}
              >
                Docs
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("studio");
                  setSearchParams({ tab: "studio" });
                  if (typeof window !== "undefined" && window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                }}
                className={cn(
                  "min-h-[38px] md:min-h-0 rounded-full py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  activeTab === "studio"
                    ? "bg-white dark:bg-[#1A1E2B] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                    : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                )}
              >
                Studio
              </button>
            </div>

            <div className="mt-4 relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6B7280] dark:text-[#7B8498]" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search chats"
                aria-label="Search conversation history"
                className="w-full rounded-full border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] py-1.5 pl-8 pr-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
            </div>

            <div className="mt-5">
              <p className="px-2.5 text-[11px] font-medium text-[#6B7280] dark:text-[#7B8498]">
                Recent
              </p>
              <div className="mt-1.5 space-y-0.5 max-h-72 overflow-y-auto">
                {!user ? (
                  <div className="mt-2 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-3.5 text-xs">
                    <p className="text-[#4E5668] dark:text-[#9CA5B8] leading-relaxed">
                      Sign in to save your chats across sessions.
                    </p>
                    <button
                      type="button"
                      onClick={signInWithGoogle}
                      disabled={signingIn}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#2836D8] px-3 py-2 text-xs font-medium text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>
                        {signingIn ? "Signing in..." : "Sign in"}
                      </span>
                    </button>
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <p className="px-2.5 py-2 text-xs text-[#6B7280] dark:text-[#7B8498]">
                    No saved chats yet.
                  </p>
                ) : (
                  filteredSessions.map((sess) => {
                    const isSelected =
                      activeTab === "chat" && sess.id === activeSessionId;
                    return (
                      <div
                        key={sess.id}
                        onClick={() => handleLoadSession(sess)}
                        className={cn(
                          "group flex items-center justify-between gap-2 rounded-full px-3 py-2 text-xs cursor-pointer transition-colors",
                          isSelected
                            ? "bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 text-[#2836D8] dark:text-[#5B76FF] font-medium"
                            : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8]/70 dark:hover:bg-white/5"
                        )}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {sess.channel === "whatsapp" && (
                            <MessageCircle
                              aria-label="Synced from WhatsApp"
                              className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                            />
                          )}
                          <span className="truncate">{sess.title}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSession(e, sess.id)}
                          aria-label={`Delete ${sess.title}`}
                          className="opacity-0 group-hover:opacity-100 text-[#6B7280] hover:text-rose-600 transition-opacity cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/8 pt-3.5 px-1.5">
            <div className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Speak & Earn Credits
                </span>
                {communitySummary && (
                  <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                    +{communitySummary.bonusQuotaTokens.toLocaleString()}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] text-[#4E5668] dark:text-[#9CA5B8] leading-snug">
                Donate Pular, Susu, Maninka, or Krio phrasing for free tokens.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDialectSeed({
                    language: language === "Auto" ? "Pular" : language,
                    sourceText: "",
                    correctedText: "",
                  });
                  setDialectModalOpen(true);
                }}
                className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 px-3 py-1.5 text-xs font-medium text-[#2836D8] dark:text-[#5B76FF] hover:bg-[#2836D8]/15 transition-colors cursor-pointer"
              >
                Contribute Dialect
              </button>
            </div>

            {offlineQueueCount > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px]">
                <span className="font-medium text-amber-800 dark:text-amber-200">
                  {offlineQueueCount} queued offline
                </span>
                {isOnline && (
                  <button
                    type="button"
                    onClick={() => void syncOfflineQueue()}
                    disabled={syncingOffline}
                    className="inline-flex items-center gap-1 font-semibold text-[#2836D8] dark:text-[#5B76FF] cursor-pointer"
                  >
                    <RefreshCw
                      className={cn("h-3 w-3", syncingOffline && "animate-spin")}
                    />
                    <span>{syncingOffline ? "Syncing" : "Sync"}</span>
                  </button>
                )}
              </div>
            )}

            <PWAInstallButton variant="compact" className="w-full justify-center" />

            <div className="px-1">
              <p className="text-xs font-medium text-[#0F1420] dark:text-[#E5E7EB] truncate">
                {user ? user.email : "Guest Session"}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                {isPaidAdFree
                  ? `Private · Zero Retention (${resolvedPlan})`
                  : "Free Sponsored · Ad-free on Growth"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Workspace + Optional Split Canvas */}
      <div className="flex flex-1 min-w-0 flex-row">
        <div className="flex flex-1 min-w-0 flex-col">
        {/* Clean Minimal Top Bar */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="inline-flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            )}

            {activeTab === "chat" ? (
              <div className="relative" ref={modelMenuRef}>
                <button
                  type="button"
                  onClick={() => setModelMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8] dark:hover:bg-white/8 transition-colors cursor-pointer"
                >
                  <span>{currentModelObj.label}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                </button>

                {modelMenuOpen && (
                  <div className="absolute left-0 top-11 z-30 w-64 rounded-2xl border border-[#CDD3E0] dark:border-white/12 bg-white dark:bg-[#11131A] p-1.5 shadow-xl">
                    {MODEL_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedModel(m.id);
                          setModelMenuOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition-colors cursor-pointer",
                          selectedModel === m.id
                            ? "bg-[#2836D8]/10 dark:bg-[#5B76FF]/15"
                            : "hover:bg-[#F3F4F8] dark:hover:bg-white/5"
                        )}
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                            {m.label}
                          </p>
                          <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                            {m.detail}
                          </p>
                        </div>
                        {selectedModel === m.id && (
                          <Check className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : activeTab === "studio" ? (
              <span className="px-2 font-display text-base font-normal text-[#0F1420] dark:text-[#F4F6FA]">
                Audio &amp; Dubbing Studio
              </span>
            ) : (
              <span className="px-2 font-display text-base font-normal text-[#0F1420] dark:text-[#F4F6FA]">
                Document Vision
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {activeTab === "chat" && messages.length > 0 && (
              <>
                {lastLatencyMs !== null && (
                  <span className="hidden sm:inline font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                    {lastLatencyMs} ms
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  title="Export conversation"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#CDD3E0] dark:border-white/10 px-3 text-xs text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </>
            )}

            {activeTab === "doc" && (
              <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                {docLatencyMs} ms
              </span>
            )}
          </div>
        </div>

        {activeTab === "chat" ? (
          messages.length === 0 ? (
            /* Editorial Centered Greeting + Floating Composer */
            <div className="flex flex-1 flex-col items-center justify-center px-4 pb-14 pt-6 sm:px-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE_SNAPPY }}
                className="w-full max-w-2xl"
              >
                <div className="mb-7 text-center">
                  <div className="flex justify-center">
                    <WurieLogo showWordmark={false} size="lg" />
                  </div>
                  <h1 className="mt-5 font-display text-3xl font-normal tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-4xl">
                    {firstName ? (
                      <>
                        Hello,{" "}
                        <span className="text-[#2836D8] dark:text-[#5B76FF]">
                          {firstName}
                        </span>
                      </>
                    ) : (
                      "Speak, write in Adlam or N'Ko, or parse a record."
                    )}
                  </h1>
                  {firstName && (
                    <p className="mt-1.5 text-base text-[#4E5668] dark:text-[#9CA5B8]">
                      Ready in Pular, Susu, Maninka, Krio, French, or English.
                    </p>
                  )}
                </div>

                {renderComposer(true)}

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  {STARTER_SUGGESTIONS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        if (item.isDocTab) {
                          setActiveTab("doc");
                          setSearchParams({ tab: "doc" });
                          return;
                        }
                        setInputPrompt(item.prompt);
                        textareaRef.current?.focus();
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-4 py-2 text-xs font-medium text-[#0F1420] dark:text-[#E5E7EB] hover:border-[#2836D8]/45 dark:hover:border-[#5B76FF]/45 hover:bg-white dark:hover:bg-[#161923] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span className="font-mono text-[10px] text-[#2836D8] dark:text-[#5B76FF]">
                        {item.num}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>

                <WuuriSponsorBar
                  category={
                    selectedModel === "wurie-llm-70b" ? "developer" : "general"
                  }
                  language={language === "Auto" ? "all" : language}
                  hidden={voiceModeActive}
                  onPlanResolved={handlePlanResolved}
                  className="mt-6"
                />
              </motion.div>
            </div>
          ) : (
            /* Active Conversation Thread */
            <div className="flex flex-1 flex-col justify-between">
              <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
                <div className="mx-auto max-w-3xl space-y-7">
                  <AnimatePresence initial={false}>
                    {messages.map((msg, idx) => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, ease: EASE_SNAPPY }}
                        className={cn(
                          "flex gap-3.5",
                          msg.role === "user" ? "justify-end" : "justify-start"
                        )}
                      >
                        {msg.role === "assistant" && (
                          <div className="mt-1 shrink-0">
                            <WurieLogo showWordmark={false} size="sm" />
                          </div>
                        )}

                        <div
                          className={cn(
                            msg.role === "user"
                              ? "max-w-[82%] rounded-3xl bg-[#F3F4F8] dark:bg-[#161923] px-5 py-3 text-[15px] text-[#0F1420] dark:text-[#F4F6FA]"
                              : "w-full py-0.5"
                          )}
                        >
                          {msg.role === "user" ? (
                            <div>
                              {msg.attachments && msg.attachments.length > 0 && (
                                <div className="mb-2 flex flex-wrap gap-2">
                                  {msg.attachments.map((att, attIdx) =>
                                    att.previewUrl ? (
                                      <img
                                        key={attIdx}
                                        src={att.previewUrl}
                                        alt={att.name}
                                        className="max-h-36 rounded-xl border border-[#CDD3E0] dark:border-white/10 object-cover"
                                      />
                                    ) : (
                                      <span
                                        key={attIdx}
                                        className="rounded-lg bg-black/5 dark:bg-white/10 px-2.5 py-1 font-mono text-[11px]"
                                      >
                                        {att.name}
                                      </span>
                                    )
                                  )}
                                </div>
                              )}
                              <p className="whitespace-pre-wrap leading-relaxed">
                                {msg.content}
                              </p>
                              {msg.queuedOffline && (
                                <p className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] text-amber-700 dark:text-amber-400">
                                  <CloudOff className="h-3 w-3" />
                                  <span>Queued offline · auto-syncs on signal</span>
                                </p>
                              )}
                            </div>
                          ) : (
                            <>
                              {msg.agentSteps && msg.agentSteps.length > 0 && (
                                <div className="mb-3 rounded-xl border border-[#2836D8]/20 dark:border-[#5B76FF]/25 bg-[#FFFFFF] dark:bg-[#11131A] p-3">
                                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E3E6EE] dark:border-white/8">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                                      <Workflow className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
                                      Wuuri Multi-Agent Trace
                                    </span>
                                    {msg.webhookStatus === "delivered" && (
                                      <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                                        Webhook delivered
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-2 space-y-1.5">
                                    {msg.agentSteps.map((step) => (
                                      <div
                                        key={step.agent}
                                        className="flex items-start justify-between gap-2 text-xs"
                                      >
                                        <div className="min-w-0">
                                          <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                                            {step.agent}
                                          </span>
                                          <span className="ml-1.5 text-[#4E5668] dark:text-[#9CA5B8]">
                                            · {step.summary}
                                          </span>
                                        </div>
                                        <span className="shrink-0 font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                                          {step.status === "completed"
                                            ? `${step.latencyMs}ms`
                                            : step.status}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                  {msg.agentReportHtml && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setCanvasArtifact({
                                          lang: "html",
                                          code: msg.agentReportHtml!,
                                        });
                                        setCanvasMode("preview");
                                      }}
                                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#2836D8] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] cursor-pointer"
                                    >
                                      <span>Open Report in Canvas</span>
                                    </button>
                                  )}
                                </div>
                              )}

                              {msg.content ? (
                                <MarkdownText
                                  content={msg.content}
                                  onOpenCanvas={(artifact) => {
                                    setCanvasArtifact(artifact);
                                    setCanvasMode(
                                      isCanvasPreviewable(artifact.lang)
                                        ? "preview"
                                        : "code"
                                    );
                                  }}
                                />
                              ) : (
                                <WuuriThinkingRing />
                              )}
                            </>
                          )}

                          {msg.role === "assistant" &&
                            msg.sources &&
                            msg.sources.length > 0 && (
                              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                <span className="mr-1 text-[11px] font-semibold text-[#6B7280] dark:text-[#7B8498]">
                                  Sources
                                </span>
                                {msg.sources
                                  .filter((s) => /^https?:\/\//i.test(s.url))
                                  .map((src, sIdx) => (
                                    <a
                                      key={`${src.url}-${sIdx}`}
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex max-w-[220px] items-center gap-1.5 rounded-full border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-2.5 py-1 text-[11px] text-[#0F1420] dark:text-[#E5E7EB] hover:border-[#2836D8]/45 dark:hover:border-[#5B76FF]/45 transition-colors"
                                    >
                                      <Globe className="h-3 w-3 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                                      <span className="truncate">{src.title}</span>
                                    </a>
                                  ))}
                              </div>
                            )}

                          {msg.role === "assistant" &&
                            msg.dialectGrounding &&
                            msg.dialectGrounding.count > 0 && (
                              <p className="mt-2 font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">
                                Grounded with {msg.dialectGrounding.count} verified community{" "}
                                {msg.dialectGrounding.count === 1 ? "phrasing" : "phrasings"}
                                {msg.dialectGrounding.languages.length > 0
                                  ? ` · ${msg.dialectGrounding.languages.join(", ")}`
                                  : ""}
                              </p>
                            )}

                          {msg.role === "assistant" && msg.content && (
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(msg.content);
                                  toast.success("Copied");
                                }}
                                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
                              >
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleListenSpeech(msg.id, msg.content)
                                }
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] cursor-pointer hover:bg-[#F3F4F8] dark:hover:bg-white/8",
                                  speakingMessageId === msg.id
                                    ? "text-[#2836D8] dark:text-[#5B76FF] font-semibold"
                                    : "text-[#6B7280] dark:text-[#7B8498] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                                )}
                              >
                                {speakingMessageId === msg.id ? (
                                  <>
                                    <Square className="h-3 w-3" />
                                    <span>Stop</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="h-3 w-3" />
                                    <span>Listen</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleRegenerate(idx)}
                                disabled={isStreaming}
                                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] disabled:opacity-40 cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Retry</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const prevUser = [...messages.slice(0, idx)]
                                    .reverse()
                                    .find((m) => m.role === "user");
                                  setDialectSeed({
                                    language:
                                      msg.language && msg.language !== "Auto"
                                        ? msg.language
                                        : language === "Auto"
                                        ? "Pular"
                                        : language,
                                    sourceText: prevUser?.content || "",
                                    correctedText: msg.content.slice(0, 900),
                                  });
                                  setDialectModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#2836D8] dark:hover:text-[#5B76FF] cursor-pointer"
                              >
                                <span>Improve dialect</span>
                              </button>

                              {msg.latencyMs && (
                                <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                                  {msg.latencyMs} ms
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {chatError && (
                    <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-semibold">Unable to respond</p>
                        <p className="mt-1">{chatError}</p>
                      </div>
                    </div>
                  )}

                  <div ref={threadEndRef} />
                </div>
              </div>

              {/* Bottom Floating Composer */}
              <div className="bg-[#FAFAFB] dark:bg-[#090A0E] px-4 pb-5 pt-2 sm:px-6">
                <div className="mx-auto max-w-3xl">
                  {renderComposer(false)}
                  <WuuriSponsorBar
                    category={
                      selectedModel === "wurie-llm-70b" ? "developer" : "general"
                    }
                    language={language === "Auto" ? "all" : language}
                    hidden={voiceModeActive}
                    onPlanResolved={handlePlanResolved}
                    className="mt-3"
                  />
                  <p className="mt-2 text-center text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    Wuuri can make mistakes—double-check critical code and facts.
                  </p>
                </div>
              </div>
            </div>
          )
        ) : activeTab === "studio" ? (
          <AudioDubbingStudio />
        ) : (
          /* Tab B: Live Document Vision Workspace */
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-6xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {PLAYGROUND_DOC_SAMPLES.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        setSelectedDocId(doc.id);
                        setDocFile(null);
                        setDocTitle(doc.title);
                        setDocRawText(doc.rawText);
                        setExtractedJson(doc.extractedJson);
                        setDocLatencyMs(doc.latencyMs);
                        setDocError(null);
                      }}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selectedDocId === doc.id
                          ? "border-[#2836D8] bg-[#2836D8] text-white dark:border-[#4F68F6] dark:bg-[#4F68F6]"
                          : "border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] text-[#0F1420] dark:text-[#E5E7EB] hover:border-[#8F98AD] dark:hover:border-white/20"
                      )}
                    >
                      {doc.title}
                    </button>
                  ))}
                </div>

                <Button
                  variant="accent"
                  className="rounded-full"
                  onClick={handleExtractDoc}
                  disabled={isExtracting || (!docRawText.trim() && !docFile)}
                >
                  {isExtracting ? "Extracting..." : "Extract JSON"}
                </Button>
              </div>

              {docError && (
                <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{docError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5">
                  <div className="flex items-center justify-between border-b border-[#E3E6EE] dark:border-white/10 pb-3">
                    <div>
                      <h2 className="font-display text-base font-normal text-[#0F1420] dark:text-[#F4F6FA]">
                        Source File or Text
                      </h2>
                      <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#7B8498]">
                        Upload a PNG, JPG, PDF, or paste raw text below
                      </p>
                    </div>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDocDragOver(true);
                    }}
                    onDragLeave={() => setDocDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDocDragOver(false);
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) handleDocFileSelect(dropped);
                    }}
                    className={cn(
                      "mt-4 rounded-xl border border-dashed p-4 transition-colors",
                      docDragOver
                        ? "border-[#2836D8] bg-[#2836D8]/5 dark:border-[#5B76FF]"
                        : "border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E]"
                    )}
                  >
                    <input
                      ref={docFileInputRef}
                      type="file"
                      accept="image/*,.pdf,.txt,.csv,.md"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleDocFileSelect(file);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />

                    {docFile ? (
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {docFile.previewUrl ? (
                            <img
                              src={docFile.previewUrl}
                              alt={docFile.name}
                              className="h-14 w-14 rounded-lg border border-[#CDD3E0] dark:border-white/10 object-cover shrink-0"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#2836D8]/30 bg-[#2836D8]/10 shrink-0">
                              <FileText className="h-5 w-5 text-[#2836D8] dark:text-[#5B76FF]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                              {docFile.name}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {Math.max(1, Math.round(docFile.sizeBytes / 1024))}{" "}
                              KB
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setDocFile(null)}
                          aria-label="Remove uploaded file"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#F3F4F8] dark:hover:bg-white/10 hover:text-rose-600 cursor-pointer shrink-0"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-3 text-center">
                        <p className="text-[11px] font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                          Document Dropzone
                        </p>
                        <p className="mt-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                          Drop a scan or document here, or{" "}
                          <button
                            type="button"
                            onClick={() => docFileInputRef.current?.click()}
                            className="font-semibold text-[#2836D8] dark:text-[#5B76FF] underline underline-offset-2 cursor-pointer"
                          >
                            browse files
                          </button>
                        </p>
                      </div>
                    )}
                  </div>

                  <textarea
                    rows={10}
                    value={docRawText}
                    onChange={(e) => setDocRawText(e.target.value)}
                    placeholder="Paste text or add extraction notes..."
                    className="mt-3 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4 font-mono text-xs leading-relaxed text-[#0F1420] dark:text-[#E5E7EB] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                  />
                </div>

                <div className="rounded-2xl border border-[#2C2D33] bg-[#0F1420] p-5 text-[#E5E7EB]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <h2 className="font-display text-base font-normal text-[#F4F6FA]">
                        Structured JSON
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] text-emerald-400 tabular-nums">
                        {docLatencyMs} ms
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadJson}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-[#E5E7EB] hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Save
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyJson}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-[#E5E7EB] hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {copiedJson ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 max-h-[380px] overflow-auto rounded-xl border border-white/10 bg-[#090A0E] p-4 font-mono text-xs">
                    {isExtracting ? (
                      <div className="py-20 text-center text-[#7B8498]">
                        Extracting structured fields...
                      </div>
                    ) : extractedJson ? (
                      renderJsonWithHighlight(extractedJson)
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        </div>

        {/* Sandboxed Wuuri Canvas Split-Pane Drawer */}
        <AnimatePresence>
          {canvasArtifact && (
            <motion.section
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: EASE_SNAPPY }}
              aria-label="Wuuri Canvas"
              className="fixed inset-0 top-16 z-40 flex flex-col border-l border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#0D0F16] lg:static lg:inset-auto lg:z-auto lg:w-[46%] lg:max-w-[640px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 px-4 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-normal text-[#0F1420] dark:text-[#F4F6FA] truncate">
                      Wuuri Canvas
                    </p>
                    <p className="text-[11px] font-semibold text-[#6B7280] dark:text-[#7B8498]">
                      {canvasArtifact.lang || "code"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {isCanvasPreviewable(canvasArtifact.lang) && (
                    <div className="flex items-center rounded-full border border-[#CDD3E0] dark:border-white/10 bg-[#F3F4F8] dark:bg-[#161923] p-0.5">
                      <button
                        type="button"
                        onClick={() => setCanvasMode("preview")}
                        className={cn(
                          "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                          canvasMode === "preview"
                            ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                            : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                        )}
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setCanvasMode("code")}
                        className={cn(
                          "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                          canvasMode === "code"
                            ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                            : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                        )}
                      >
                        Code
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(canvasArtifact.code);
                      setCopiedCanvas(true);
                      toast.success("Copied Canvas code");
                      setTimeout(() => setCopiedCanvas(false), 1800);
                    }}
                    aria-label="Copy Canvas code"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[#CDD3E0] dark:border-white/10 px-2.5 text-[11px] text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
                  >
                    {copiedCanvas ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {copiedCanvas ? "Copied" : "Copy"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const ext =
                        canvasArtifact.lang.toLowerCase().replace(/[^a-z0-9]/g, "") ||
                        "txt";
                      const blob = new Blob([canvasArtifact.code], {
                        type: "text/plain;charset=utf-8",
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `wuuri-canvas.${ext}`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    aria-label="Download Canvas code"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#CDD3E0] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setCanvasArtifact(null)}
                    aria-label="Close Canvas"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-1 min-h-0 flex-col">
                {canvasMode === "preview" &&
                isCanvasPreviewable(canvasArtifact.lang) ? (
                  <iframe
                    title="Wuuri Canvas Preview"
                    sandbox="allow-scripts"
                    srcDoc={buildCanvasSrcDoc(
                      canvasArtifact.lang,
                      canvasArtifact.code
                    )}
                    className="h-full w-full flex-1 border-0 bg-white"
                  />
                ) : (
                  <pre className="h-full flex-1 overflow-auto bg-[#0F1420] p-4 font-mono text-xs leading-relaxed text-[#E5E7EB]">
                    <code>{canvasArtifact.code}</code>
                  </pre>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      <DialectContributeModal
        open={dialectModalOpen}
        onClose={() => setDialectModalOpen(false)}
        initialLanguage={dialectSeed.language}
        initialSourceText={dialectSeed.sourceText}
        initialCorrectedText={dialectSeed.correctedText}
        onSuccess={() => {
          void fetchCommunitySummary();
        }}
      />
    </div>
  );
}
