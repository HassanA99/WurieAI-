import * as React from "react";
import {
  Check,
  ChevronDown,
  Download,
  GitBranch,
  PanelRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { cn } from "@/src/lib/utils";
import { DialectContributeModal } from "@/src/components/DialectContributeModal";
import { EscalateProModal } from "@/src/components/EscalateProModal";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { WuuriComposer } from "@/src/features/wuuri/WuuriComposer";
import { WuuriMessageThread } from "@/src/features/wuuri/WuuriMessageThread";
import { WuuriSidebar } from "@/src/features/wuuri/WuuriSidebar";
import { WuuriWorkspaceDrawer } from "@/src/features/wuuri/WuuriWorkspaceDrawer";
import { useWuuriWorkspace } from "@/src/features/wuuri/useWuuriWorkspace";

export function PlaygroundPage() {
  const w = useWuuriWorkspace();
  const { t } = useLanguage();
  const [threadMenuOpen, setThreadMenuOpen] = React.useState(false);
  const [renamingThread, setRenamingThread] = React.useState(false);
  const [renameDraft, setRenameDraft] = React.useState("");
  const threadMenuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        threadMenuRef.current &&
        !threadMenuRef.current.contains(e.target as Node)
      ) {
        setThreadMenuOpen(false);
        setRenamingThread(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setThreadMenuOpen(false);
        setRenamingThread(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const hasSavedOrActiveMessages =
    w.messages.length > 0 ||
    w.filteredSessions.some((s) => s.id === w.activeSessionId);

  const renderComposer = (centered: boolean) => (
    <WuuriComposer
      centered={centered}
      workspaceMode={w.workspaceMode}
      inputPrompt={w.inputPrompt}
      onInputPromptChange={w.setInputPrompt}
      textareaRef={w.textareaRef}
      onSend={() => void w.sendPrompt(w.inputPrompt, w.language)}
      onSendExtractJson={() =>
        void w.sendPrompt(
          w.inputPrompt.trim() ||
            "Extract all key structured fields into JSON and summarize the document.",
          w.language,
          undefined,
          undefined,
          { extractDocument: true }
        )
      }
      attachments={w.attachments}
      onRemoveAttachment={(id) =>
        w.setAttachments((prev) => prev.filter((item) => item.id !== id))
      }
      onFileAttach={w.handleFileAttach}
      onDropFiles={w.attachFileList}
      useWebSearch={w.useWebSearch}
      onToggleWebSearch={() => w.setUseWebSearch((v) => !v)}
      userPresent={Boolean(w.user)}
      knowledgeBases={w.knowledgeBases}
      selectedKbId={w.selectedKbId}
      onSelectKbId={w.setSelectedKbId}
      translitOpen={w.translitOpen}
      onToggleTranslitOpen={() => w.setTranslitOpen((v) => !v)}
      translitInput={w.translitInput}
      onTranslitInputChange={w.setTranslitInput}
      translitTarget={w.translitTarget}
      onTranslitTargetChange={w.setTranslitTarget}
      translitOutput={w.translitOutput}
      translitDetected={w.translitDetected}
      translitLoading={w.translitLoading}
      onRunTransliterate={() => void w.handleRunTransliterate()}
      outputScript={w.outputScript}
      onOutputScriptChange={w.setOutputScript}
      countryScope={w.countryScope}
      onCountryScopeChange={w.setCountryScope}
      language={w.language}
      onLanguageChange={w.setLanguage}
      langMenuOpen={w.langMenuOpen}
      onToggleLangMenu={() => w.setLangMenuOpen((v) => !v)}
      onCloseLangMenu={() => w.setLangMenuOpen(false)}
      langMenuRef={w.langMenuRef}
      isRecording={w.isRecording}
      isTranscribing={w.isTranscribing}
      voiceModeActive={w.voiceModeActive}
      voicePhase={w.voicePhase}
      audioLevel={w.audioLevel}
      onToggleMic={() => void w.handleToggleMic()}
      onToggleVoiceConversation={() => void w.handleToggleVoiceConversation()}
      onVoiceSubmitTurn={w.handleVoiceSubmitTurn}
      onStopVoiceConversation={w.stopVoiceConversation}
      isStreaming={w.isStreaming}
      onStopStreaming={w.handleStopStreaming}
    />
  );

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-row bg-[#FAFAFB] dark:bg-[#090A0E]">
      {w.sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => w.setSidebarOpen(false)}
          className="fixed inset-0 top-16 left-[52px] z-30 bg-black/45 backdrop-blur-xs md:hidden"
        />
      )}

      <WuuriSidebar
        sidebarOpen={w.sidebarOpen}
        onToggleSidebar={() => w.setSidebarOpen((v) => !v)}
        onCloseSidebar={() => w.setSidebarOpen(false)}
        onNewChat={w.handleNewChat}
        historySearch={w.historySearch}
        onHistorySearchChange={w.setHistorySearch}
        user={w.user}
        signingIn={w.signingIn}
        onSignIn={w.signInWithGoogle}
        filteredSessions={w.filteredSessions}
        activeSessionId={w.activeSessionId}
        onLoadSession={w.handleLoadSession}
        onDeleteSession={w.handleDeleteSession}
        isPaidAdFree={w.isPaidAdFree}
        rightDrawerOpen={w.rightDrawerOpen}
        rightDrawerTab={w.rightDrawerTab}
        onToggleFilesDrawer={() => {
          if (w.rightDrawerOpen && w.rightDrawerTab === "files") {
            w.setRightDrawerOpen(false);
          } else {
            w.openRightDrawer("files");
          }
        }}
        onOpenDrawerTab={(tab) => {
          if (w.rightDrawerOpen && w.rightDrawerTab === tab) {
            w.setRightDrawerOpen(false);
          } else {
            w.openRightDrawer(tab);
          }
        }}
        onOpenStudio={() => w.setDialectModalOpen(true)}
        sessionFilesCount={w.sessionFiles.length}
        offlineQueueCount={w.offlineQueueCount}
        onSyncOffline={() => void w.syncOfflineQueue()}
      />

      <div className="flex flex-1 min-w-0 flex-row">
        <div className="flex flex-1 min-w-0 flex-col">
          {/* Top Freebuff-style Workspace Bar */}
          <header className="flex items-center justify-between gap-3 px-4 py-2 sm:px-6 border-b border-[#E3E6EE]/70 dark:border-white/6">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* [Work | Chat] green-accented segmented switcher */}
              <div
                role="tablist"
                aria-label="Workspace mode"
                className="flex items-center gap-0.5 rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5 shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={w.workspaceMode === "work"}
                  onClick={() => w.selectMode("work")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap",
                    w.workspaceMode === "work"
                      ? "bg-[#22C55E] text-white shadow-xs font-semibold"
                      : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                  )}
                >
                  {t("Work", "Travail")}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={w.workspaceMode === "chat"}
                  onClick={() => w.selectMode("chat")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer whitespace-nowrap",
                    w.workspaceMode === "chat"
                      ? "bg-[#22C55E] text-white shadow-xs font-semibold"
                      : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                  )}
                >
                  {t("Chat", "Discussion")}
                </button>
              </div>

              {/* Interactive Thread Title Dropdown */}
              <div className="relative min-w-0" ref={threadMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setThreadMenuOpen((v) => !v);
                    setRenamingThread(false);
                    setRenameDraft(w.activeSessionTitle);
                  }}
                  aria-expanded={threadMenuOpen}
                  aria-label="Thread options"
                  className="inline-flex h-8 max-w-[180px] sm:max-w-[260px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8] dark:hover:bg-white/8 transition-colors cursor-pointer"
                >
                  <span className="truncate">{w.activeSessionTitle}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] dark:text-[#7B8498]" />
                </button>

                {threadMenuOpen && (
                  <div className="absolute left-0 top-10 z-40 w-64 rounded-xl border border-[#CDD3E0] dark:border-white/12 bg-[#FFFFFF] dark:bg-[#11131A] p-1.5 shadow-xl text-xs">
                    {renamingThread ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void w.handleRenameSession(renameDraft);
                          setRenamingThread(false);
                          setThreadMenuOpen(false);
                        }}
                        className="flex items-center gap-1.5 p-1"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          placeholder="Thread title..."
                          maxLength={80}
                          className="flex-1 min-w-0 rounded-lg border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-1.5 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save thread title"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#22C55E] text-white hover:bg-[#16A34A] cursor-pointer shrink-0"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRenameDraft(w.activeSessionTitle);
                            setRenamingThread(true);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/6 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Rename thread</span>
                        </button>

                        <button
                          type="button"
                          disabled={w.messages.length === 0 || w.isStreaming}
                          onClick={() => {
                            setThreadMenuOpen(false);
                            void w.handleForkSession();
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/6 disabled:opacity-40 cursor-pointer"
                        >
                          <GitBranch className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Branch to new thread</span>
                        </button>

                        <button
                          type="button"
                          disabled={w.messages.length === 0}
                          onClick={() => {
                            setThreadMenuOpen(false);
                            w.handleExportMarkdown();
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/6 disabled:opacity-40 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Export Markdown</span>
                        </button>

                        {hasSavedOrActiveMessages && (
                          <button
                            type="button"
                            onClick={(e) => {
                              setThreadMenuOpen(false);
                              void w.handleDeleteSession(e, w.activeSessionId);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete thread</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {w.lastLatencyMs !== null && (
                <span className="hidden sm:inline font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                  {w.lastLatencyMs} ms
                </span>
              )}

              {w.messages.length > 0 && (
                <button
                  type="button"
                  onClick={w.handleExportMarkdown}
                  title={t("Export conversation", "Exporter la conversation")}
                  className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CDD3E0] dark:border-white/10 px-2.5 text-xs text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{t("Export", "Exporter")}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => w.setRightDrawerOpen((v) => !v)}
                aria-label="Toggle workspace drawer"
                aria-expanded={w.rightDrawerOpen}
                title={t(
                  "Files, Local Truth, Vetted Pros & Canvas",
                  "Fichiers, Références, Experts & Canevas"
                )}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer",
                  w.rightDrawerOpen
                    ? "border-[#2836D8]/45 bg-[#2836D8]/10 text-[#2836D8] dark:border-[#5B76FF]/45 dark:bg-[#5B76FF]/15 dark:text-[#5B76FF]"
                    : "border-[#CDD3E0] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8"
                )}
              >
                <PanelRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {t("Workspace", "Espace")}
                </span>
                {w.sessionFiles.length > 0 && (
                  <span className="font-mono text-[10px] text-[#22C55E] font-bold tabular-nums">
                    {w.sessionFiles.length}
                  </span>
                )}
              </button>
            </div>
          </header>

          <WuuriMessageThread
            messages={w.messages}
            firstName={w.firstName}
            workspaceMode={w.workspaceMode}
            renderComposer={renderComposer}
            onOpenWorkspaceDrawer={w.openRightDrawer}
            onInspectExtractedJson={(json, title) => {
              w.setExtractedJson(json);
              if (title) w.setDocTitle(title);
              w.openRightDrawer("files");
            }}
            onSelectStarterPrompt={(prompt) => {
              w.setInputPrompt(prompt);
              w.textareaRef.current?.focus();
            }}
            onSendFollowUp={(chip) => void w.sendPrompt(chip, w.language)}
            selectedModel={w.selectedModel}
            language={w.language}
            voiceModeActive={w.voiceModeActive}
            onPlanResolved={w.handlePlanResolved}
            onOpenCanvasArtifact={(artifact, mode) => {
              w.setCanvasArtifact(artifact);
              w.setCanvasMode(mode);
              w.openRightDrawer("canvas");
            }}
            speakingMessageId={w.speakingMessageId}
            onListenSpeech={(msgId, text) =>
              void w.handleListenSpeech(msgId, text)
            }
            onRegenerate={w.handleRegenerate}
            onMessageFeedback={(msgId, fb) =>
              void w.handleMessageFeedback(msgId, fb)
            }
            onForkFromMessage={(msgId) => void w.handleForkSession(msgId)}
            onQuoteMessage={w.handleQuoteMessage}
            replyTarget={w.replyTarget}
            onClearReplyTarget={() => w.setReplyTarget(null)}
            editingMessageId={w.editingMessageId}
            editingContent={w.editingContent}
            onEditingContentChange={w.setEditingContent}
            onStartEditMessage={w.handleStartEditMessage}
            onCancelEditMessage={w.handleCancelEditMessage}
            onSubmitEditMessage={(msgId) =>
              void w.handleSubmitEditMessage(msgId)
            }
            isStreaming={w.isStreaming}
            onImproveDialect={(seed) => {
              w.setDialectSeed(seed);
              w.setDialectModalOpen(true);
            }}
            onEscalateToPro={(payload) => w.openEscalateModal(payload)}
            chatError={w.chatError}
            threadEndRef={w.threadEndRef}
          />
        </div>

        <WuuriWorkspaceDrawer
          open={w.rightDrawerOpen}
          activeTab={w.rightDrawerTab}
          onChangeTab={w.setRightDrawerTab}
          onClose={() => w.setRightDrawerOpen(false)}
          sessionFiles={w.sessionFiles}
          selectedDocId={w.selectedDocId}
          docTitle={w.docTitle}
          docRawText={w.docRawText}
          onDocRawTextChange={w.setDocRawText}
          docFile={w.docFile}
          onClearDocFile={() => w.setDocFile(null)}
          onSelectSampleDoc={w.handleSelectSampleDoc}
          onSelectSessionFile={(sf) => {
            w.setDocTitle(sf.name);
            w.setExtractedJson(sf.extractedJson ?? null);
          }}
          onDocFileSelect={w.handleDocFileSelect}
          onExtractDoc={() => void w.handleExtractDoc()}
          isExtracting={w.isExtracting}
          docError={w.docError}
          extractedJson={w.extractedJson}
          docLatencyMs={w.docLatencyMs}
          onDownloadJson={w.handleDownloadJson}
          onCopyJson={() => void w.handleCopyJson()}
          copiedJson={w.copiedJson}
          onAskAboutDocInChat={(title) => {
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              w.setRightDrawerOpen(false);
            }
            void w.sendPrompt(
              `Summarize the extracted JSON fields and key takeaways from ${title}.`,
              w.language
            );
          }}
          canvasArtifact={w.canvasArtifact}
          canvasMode={w.canvasMode}
          onChangeCanvasMode={w.setCanvasMode}
          workspaceMode={w.workspaceMode}
          countryScope={w.countryScope}
          onChangeCountryScope={w.setCountryScope}
          onUseTruthInChat={(promptText) => {
            w.setInputPrompt(promptText);
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              w.setRightDrawerOpen(false);
            }
            window.setTimeout(() => w.textareaRef.current?.focus(), 60);
          }}
          onStartEscalateWithPro={(pro) =>
            w.openEscalateModal({
              threadText: w.messages
                .slice(-4)
                .map((m) => `${m.role === "user" ? "User" : "Wuuri"}: ${m.content}`)
                .join("\n\n"),
              extractedContextJson: w.extractedJson,
              preselectedPro: pro,
            })
          }
          language={w.language}
          outputScript={w.outputScript}
          compactedSummary={w.compactedSummary}
          compactedTurnCount={w.compactedTurnCount}
          messages={w.messages}
        />
      </div>

      <DialectContributeModal
        open={w.dialectModalOpen}
        onClose={() => w.setDialectModalOpen(false)}
        initialLanguage={w.dialectSeed.language}
        initialSourceText={w.dialectSeed.sourceText}
        initialCorrectedText={w.dialectSeed.correctedText}
        onSuccess={() => void w.fetchCommunitySummary()}
      />

      <EscalateProModal
        open={w.escalateModalOpen}
        onClose={() => w.setEscalateModalOpen(false)}
        sessionId={w.activeSessionId}
        countryHint={w.countryScope}
        languageHint={w.language}
        threadText={w.escalateState.threadText}
        extractedContextJson={w.escalateState.extractedContextJson}
        preselectedPro={w.escalateState.preselectedPro}
      />
    </div>
  );
}
