import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  PLAYGROUND_CHAT_SAMPLES,
  PLAYGROUND_DOC_SAMPLES,
} from "@/src/data/wurieData";
import { useAuth } from "@/src/contexts/AuthContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { useOnlineStatus } from "@/src/hooks/usePWA";
import {
  enqueueOfflineTurn,
  listOfflineTurns,
  OFFLINE_QUEUE_EVENT,
  removeOfflineTurn,
} from "@/src/lib/offlineQueue";
import type { VettedProfessionalItem } from "./WuuriTruthProsPanels";
import {
  type AgentStepTrace,
  type AttachmentItem,
  type ChatLanguage,
  type ChatMessage,
  type ChatSession,
  type DocFilePayload,
  type GroundingSource,
  type LocalTruthCitation,
  MODEL_OPTIONS,
  normalizeChatLanguage,
  type OutputScript,
  type RightDrawerTab,
  type WorkspaceFileItem,
  type WorkspaceMode,
} from "./wuuriTypes";

export function useWuuriWorkspace() {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const { defaultCountry, defaultChatLanguage, defaultScript } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const initialDrawerParam = searchParams.get("drawer");
  const initialModeParam = searchParams.get("mode");
  const initialWorkspaceMode: WorkspaceMode =
    initialModeParam === "agent" || initialModeParam === "work"
      ? "work"
      : "chat";

  const [workspaceMode, setWorkspaceMode] =
    React.useState<WorkspaceMode>(initialWorkspaceMode);
  const [sidebarOpen, setSidebarOpen] = React.useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [rightDrawerOpen, setRightDrawerOpen] = React.useState(
    () =>
      initialTabParam === "doc" ||
      initialDrawerParam === "truth" ||
      initialDrawerParam === "pros" ||
      initialDrawerParam === "files" ||
      initialDrawerParam === "canvas" ||
      initialDrawerParam === "context"
  );
  const [rightDrawerTab, setRightDrawerTab] = React.useState<RightDrawerTab>(
    () => {
      if (
        initialDrawerParam === "truth" ||
        initialDrawerParam === "pros" ||
        initialDrawerParam === "files" ||
        initialDrawerParam === "canvas" ||
        initialDrawerParam === "context"
      ) {
        return initialDrawerParam;
      }
      return "files";
    }
  );
  const [historySearch, setHistorySearch] = React.useState("");
  const [modelMenuOpen, setModelMenuOpen] = React.useState(false);
  const [langMenuOpen, setLangMenuOpen] = React.useState(false);

  const [sessions, setSessions] = React.useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = React.useState<string>(
    () => `sess-${Date.now()}`
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [compactedSummary, setCompactedSummary] = React.useState<
    string | undefined
  >(undefined);
  const [compactedTurnCount, setCompactedTurnCount] = React.useState<number>(0);
  const [sessionFiles, setSessionFiles] = React.useState<WorkspaceFileItem[]>(
    []
  );
  const [replyTarget, setReplyTarget] = React.useState<{
    messageId: string;
    role: "user" | "assistant";
    preview: string;
  } | null>(null);
  const [editingMessageId, setEditingMessageId] = React.useState<string | null>(
    null
  );
  const [editingContent, setEditingContent] = React.useState("");
  const [selectedModel, setSelectedModel] = React.useState("wurie-llm-70b");
  const [countryScope, setCountryScopeState] = React.useState<string>(
    () => searchParams.get("country") || defaultCountry || "All"
  );
  const countryManuallySetRef = React.useRef(
    Boolean(searchParams.get("country"))
  );
  const setCountryScope = React.useCallback((next: string) => {
    countryManuallySetRef.current = true;
    setCountryScopeState(next);
  }, []);

  const [language, setLanguage] = React.useState<ChatLanguage>(() =>
    normalizeChatLanguage(searchParams.get("lang") || defaultChatLanguage)
  );

  const [inputPrompt, setInputPrompt] = React.useState(
    () => searchParams.get("q") || ""
  );
  const [attachments, setAttachments] = React.useState<AttachmentItem[]>([]);
  const [isRecording, setIsRecording] = React.useState(false);
  const [isTranscribing, setIsTranscribing] = React.useState(false);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [useWebSearch, setUseWebSearch] = React.useState(false);
  const agentMode = workspaceMode === "work";
  const setAgentMode = React.useCallback(
    (updater: boolean | ((prev: boolean) => boolean)) => {
      setWorkspaceMode((prev) => {
        const nextBool =
          typeof updater === "function" ? updater(prev === "work") : updater;
        return nextBool ? "work" : "chat";
      });
    },
    []
  );
  const [outputScript, setOutputScript] = React.useState<OutputScript>(
    () => defaultScript || "Latin"
  );
  const [translitOpen, setTranslitOpen] = React.useState(false);
  const [translitInput, setTranslitInput] = React.useState("");
  const [translitTarget, setTranslitTarget] =
    React.useState<OutputScript>("Adlam");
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
  const [dialectModalOpen, setDialectModalOpen] = React.useState(
    () => searchParams.get("studio") === "1"
  );
  const [dialectSeed, setDialectSeed] = React.useState<{
    language: string;
    sourceText: string;
    correctedText: string;
  }>({ language: "Standard Fula", sourceText: "", correctedText: "" });

  const [escalateModalOpen, setEscalateModalOpen] = React.useState(false);
  const [escalateState, setEscalateState] = React.useState<{
    threadText: string;
    extractedContextJson?: Record<string, unknown> | null;
    preselectedPro?: VettedProfessionalItem | null;
  }>({ threadText: "", extractedContextJson: null, preselectedPro: null });
  const openEscalateModal = React.useCallback(
    (payload: {
      threadText: string;
      extractedContextJson?: Record<string, unknown> | null;
      preselectedPro?: VettedProfessionalItem | null;
    }) => {
      setEscalateState(payload);
      setEscalateModalOpen(true);
    },
    []
  );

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
  const [isPaidAdFree, setIsPaidAdFree] = React.useState<boolean>(false);

  // Document Vision State
  const [selectedDocId, setSelectedDocId] = React.useState(
    PLAYGROUND_DOC_SAMPLES[0].id
  );
  const [docTitle, setDocTitle] = React.useState(
    PLAYGROUND_DOC_SAMPLES[0].title
  );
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
  const [docFile, setDocFile] = React.useState<DocFilePayload | null>(null);

  const threadEndRef = React.useRef<HTMLDivElement | null>(null);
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
  const autoLaunchedRef = React.useRef<string | null>(null);
  const voiceModeActiveRef = React.useRef(false);
  const voiceSendPendingRef = React.useRef(false);

  const handlePlanResolved = React.useCallback((adFree: boolean) => {
    setIsPaidAdFree(adFree);
  }, []);

  const selectMode = React.useCallback(
    (mode: WorkspaceMode) => {
      setWorkspaceMode(mode);
      const next = new URLSearchParams(searchParams);
      if (mode === "work") {
        next.set("mode", "work");
      } else {
        next.delete("mode");
      }
      next.delete("tab");
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const openRightDrawer = React.useCallback((tab: RightDrawerTab) => {
    setRightDrawerTab(tab);
    setRightDrawerOpen(true);
  }, []);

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
    if (!countryManuallySetRef.current && defaultCountry) {
      setCountryScopeState(defaultCountry);
    }
  }, [defaultCountry]);

  React.useEffect(() => {
    if (!searchParams.get("lang") && defaultChatLanguage) {
      setLanguage(normalizeChatLanguage(defaultChatLanguage));
    }
  }, [defaultChatLanguage, searchParams]);

  React.useEffect(() => {
    if (defaultScript) {
      setOutputScript(defaultScript);
    }
  }, [defaultScript]);

  React.useEffect(() => {
    const paramTab = searchParams.get("tab");
    const paramDrawer = searchParams.get("drawer");
    if (
      paramDrawer === "truth" ||
      paramDrawer === "pros" ||
      paramDrawer === "files" ||
      paramDrawer === "canvas" ||
      paramDrawer === "context"
    ) {
      setRightDrawerTab(paramDrawer);
      setRightDrawerOpen(true);
    } else if (paramTab === "doc") {
      setRightDrawerTab("files");
      setRightDrawerOpen(true);
    }
    if (searchParams.get("studio") === "1") {
      setDialectModalOpen(true);
    }
    const paramMode = searchParams.get("mode");
    if (paramMode === "agent" || paramMode === "work") {
      setWorkspaceMode("work");
    }
    const paramQuery = searchParams.get("q");
    if (paramQuery && paramQuery.trim()) {
      setInputPrompt(paramQuery);
      window.setTimeout(() => textareaRef.current?.focus(), 60);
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
      overrideFlags?: {
        agentMode?: boolean;
        useWebSearch?: boolean;
        modelId?: string;
        extractDocument?: boolean;
      }
    ): Promise<{ assistantId: string; text: string } | null> => {
      const trimmed = promptToSend.trim();
      const currentAttachments = explicitAttachments ?? attachments;
      if (!trimmed && currentAttachments.length === 0) return null;
      if (isStreaming) return null;

      const finalPrompt =
        trimmed ||
        `Analyze and summarize the attached file(s): ${currentAttachments
          .map((a) => a.name)
          .join(", ")}`;

      const effectiveAgentMode = overrideFlags?.agentMode ?? agentMode;
      const effectiveSearch = overrideFlags?.useWebSearch ?? useWebSearch;
      const effectiveModel = overrideFlags?.modelId ?? selectedModel;
      const activeReplyTarget = replyTarget;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        language: targetLang,
        content: finalPrompt,
        quotedMessageId: activeReplyTarget?.messageId,
        quotedPreview: activeReplyTarget?.preview,
        attachments: currentAttachments.map((a) => ({
          name: a.name,
          mimeType: a.mimeType,
          previewUrl: a.previewUrl,
        })),
      };

      if (currentAttachments.length > 0) {
        const addedAt = new Date().toISOString();
        setSessionFiles((prev) => {
          const map = new Map(prev.map((f) => [f.name, f]));
          for (const att of currentAttachments) {
            map.set(att.name, {
              name: att.name,
              mimeType: att.mimeType,
              extractedJson: map.get(att.name)?.extractedJson ?? null,
              addedAt,
            });
          }
          return Array.from(map.values()).slice(-20);
        });
      }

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
        setReplyTarget(null);
        toast.info("Offline: prompt queued and will send when signal returns.");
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
          agentSteps: [],
        },
      ]);
      setInputPrompt("");
      setAttachments([]);
      setReplyTarget(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const token = await getFreshToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch("/api/v1/chat/completions", {
          method: "POST",
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            sessionId: activeSessionId,
            prompt: finalPrompt,
            language: targetLang,
            countryScope,
            outputScript,
            modelId: effectiveModel,
            useWebSearch: effectiveSearch,
            agentMode: effectiveAgentMode,
            extractDocument: overrideFlags?.extractDocument,
            compactedSummary,
            quotedMessageId: activeReplyTarget?.messageId,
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
                | "context_compacted"
                | "local_truth"
                | "dialect_grounding"
                | "delta"
                | "sources"
                | "agent_step"
                | "extracted_json"
                | "agent_artifact"
                | "follow_ups"
                | "done"
                | "error";
              summary?: string;
              compactedTurnCount?: number;
              citations?: LocalTruthCitation[];
              count?: number;
              languages?: string[];
              fulaVariant?: string;
              content?: string;
              sources?: GroundingSource[];
              step?: AgentStepTrace;
              extractedJson?: Record<string, unknown>;
              followUps?: string[];
              html?: string;
              title?: string;
              webhookStatus?: string;
              latencyMs?: number;
              model?: string;
              outputScript?: OutputScript;
              error?: string;
              session?: ChatSession;
            };

            if (payload.type === "context_compacted" && payload.summary) {
              const summaryText = payload.summary;
              const turnCount = payload.compactedTurnCount ?? 0;
              setCompactedSummary(summaryText);
              setCompactedTurnCount(turnCount);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? {
                        ...m,
                        compactedInfo: {
                          summary: summaryText,
                          turnCount,
                        },
                      }
                    : m
                )
              );
            } else if (
              payload.type === "local_truth" &&
              Array.isArray(payload.citations) &&
              payload.citations.length > 0
            ) {
              const citations = payload.citations;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? { ...m, localCitations: citations }
                    : m
                )
              );
            } else if (
              payload.type === "dialect_grounding" &&
              ((typeof payload.count === "number" && payload.count > 0) ||
                Boolean(payload.fulaVariant))
            ) {
              const groundingCount =
                typeof payload.count === "number" ? payload.count : 0;
              const groundingLangs = Array.isArray(payload.languages)
                ? payload.languages
                : [];
              const fulaVariant =
                typeof payload.fulaVariant === "string"
                  ? payload.fulaVariant
                  : undefined;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? {
                        ...m,
                        dialectGrounding: {
                          count: groundingCount,
                          languages: groundingLangs,
                          ...(fulaVariant ? { fulaVariant } : {}),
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
                  const filtered = existing.filter(
                    (s) => s.agent !== step.agent
                  );
                  return { ...m, agentSteps: [...filtered, step] };
                })
              );
            } else if (
              payload.type === "extracted_json" &&
              payload.extractedJson
            ) {
              const extracted = payload.extractedJson;
              const docLabel = payload.title || currentAttachments[0]?.name || "Extracted Document";
              setExtractedJson(extracted);
              setDocTitle(docLabel);
              if (payload.latencyMs) setDocLatencyMs(payload.latencyMs);
              setSessionFiles((prev) => {
                const map = new Map(prev.map((f) => [f.name, f]));
                const existing = map.get(docLabel);
                map.set(docLabel, {
                  name: docLabel,
                  mimeType: existing?.mimeType || "application/json",
                  extractedJson: extracted,
                  addedAt: existing?.addedAt || new Date().toISOString(),
                });
                return Array.from(map.values()).slice(-20);
              });
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? { ...m, extractedJson: extracted }
                    : m
                )
              );
              setRightDrawerTab("files");
              setRightDrawerOpen(true);
            } else if (payload.type === "agent_artifact" && payload.html) {
              const reportHtml = payload.html;
              const reportTitle =
                payload.title || "Multi-Agent Operational Report";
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
              setRightDrawerTab("canvas");
              setRightDrawerOpen(true);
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
            } else if (
              payload.type === "follow_ups" &&
              Array.isArray(payload.followUps)
            ) {
              const chips = payload.followUps;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantPlaceholderId
                    ? { ...m, followUps: chips }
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
                if (payload.session.compactedSummary) {
                  setCompactedSummary(payload.session.compactedSummary);
                }
                if (typeof payload.session.compactedTurnCount === "number") {
                  setCompactedTurnCount(payload.session.compactedTurnCount);
                }
                if (Array.isArray(payload.session.workspaceFiles)) {
                  setSessionFiles(payload.session.workspaceFiles);
                }
                setSessions((prev) => {
                  const filtered = prev.filter(
                    (s) => s.id !== payload.session!.id
                  );
                  return [payload.session!, ...filtered];
                });
                // Sync persisted DB message IDs so feedback & branching target exact IDs
                const serverMsgs = payload.session.messages || [];
                if (serverMsgs.length >= 2) {
                  setMessages((prev) => {
                    const lastTwo = serverMsgs.slice(-2);
                    return prev.map((m, i) => {
                      if (i === prev.length - 2 && lastTwo[0]) {
                        return { ...m, id: lastTwo[0].id };
                      }
                      if (i === prev.length - 1 && lastTwo[1]) {
                        return { ...m, id: lastTwo[1].id };
                      }
                      return m;
                    });
                  });
                }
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
          toast.info("Network dropped. Saved to offline queue.");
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
      compactedSummary,
      countryScope,
      getFreshToken,
      isStreaming,
      messages,
      outputScript,
      replyTarget,
      selectedKbId,
      selectedModel,
      useWebSearch,
    ]
  );

  React.useEffect(() => {
    const paramRun = searchParams.get("run");
    const paramQuery = searchParams.get("q");
    if (paramRun !== "1" || !paramQuery || !paramQuery.trim()) return;
    if (autoLaunchedRef.current === paramQuery) return;
    autoLaunchedRef.current = paramQuery;
    autoQueryFiredRef.current = true;

    const paramAgent = searchParams.get("mode") === "agent";
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("run");
    nextParams.delete("q");
    setSearchParams(nextParams, { replace: true });

    void sendPrompt(paramQuery.trim(), language, [], [], {
      agentMode: paramAgent,
    });
  }, [searchParams, setSearchParams, sendPrompt, language]);

  React.useEffect(() => {
    const paramRun = searchParams.get("run");
    const queryPrompt = searchParams.get("q");
    if (paramRun === "1") return;
    if (queryPrompt && !autoQueryFiredRef.current) {
      autoQueryFiredRef.current = true;
      const targetLang = normalizeChatLanguage(searchParams.get("lang"));
      setLanguage(targetLang);
      void sendPrompt(queryPrompt, targetLang, [], []);
    }
  }, [searchParams, sendPrompt]);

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
  }, [
    getFreshToken,
    language,
    translitInput,
    translitLoading,
    translitTarget,
  ]);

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
            const langChoice = normalizeChatLanguage(item.language);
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
  }, [
    isOnline,
    offlineQueueCount,
    syncingOffline,
    isStreaming,
    syncOfflineQueue,
  ]);

  const handleStopStreaming = React.useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const handleRegenerate = React.useCallback(
    (assistantIdx: number) => {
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
      void sendPrompt(lastUserMsg.content, language, [], baseWithoutPair);
    },
    [isStreaming, language, messages, sendPrompt]
  );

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
        const speechText = text
          .replace(/```[\s\S]*?```/g, " Code block omitted. ")
          .slice(0, 580);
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

  const attachFileList = React.useCallback((rawFiles: File[]) => {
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
    for (const file of rawFiles.slice(0, 3)) {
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
  }, []);

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    attachFileList(Array.from(e.target.files || []));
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
            void beginVoiceListening();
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
                void beginVoiceListening();
              }
              return;
            }
            const reply = await sendPrompt(transcript, language);
            if (!reply?.text || !voiceModeActiveRef.current) {
              if (voiceModeActiveRef.current) {
                setVoicePhase("listening");
                void beginVoiceListening();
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
      toast.error(
        "Please allow microphone access to start Voice Conversation."
      );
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
    if (
      voicePhase === "listening" &&
      mediaRecorderRef.current?.state !== "inactive"
    ) {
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
      toast.info("Browser microphone unavailable; loaded a sample voice note");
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
                content: "[Voice note recorded offline, queued for transcription]",
                queuedOffline: true,
              },
            ]);
            setIsTranscribing(false);
            toast.info("Voice note saved offline. It will sync when online.");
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
              err instanceof Error
                ? err.message
                : "Audio transcription failed."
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
      toast.info("Microphone permission not granted; loaded a sample note");
    }
  };

  const handleNewChat = () => {
    stopVoiceConversation();
    setActiveSessionId(`sess-${Date.now()}`);
    setMessages([]);
    setCompactedSummary(undefined);
    setCompactedTurnCount(0);
    setSessionFiles([]);
    setReplyTarget(null);
    setEditingMessageId(null);
    setChatError(null);
    setLastLatencyMs(null);
    setAttachments([]);
    setCanvasArtifact(null);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const handleLoadSession = (session: ChatSession) => {
    stopVoiceConversation();
    setWorkspaceMode(session.mode === "work" ? "work" : "chat");
    setActiveSessionId(session.id);
    setMessages(session.messages);
    setCompactedSummary(session.compactedSummary);
    setCompactedTurnCount(session.compactedTurnCount ?? 0);
    setSessionFiles(session.workspaceFiles ?? []);
    setReplyTarget(null);
    setEditingMessageId(null);
    setLanguage(normalizeChatLanguage(session.language));
    setChatError(null);
    setCanvasArtifact(null);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  };

  const handleRenameSession = async (newTitle: string) => {
    const clean = newTitle.trim().slice(0, 80);
    if (!clean) return;
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? { ...s, title: clean } : s))
    );
    if (!user) {
      toast.success("Thread renamed");
      return;
    }
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/playground/sessions/${activeSessionId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: clean }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.session) {
          setSessions((prev) =>
            prev.map((s) => (s.id === activeSessionId ? data.session : s))
          );
        }
        toast.success("Thread renamed");
      }
    } catch {
      toast.error("Unable to rename thread");
    }
  };

  const handleForkSession = async (upToMessageId?: string) => {
    if (messages.length === 0) return;
    let sliceEnd = messages.length;
    if (upToMessageId) {
      const idx = messages.findIndex((m) => m.id === upToMessageId);
      if (idx !== -1) sliceEnd = idx + 1;
    }
    const branchedMsgs = messages.slice(0, sliceEnd);

    if (!user) {
      const newId = `sess-${Date.now()}`;
      const baseTitle =
        sessions.find((s) => s.id === activeSessionId)?.title ||
        branchedMsgs[0]?.content.slice(0, 36) ||
        "Branched chat";
      const forked: ChatSession = {
        id: newId,
        title: `${baseTitle} (branch)`,
        language,
        mode: workspaceMode,
        compactedSummary,
        compactedTurnCount,
        workspaceFiles: sessionFiles,
        messages: branchedMsgs,
        updatedAt: new Date().toISOString(),
      };
      setSessions((prev) => [forked, ...prev]);
      setActiveSessionId(newId);
      setMessages(branchedMsgs);
      toast.success("Branched into a new thread");
      return;
    }

    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(
        `/api/playground/sessions/${activeSessionId}/fork`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ upToMessageId }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.session) {
        throw new Error(data.error || "Unable to branch thread");
      }
      setSessions((prev) => [data.session, ...prev]);
      setActiveSessionId(data.session.id);
      setMessages(data.session.messages);
      setCompactedSummary(data.session.compactedSummary);
      setCompactedTurnCount(data.session.compactedTurnCount ?? 0);
      setSessionFiles(data.session.workspaceFiles ?? []);
      toast.success("Branched into a new thread");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to branch conversation"
      );
    }
  };

  const handleMessageFeedback = async (
    messageId: string,
    feedback: "up" | "down"
  ) => {
    const current = messages.find((m) => m.id === messageId)?.feedback ?? null;
    const nextVal = current === feedback ? null : feedback;
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, feedback: nextVal } : m))
    );
    if (!user) {
      if (nextVal) toast.success(nextVal === "up" ? "Marked helpful" : "Noted");
      return;
    }
    try {
      const token = await getFreshToken();
      if (!token) return;
      await fetch(`/api/playground/messages/${messageId}/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ feedback: nextVal }),
      });
      if (nextVal) {
        toast.success(nextVal === "up" ? "Feedback saved" : "Feedback noted");
      }
    } catch {
      // keep optimistic UI quietly
    }
  };

  const handleQuoteMessage = (msg: ChatMessage) => {
    const clean = msg.content.replace(/\s+/g, " ").trim().slice(0, 120);
    setReplyTarget({
      messageId: msg.id,
      role: msg.role,
      preview: clean,
    });
    textareaRef.current?.focus();
  };

  const handleStartEditMessage = (msg: ChatMessage) => {
    setEditingMessageId(msg.id);
    setEditingContent(msg.content);
  };

  const handleCancelEditMessage = () => {
    setEditingMessageId(null);
    setEditingContent("");
  };

  const handleSubmitEditMessage = async (msgId: string) => {
    const nextText = editingContent.trim();
    if (!nextText || isStreaming) return;
    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;
    const baseMessages = messages.slice(0, idx);
    setEditingMessageId(null);
    setEditingContent("");

    if (user) {
      try {
        const token = await getFreshToken();
        if (token) {
          await fetch(`/api/playground/sessions/${activeSessionId}/truncate`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ fromMessageId: msgId }),
          });
        }
      } catch {
        // continue with local re-run cleanly
      }
    }

    await sendPrompt(nextText, language, [], baseMessages);
  };

  const handleDeleteSession = async (
    e: React.MouseEvent,
    sessionId: string
  ) => {
    e.stopPropagation();
    if (!user) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) handleNewChat();
      toast.success("Conversation deleted");
      return;
    }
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
        (m) => `### ${m.role === "user" ? "You" : "Wuuri"}\n\n${m.content}`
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

  const handleSelectSampleDoc = (
    doc: (typeof PLAYGROUND_DOC_SAMPLES)[number]
  ) => {
    setSelectedDocId(doc.id);
    setDocFile(null);
    setDocTitle(doc.title);
    setDocRawText(doc.rawText);
    setExtractedJson(doc.extractedJson);
    setDocLatencyMs(doc.latencyMs);
    setDocError(null);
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
      setSessionFiles((prev) => {
        const map = new Map(prev.map((f) => [f.name, f]));
        map.set(docTitle, {
          name: docTitle,
          mimeType: docFile?.mimeType || "text/plain",
          extractedJson: data.extractedJson,
          addedAt: new Date().toISOString(),
        });
        return Array.from(map.values()).slice(-20);
      });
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
  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const activeSessionTitle = activeSession?.title || "New thread";

  return {
    user,
    signingIn,
    signInWithGoogle,
    firstName,
    workspaceMode,
    selectMode,
    rightDrawerOpen,
    setRightDrawerOpen,
    rightDrawerTab,
    setRightDrawerTab,
    openRightDrawer,
    sidebarOpen,
    setSidebarOpen,
    historySearch,
    setHistorySearch,
    modelMenuOpen,
    setModelMenuOpen,
    langMenuOpen,
    setLangMenuOpen,
    modelMenuRef,
    langMenuRef,
    filteredSessions,
    activeSessionId,
    activeSessionTitle,
    messages,
    compactedSummary,
    compactedTurnCount,
    sessionFiles,
    replyTarget,
    setReplyTarget,
    editingMessageId,
    editingContent,
    setEditingContent,
    selectedModel,
    setSelectedModel,
    currentModelObj,
    countryScope,
    setCountryScope,
    language,
    setLanguage,
    inputPrompt,
    setInputPrompt,
    attachments,
    setAttachments,
    isRecording,
    isTranscribing,
    isStreaming,
    useWebSearch,
    setUseWebSearch,
    agentMode,
    setAgentMode,
    outputScript,
    setOutputScript,
    translitOpen,
    setTranslitOpen,
    translitInput,
    setTranslitInput,
    translitTarget,
    setTranslitTarget,
    translitOutput,
    translitDetected,
    translitLoading,
    handleRunTransliterate,
    isOnline,
    offlineQueueCount,
    syncingOffline,
    syncOfflineQueue,
    communitySummary,
    fetchCommunitySummary,
    knowledgeBases,
    selectedKbId,
    setSelectedKbId,
    dialectModalOpen,
    setDialectModalOpen,
    dialectSeed,
    setDialectSeed,
    escalateModalOpen,
    setEscalateModalOpen,
    escalateState,
    openEscalateModal,
    chatError,
    lastLatencyMs,
    speakingMessageId,
    voiceModeActive,
    voicePhase,
    audioLevel,
    canvasArtifact,
    setCanvasArtifact,
    canvasMode,
    setCanvasMode,
    isPaidAdFree,
    handlePlanResolved,
    threadEndRef,
    textareaRef,
    sendPrompt,
    handleStopStreaming,
    handleRegenerate,
    handleListenSpeech,
    handleFileAttach,
    attachFileList,
    handleToggleMic,
    handleToggleVoiceConversation,
    handleVoiceSubmitTurn,
    stopVoiceConversation,
    handleNewChat,
    handleLoadSession,
    handleRenameSession,
    handleForkSession,
    handleMessageFeedback,
    handleQuoteMessage,
    handleStartEditMessage,
    handleCancelEditMessage,
    handleSubmitEditMessage,
    handleDeleteSession,
    handleExportMarkdown,
    // Document Vision inside Workspace Drawer
    selectedDocId,
    docTitle,
    setDocTitle,
    docRawText,
    setDocRawText,
    docFile,
    setDocFile,
    handleSelectSampleDoc,
    handleDocFileSelect,
    handleExtractDoc,
    isExtracting,
    docError,
    extractedJson,
    setExtractedJson,
    docLatencyMs,
    handleDownloadJson,
    handleCopyJson,
    copiedJson,
  };
}
