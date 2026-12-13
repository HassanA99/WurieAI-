import * as React from "react";
import {
  AlertCircle,
  Archive,
  Check,
  Copy,
  Download,
  FileJson,
  FileText,
  Globe,
  Layers,
  MessageSquarePlus,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { PLAYGROUND_DOC_SAMPLES } from "@/src/data/wurieData";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";
import {
  LocalTruthPanel,
  VettedProsPanel,
  type VettedProfessionalItem,
} from "./WuuriTruthProsPanels";
import {
  buildCanvasSrcDoc,
  type ChatMessage,
  EASE_SNAPPY,
  isCanvasPreviewable,
  renderJsonWithHighlight,
  type RightDrawerTab,
  type WorkspaceFileItem,
  type WorkspaceMode,
  type DocFilePayload,
} from "./wuuriTypes";

interface WuuriWorkspaceDrawerProps {
  open: boolean;
  activeTab: RightDrawerTab;
  onChangeTab: (tab: RightDrawerTab) => void;
  onClose: () => void;
  // Files & JSON state
  sessionFiles: WorkspaceFileItem[];
  selectedDocId: string;
  docTitle: string;
  docRawText: string;
  onDocRawTextChange: (val: string) => void;
  docFile: DocFilePayload | null;
  onClearDocFile: () => void;
  onSelectSampleDoc: (doc: (typeof PLAYGROUND_DOC_SAMPLES)[number]) => void;
  onSelectSessionFile: (file: WorkspaceFileItem) => void;
  onDocFileSelect: (file: File) => void;
  onExtractDoc: () => void;
  isExtracting: boolean;
  docError: string | null;
  extractedJson: Record<string, unknown> | null;
  docLatencyMs: number;
  onDownloadJson: () => void;
  onCopyJson: () => void;
  copiedJson: boolean;
  onAskAboutDocInChat: (title: string) => void;
  // Canvas state
  canvasArtifact: { lang: string; code: string } | null;
  canvasMode: "preview" | "code";
  onChangeCanvasMode: (mode: "preview" | "code") => void;
  // Context & Grounded Truth / Pros state
  workspaceMode: WorkspaceMode;
  countryScope: string;
  onChangeCountryScope: (country: string) => void;
  onUseTruthInChat: (promptText: string) => void;
  onStartEscalateWithPro: (pro: VettedProfessionalItem) => void;
  language: string;
  outputScript: string;
  compactedSummary?: string;
  compactedTurnCount: number;
  messages: ChatMessage[];
}

export function WuuriWorkspaceDrawer({
  open,
  activeTab,
  onChangeTab,
  onClose,
  sessionFiles,
  selectedDocId,
  docTitle,
  docRawText,
  onDocRawTextChange,
  docFile,
  onClearDocFile,
  onSelectSampleDoc,
  onSelectSessionFile,
  onDocFileSelect,
  onExtractDoc,
  isExtracting,
  docError,
  extractedJson,
  docLatencyMs,
  onDownloadJson,
  onCopyJson,
  copiedJson,
  onAskAboutDocInChat,
  canvasArtifact,
  canvasMode,
  onChangeCanvasMode,
  workspaceMode,
  countryScope,
  onChangeCountryScope,
  onUseTruthInChat,
  onStartEscalateWithPro,
  language,
  outputScript,
  compactedSummary,
  compactedTurnCount,
  messages,
}: WuuriWorkspaceDrawerProps) {
  const { t } = useLanguage();
  const [docDragOver, setDocDragOver] = React.useState(false);
  const [copiedCanvas, setCopiedCanvas] = React.useState(false);
  const docFileInputRef = React.useRef<HTMLInputElement | null>(null);

  const aggregatedSources = React.useMemo(() => {
    const seen = new Map<string, { title: string; url: string }>();
    for (const m of messages) {
      for (const s of m.sources ?? []) {
        if (s.url && !seen.has(s.url)) {
          seen.set(s.url, s);
        }
      }
    }
    return Array.from(seen.values());
  }, [messages]);

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.22, ease: EASE_SNAPPY }}
          aria-label="Thread Workspace Drawer"
          className="fixed inset-0 top-16 z-40 flex flex-col border-l border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#0D0F16] lg:static lg:inset-auto lg:z-auto lg:w-[44%] lg:max-w-[600px]"
        >
          {/* Drawer Header & Tabs */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 px-4 py-2.5">
            <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#ECEEF4] dark:bg-white/8 p-0.5">
              {(
                [
                  { id: "files", label: t("Files", "Fichiers") },
                  { id: "truth", label: t("Local Truth", "Références") },
                  { id: "pros", label: t("Vetted Pros", "Experts") },
                  { id: "canvas", label: t("Canvas", "Canevas") },
                  { id: "context", label: t("Context", "Contexte") },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                    activeTab === tab.id
                      ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                      : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                  )}
                >
                  {tab.label}
                  {tab.id === "files" && sessionFiles.length > 0 && (
                    <span className="ml-1 font-mono text-[10px] text-[#2836D8] dark:text-[#5B76FF]">
                      ({sessionFiles.length})
                    </span>
                  )}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close workspace drawer"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Drawer Body */}
          {activeTab === "truth" ? (
            <LocalTruthPanel
              countryScope={countryScope}
              onChangeCountryScope={onChangeCountryScope}
              onUseInChat={onUseTruthInChat}
            />
          ) : activeTab === "pros" ? (
            <VettedProsPanel
              countryScope={countryScope}
              onStartEscalateWithPro={onStartEscalateWithPro}
            />
          ) : activeTab === "files" ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Session files list if any files exist in this thread */}
              {sessionFiles.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#7B8498]">
                    Thread files
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {sessionFiles.map((sf) => (
                      <button
                        key={sf.name}
                        type="button"
                        onClick={() => onSelectSessionFile(sf)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors cursor-pointer",
                          docTitle === sf.name
                            ? "border-[#2836D8] bg-[#2836D8]/10 text-[#2836D8] dark:border-[#5B76FF] dark:bg-[#5B76FF]/15 dark:text-[#5B76FF] font-medium"
                            : "border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] text-[#0F1420] dark:text-[#E5E7EB]"
                        )}
                      >
                        <FileJson className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[160px]">{sf.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick document samples + Extract CTA */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {PLAYGROUND_DOC_SAMPLES.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onSelectSampleDoc(doc)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                        selectedDocId === doc.id
                          ? "border-[#2836D8] bg-[#2836D8] text-white dark:border-[#4F68F6] dark:bg-[#4F68F6]"
                          : "border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] text-[#4E5668] dark:text-[#9CA5B8] hover:border-[#8F98AD]"
                      )}
                    >
                      {doc.title}
                    </button>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  onClick={onExtractDoc}
                  disabled={isExtracting || (!docRawText.trim() && !docFile)}
                >
                  {isExtracting ? "Extracting..." : "Extract JSON"}
                </Button>
              </div>

              {docError && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{docError}</span>
                </div>
              )}

              {/* Dropzone & OCR text area */}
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
                  if (dropped) onDocFileSelect(dropped);
                }}
                className={cn(
                  "rounded-xl border border-dashed p-3.5 transition-colors",
                  docDragOver
                    ? "border-[#2836D8] bg-[#2836D8]/5 dark:border-[#5B76FF]"
                    : "border-[#CDD3E0] dark:border-white/15 bg-[#FAFAFB] dark:bg-[#090A0E]"
                )}
              >
                <input
                  ref={docFileInputRef}
                  type="file"
                  accept="image/*,.pdf,.txt,.csv,.md"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onDocFileSelect(file);
                    e.target.value = "";
                  }}
                  className="hidden"
                />

                {docFile ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {docFile.previewUrl ? (
                        <img
                          src={docFile.previewUrl}
                          alt={docFile.name}
                          className="h-11 w-11 rounded-lg border border-[#CDD3E0] dark:border-white/10 object-cover shrink-0"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2836D8]/30 bg-[#2836D8]/10 shrink-0">
                          <FileText className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                          {docFile.name}
                        </p>
                        <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {Math.max(1, Math.round(docFile.sizeBytes / 1024))} KB
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onClearDocFile}
                      aria-label="Remove uploaded file"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#F3F4F8] dark:hover:bg-white/10 hover:text-rose-600 cursor-pointer shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-1.5">
                    <p className="text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                      Drop a scan, invoice, or PDF here, or{" "}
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
                rows={5}
                value={docRawText}
                onChange={(e) => onDocRawTextChange(e.target.value)}
                placeholder="Paste raw text or extraction instructions..."
                className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-3 font-mono text-xs leading-relaxed text-[#0F1420] dark:text-[#E5E7EB] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />

              {/* Structured JSON result pane */}
              <div className="rounded-xl border border-[#2C2D33] bg-[#0F1420] p-3.5 text-[#E5E7EB]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <p className="text-xs font-medium text-[#F4F6FA] truncate max-w-[200px]">
                      {docTitle}
                    </p>
                    <p className="font-mono text-[10px] text-emerald-400 tabular-nums">
                      {docLatencyMs} ms
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {extractedJson && (
                      <button
                        type="button"
                        onClick={() => onAskAboutDocInChat(docTitle)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#22C55E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#16A34A] transition-colors cursor-pointer"
                      >
                        <MessageSquarePlus className="h-3 w-3" />
                        <span>Ask in chat</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onDownloadJson}
                      disabled={!extractedJson}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-[#E5E7EB] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      onClick={onCopyJson}
                      disabled={!extractedJson}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-[#E5E7EB] hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                    >
                      {copiedJson ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-3 max-h-[280px] overflow-auto rounded-lg border border-white/10 bg-[#090A0E] p-3 font-mono text-xs">
                  {isExtracting ? (
                    <div className="py-12 text-center text-[#7B8498]">
                      Extracting structured fields...
                    </div>
                  ) : extractedJson ? (
                    renderJsonWithHighlight(extractedJson)
                  ) : (
                    <div className="py-12 text-center text-[#7B8498]">
                      No structured JSON yet. Drop a file or click Extract JSON.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === "canvas" ? (
            <div className="flex flex-1 min-h-0 flex-col">
              {canvasArtifact ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 px-4 py-2">
                    <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      {canvasArtifact.lang || "code"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isCanvasPreviewable(canvasArtifact.lang) && (
                        <div className="flex items-center rounded-lg border border-[#CDD3E0] dark:border-white/10 bg-[#F3F4F8] dark:bg-[#161923] p-0.5">
                          <button
                            type="button"
                            onClick={() => onChangeCanvasMode("preview")}
                            className={cn(
                              "rounded-md px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                              canvasMode === "preview"
                                ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                                : "text-[#4E5668] dark:text-[#9CA5B8]"
                            )}
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeCanvasMode("code")}
                            className={cn(
                              "rounded-md px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer",
                              canvasMode === "code"
                                ? "bg-white dark:bg-[#1E2230] text-[#0F1420] dark:text-[#F4F6FA] shadow-xs"
                                : "text-[#4E5668] dark:text-[#9CA5B8]"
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
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CDD3E0] dark:border-white/10 px-2.5 text-[11px] text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
                      >
                        {copiedCanvas ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedCanvas ? "Copied" : "Copy"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const ext =
                            canvasArtifact.lang
                              .toLowerCase()
                              .replace(/[^a-z0-9]/g, "") || "txt";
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
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CDD3E0] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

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
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                  <Layers className="h-7 w-7 text-[#7B8498] mb-2.5" />
                  <p className="text-sm font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    No Canvas artifact open
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-[#6B7280] dark:text-[#7B8498]">
                    Run a Work workflow or click Open in Canvas on any generated
                    code or HTML block in chat.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Active session metadata */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#6B7280] dark:text-[#7B8498]">
                  Active configuration
                </p>
                <p className="text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                  Mode: <span className="font-medium capitalize">{workspaceMode}</span>
                  {" · "}
                  Language: <span className="font-medium">{language}</span>
                  {" · "}
                  Script: <span className="font-medium">{outputScript}</span>
                </p>
                <p className="font-mono text-[11px] text-[#7B8498] tabular-nums">
                  {messages.length} visible message{messages.length === 1 ? "" : "s"}
                  {compactedTurnCount > 0
                    ? ` · ${compactedTurnCount} archived turns compacted`
                    : ""}
                </p>
              </div>

              {/* Compacted memory section */}
              <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  <Archive className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
                  <span>Compacted memory</span>
                </div>
                {compactedSummary ? (
                  <p className="mt-2 rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#11131A] p-3 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                    {compactedSummary}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280] dark:text-[#7B8498]">
                    Earlier turns stay verbatim until a thread grows past 40
                    turns, then Wuuri compacts older context automatically so
                    replies stay focused.
                  </p>
                )}
              </div>

              {/* Grounded sources collected across this thread */}
              <div className="border-t border-[#E3E6EE] dark:border-white/10 pt-4">
                <p className="text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  Sources in this thread
                </p>
                {aggregatedSources.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#6B7280] dark:text-[#7B8498]">
                    Enable Search in the composer to ground replies with web
                    references.
                  </p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {aggregatedSources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 rounded-lg border border-[#E3E6EE] dark:border-white/10 px-2.5 py-2 text-xs text-[#0F1420] dark:text-[#E5E7EB] hover:border-[#2836D8]/50 dark:hover:border-[#5B76FF]/50 transition-colors"
                      >
                        <Globe className="h-3.5 w-3.5 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                        <span className="truncate">{src.title}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
