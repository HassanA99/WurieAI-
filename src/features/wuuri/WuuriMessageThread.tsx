import * as React from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  CloudOff,
  Copy,
  FileJson,
  GitBranch,
  Globe,
  Pencil,
  Reply,
  RotateCcw,
  ShieldCheck,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { MarkdownText } from "@/src/components/MarkdownText";
import { WuuriSponsorBar } from "@/src/components/WuuriSponsorBar";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { WuuriExecutionTrace } from "./WuuriExecutionTrace";
import { cn } from "@/src/lib/utils";
import {
  type ChatLanguage,
  type ChatMessage,
  EASE_SNAPPY,
  isCanvasPreviewable,
  type RightDrawerTab,
  STARTER_SUGGESTIONS,
  type WorkspaceMode,
} from "./wuuriTypes";

interface WuuriMessageThreadProps {
  messages: ChatMessage[];
  firstName?: string;
  workspaceMode: WorkspaceMode;
  renderComposer: (centered: boolean) => React.ReactNode;
  onOpenWorkspaceDrawer: (tab: RightDrawerTab) => void;
  onInspectExtractedJson: (
    json: Record<string, unknown>,
    title?: string
  ) => void;
  onSelectStarterPrompt: (prompt: string) => void;
  onSendFollowUp: (chip: string) => void;
  selectedModel: string;
  language: ChatLanguage;
  voiceModeActive: boolean;
  onPlanResolved: (adFree: boolean) => void;
  onOpenCanvasArtifact: (
    artifact: { lang: string; code: string },
    mode: "preview" | "code"
  ) => void;
  speakingMessageId: string | null;
  onListenSpeech: (msgId: string, text: string) => void;
  onRegenerate: (assistantIdx: number) => void;
  onMessageFeedback: (messageId: string, feedback: "up" | "down") => void;
  onForkFromMessage: (messageId: string) => void;
  onQuoteMessage: (msg: ChatMessage) => void;
  replyTarget: {
    messageId: string;
    role: "user" | "assistant";
    preview: string;
  } | null;
  onClearReplyTarget: () => void;
  editingMessageId: string | null;
  editingContent: string;
  onEditingContentChange: (val: string) => void;
  onStartEditMessage: (msg: ChatMessage) => void;
  onCancelEditMessage: () => void;
  onSubmitEditMessage: (msgId: string) => void;
  isStreaming: boolean;
  onImproveDialect: (seed: {
    language: string;
    sourceText: string;
    correctedText: string;
  }) => void;
  onEscalateToPro: (payload: {
    threadText: string;
    extractedContextJson?: Record<string, unknown> | null;
  }) => void;
  chatError: string | null;
  threadEndRef: React.RefObject<HTMLDivElement | null>;
}

export function WuuriMessageThread({
  messages,
  firstName,
  workspaceMode,
  renderComposer,
  onOpenWorkspaceDrawer,
  onInspectExtractedJson,
  onSelectStarterPrompt,
  onSendFollowUp,
  selectedModel,
  language,
  voiceModeActive,
  onPlanResolved,
  onOpenCanvasArtifact,
  speakingMessageId,
  onListenSpeech,
  onRegenerate,
  onMessageFeedback,
  onForkFromMessage,
  onQuoteMessage,
  replyTarget,
  onClearReplyTarget,
  editingMessageId,
  editingContent,
  onEditingContentChange,
  onStartEditMessage,
  onCancelEditMessage,
  onSubmitEditMessage,
  isStreaming,
  onImproveDialect,
  onEscalateToPro,
  chatError,
  threadEndRef,
}: WuuriMessageThreadProps) {
  const { uiLang, t } = useLanguage();

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-14 pt-6 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_SNAPPY }}
          className="w-full max-w-2xl"
        >
          <div className="mb-7 text-center">
            <p className="text-sm font-medium text-[#6B7280] dark:text-[#7B8498]">
              Wuuri ·{" "}
              {workspaceMode === "work"
                ? t("Work mode", "Mode Travail")
                : t("Chat", "Discussion")}
            </p>
            <h1 className="mt-3 font-display text-3xl font-normal tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-4xl">
              {firstName ? (
                <>
                  {t("Good to see you,", "Ravi de vous revoir,")} {firstName}.
                </>
              ) : (
                t(
                  "What are we working on today?",
                  "Sur quoi travaillons-nous aujourd'hui ?"
                )
              )}
            </h1>
            <p className="mt-2 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              {workspaceMode === "work"
                ? t(
                    "Run multi-step plans, check Local Truth packs, and build Canvas reports.",
                    "Exécutez des plans multi-étapes, vérifiez les références locales et générez des rapports."
                  )
                : t(
                    "Ask a question, inspect a scan, or switch seamlessly across English, French, and Standard Fula.",
                    "Posez une question, analysez un document ou échangez en français, anglais et Fula standard."
                  )}
            </p>
          </div>

          <WuuriSponsorBar
            category={
              selectedModel === "wurie-llm-70b" ? "developer" : "general"
            }
            language={language === "Auto" ? "all" : language}
            hidden={voiceModeActive}
            onEntitlementResolved={onPlanResolved}
            className="mb-4"
          />

          {renderComposer(true)}

          <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {STARTER_SUGGESTIONS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.isDocDrawer) {
                    onOpenWorkspaceDrawer(item.drawerTab || "files");
                    return;
                  }
                  onSelectStarterPrompt(item.prompt);
                }}
                className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3.5 py-3 text-left transition-colors hover:border-[#CDD3E0] dark:hover:border-white/20 hover:bg-[#FCFCFD] dark:hover:bg-[#141720] cursor-pointer"
              >
                <span className="block text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  {uiLang === "fr" ? item.labelFr : item.label}
                </span>
                <span className="mt-1 block text-[11px] leading-relaxed text-[#6B7280] dark:text-[#7B8498]">
                  {uiLang === "fr" ? item.descriptionFr : item.description}
                </span>
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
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
                <div
                  className={cn(
                    msg.role === "user"
                      ? "group max-w-[85%] flex flex-col items-end"
                      : "w-full py-0.5"
                  )}
                >
                  {msg.role === "user" ? (
                    <>
                      <div className="w-full rounded-3xl bg-[#F3F4F8] dark:bg-[#161923] px-5 py-3 text-[15px] text-[#0F1420] dark:text-[#F4F6FA]">
                        {msg.quotedPreview && (
                          <div className="mb-2 rounded-xl border border-[#CDD3E0]/80 dark:border-white/10 bg-white/80 dark:bg-[#0D0F16] px-3 py-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                            <span className="font-medium text-[#2836D8] dark:text-[#5B76FF]">
                              Replying to:
                            </span>{" "}
                            <span className="line-clamp-2">
                              {msg.quotedPreview}
                            </span>
                          </div>
                        )}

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

                        {editingMessageId === msg.id ? (
                          <div className="space-y-2.5 min-w-[260px] sm:min-w-[360px]">
                            <textarea
                              rows={3}
                              value={editingContent}
                              onChange={(e) =>
                                onEditingContentChange(e.target.value)
                              }
                              aria-label="Edit message"
                              className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] p-2.5 text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={onCancelEditMessage}
                                className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={!editingContent.trim() || isStreaming}
                                onClick={() => onSubmitEditMessage(msg.id)}
                                className="rounded-lg bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#16A34A] disabled:opacity-50 cursor-pointer"
                              >
                                Save &amp; Resend
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {msg.content}
                          </p>
                        )}

                        {msg.queuedOffline && (
                          <p className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] text-amber-700 dark:text-amber-400">
                            <CloudOff className="h-3 w-3" />
                            <span>Queued offline · auto-syncs on signal</span>
                          </p>
                        )}
                      </div>

                      {editingMessageId !== msg.id && !isStreaming && (
                        <div className="mt-1 flex items-center gap-2 px-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => onStartEditMessage(msg)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(msg.content);
                              toast.success("Copied prompt");
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="mb-1.5 text-[11px] font-medium text-[#6B7280] dark:text-[#7B8498]">
                        Wuuri
                      </p>

                      {/* Live execution & reasoning trace + compacted context */}
                      <WuuriExecutionTrace
                        isStreaming={isStreaming}
                        isActive={idx === messages.length - 1}
                        latencyMs={msg.latencyMs}
                        attachments={messages[idx - 1]?.attachments}
                        agentSteps={msg.agentSteps}
                        sources={msg.sources}
                        localCitationsCount={msg.localCitations?.length ?? 0}
                        fulaVariant={msg.dialectGrounding?.fulaVariant}
                        hasContent={Boolean(msg.content)}
                        compactedInfo={msg.compactedInfo}
                        extractedJson={msg.extractedJson}
                        onOpenFileInDrawer={() => {
                          if (msg.extractedJson) {
                            onInspectExtractedJson(
                              msg.extractedJson,
                              messages[idx - 1]?.attachments?.[0]?.name
                            );
                          } else {
                            onOpenWorkspaceDrawer("files");
                          }
                        }}
                      />

                      {msg.agentReportHtml && (
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCanvasArtifact(
                                { lang: "html", code: msg.agentReportHtml! },
                                "preview"
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2836D8] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] cursor-pointer"
                          >
                            <span>Open Report in Canvas</span>
                          </button>
                        </div>
                      )}

                      {msg.extractedJson && (
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectExtractedJson(
                                msg.extractedJson!,
                                messages[idx - 1]?.attachments?.[0]?.name
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-600/35 bg-emerald-600/10 px-3 py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/15 cursor-pointer"
                          >
                            <FileJson className="h-3.5 w-3.5" />
                            <span>View JSON in Drawer</span>
                          </button>
                        </div>
                      )}

                      {msg.content ? (
                        <MarkdownText
                          content={msg.content}
                          onOpenCanvas={(artifact) =>
                            onOpenCanvasArtifact(
                              artifact,
                              isCanvasPreviewable(artifact.lang)
                                ? "preview"
                                : "code"
                            )
                          }
                        />
                      ) : null}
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
                    msg.localCitations &&
                    msg.localCitations.length > 0 && (
                      <div className="mt-3 space-y-1.5 border-l-2 border-emerald-500/45 pl-3">
                        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          <ShieldCheck className="h-3 w-3" />
                          <span>
                            {t("Verified Local Truth Citations", "Références locales citées")}
                          </span>
                        </p>
                        {msg.localCitations.map((cit) => (
                          <div
                            key={cit.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4E5668] dark:text-[#9CA5B8]"
                          >
                            <span>
                              <strong className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                                {cit.country} · {cit.title}
                              </strong>{" "}
                              — {cit.sourceName} ({cit.effectiveDate})
                            </span>
                            {/^https?:\/\//i.test(cit.sourceUrl) && (
                              <a
                                href={cit.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                              >
                                <span>{t("Source", "Source")}</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                  {msg.role === "assistant" &&
                    msg.dialectGrounding &&
                    (msg.dialectGrounding.count > 0 ||
                      msg.dialectGrounding.fulaVariant) && (
                      <p className="mt-2 font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF]">
                        {msg.dialectGrounding.fulaVariant
                          ? `Standard Fula · ${msg.dialectGrounding.fulaVariant}`
                          : ""}
                        {msg.dialectGrounding.fulaVariant &&
                        msg.dialectGrounding.count > 0
                          ? " · "
                          : ""}
                        {msg.dialectGrounding.count > 0
                          ? `Grounded with ${msg.dialectGrounding.count} verified community ${
                              msg.dialectGrounding.count === 1
                                ? "phrasing"
                                : "phrasings"
                            }${
                              msg.dialectGrounding.languages.length > 0
                                ? ` (${msg.dialectGrounding.languages.join(", ")})`
                                : ""
                            }`
                          : ""}
                      </p>
                    )}

                  {msg.role === "assistant" && msg.content && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => onMessageFeedback(msg.id, "up")}
                        aria-label="Helpful response"
                        aria-pressed={msg.feedback === "up"}
                        className={cn(
                          "inline-flex items-center justify-center rounded-lg p-1.5 transition-colors cursor-pointer",
                          msg.feedback === "up"
                            ? "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400"
                            : "text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                        )}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onMessageFeedback(msg.id, "down")}
                        aria-label="Needs improvement"
                        aria-pressed={msg.feedback === "down"}
                        className={cn(
                          "inline-flex items-center justify-center rounded-lg p-1.5 transition-colors cursor-pointer",
                          msg.feedback === "down"
                            ? "bg-rose-600/15 text-rose-700 dark:text-rose-400"
                            : "text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                        )}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(msg.content);
                          toast.success("Copied");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onQuoteMessage(msg)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
                      >
                        <Reply className="h-3 w-3" />
                        <span>Quote</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onForkFromMessage(msg.id)}
                        disabled={isStreaming}
                        title="Branch into a new thread from this turn"
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] disabled:opacity-40 cursor-pointer"
                      >
                        <GitBranch className="h-3 w-3" />
                        <span>Branch</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onListenSpeech(msg.id, msg.content)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] cursor-pointer hover:bg-[#F3F4F8] dark:hover:bg-white/8",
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
                        onClick={() => onRegenerate(idx)}
                        disabled={isStreaming}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] disabled:opacity-40 cursor-pointer"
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
                          onImproveDialect({
                            language:
                              msg.language && msg.language !== "Auto"
                                ? msg.language
                                : language === "Auto"
                                ? "Standard Fula"
                                : language,
                            sourceText: prevUser?.content || "",
                            correctedText: msg.content.slice(0, 900),
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-[#6B7280] dark:text-[#7B8498] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#2836D8] dark:hover:text-[#5B76FF] cursor-pointer"
                      >
                        <span>{t("Improve Fula", "Améliorer Fula")}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const prevUser = [...messages.slice(0, idx)]
                            .reverse()
                            .find((m) => m.role === "user");
                          const threadText = [
                            prevUser?.content
                              ? `User: ${prevUser.content}`
                              : "",
                            `Wuuri: ${msg.content}`,
                          ]
                            .filter(Boolean)
                            .join("\n\n");
                          onEscalateToPro({
                            threadText,
                            extractedContextJson: msg.extractedJson ?? null,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#2836D8]/25 bg-[#2836D8]/8 px-2.5 py-1 text-[11px] font-medium text-[#2836D8] dark:border-[#5B76FF]/30 dark:bg-[#5B76FF]/12 dark:text-[#5B76FF] hover:bg-[#2836D8]/15 cursor-pointer"
                      >
                        <Briefcase className="h-3 w-3" />
                        <span>{t("Escalate to Pro", "Transférer à un expert")}</span>
                      </button>

                      {msg.latencyMs && (
                        <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums ml-1">
                          {msg.latencyMs} ms
                        </span>
                      )}
                    </div>
                  )}

                  {/* Dynamic contextual follow-up chips generated for latest assistant message */}
                  {msg.role === "assistant" &&
                    idx === messages.length - 1 &&
                    !isStreaming &&
                    msg.followUps &&
                    msg.followUps.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-2 pt-1">
                        {msg.followUps.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => onSendFollowUp(chip)}
                            className="rounded-lg border border-[#CDD3E0] dark:border-white/12 bg-[#FFFFFF] dark:bg-[#161822] px-3 py-1.5 text-xs text-[#0F1420] dark:text-[#E2E6EF] hover:border-[#2836D8]/50 dark:hover:border-[#5B76FF]/50 hover:bg-[#F8F9FC] dark:hover:bg-[#1C202C] transition-colors cursor-pointer text-left"
                          >
                            {chip}
                          </button>
                        ))}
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

      <div className="bg-[#FAFAFB] dark:bg-[#090A0E] px-4 pb-4 pt-2 sm:px-6">
        <div className="mx-auto max-w-3xl">
          {/* Mascot sponsor card directly above the composer */}
          <WuuriSponsorBar
            category={
              selectedModel === "wurie-llm-70b" ? "developer" : "general"
            }
            language={language === "Auto" ? "all" : language}
            hidden={voiceModeActive}
            onEntitlementResolved={onPlanResolved}
            className="mb-3"
          />

          {replyTarget && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#CDD3E0] dark:border-white/12 bg-white dark:bg-[#11131A] px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Reply className="h-3.5 w-3.5 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA] shrink-0">
                  Replying to {replyTarget.role === "user" ? "yourself" : "Wuuri"}:
                </span>
                <span className="truncate text-[#6B7280] dark:text-[#7B8498]">
                  {replyTarget.preview}
                </span>
              </div>
              <button
                type="button"
                onClick={onClearReplyTarget}
                aria-label="Cancel quote reply"
                className="text-[#6B7280] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {renderComposer(false)}

          <p className="mt-2 text-center text-[11px] text-[#6B7280] dark:text-[#7B8498]">
            Wuuri can make mistakes. Double-check critical code and facts.
          </p>
        </div>
      </div>
    </div>
  );
}
