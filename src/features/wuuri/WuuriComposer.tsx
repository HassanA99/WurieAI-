import * as React from "react";
import {
  ArrowUp,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  FileJson,
  Globe,
  Languages,
  Mic,
  Plus,
  Search,
  Square,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { SgiVoiceRing } from "@/src/components/SgiVoiceRing";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";
import {
  type AttachmentItem,
  type ChatLanguage,
  EASE_SNAPPY,
  LANGUAGES,
  type OutputScript,
  WORKSPACE_COUNTRIES,
  type WorkspaceMode,
} from "./wuuriTypes";

interface WuuriComposerProps {
  centered: boolean;
  workspaceMode: WorkspaceMode;
  inputPrompt: string;
  onInputPromptChange: (val: string) => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onSend: () => void;
  onSendExtractJson?: () => void;
  attachments: AttachmentItem[];
  onRemoveAttachment: (id: string) => void;
  onFileAttach: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDropFiles?: (files: File[]) => void;
  useWebSearch: boolean;
  onToggleWebSearch: () => void;
  userPresent: boolean;
  knowledgeBases: Array<{ id: string; name: string; docCount: number }>;
  selectedKbId: string;
  onSelectKbId: (id: string) => void;
  translitOpen: boolean;
  onToggleTranslitOpen: () => void;
  translitInput: string;
  onTranslitInputChange: (val: string) => void;
  translitTarget: OutputScript;
  onTranslitTargetChange: (s: OutputScript) => void;
  translitOutput: string;
  translitDetected: string;
  translitLoading: boolean;
  onRunTransliterate: () => void;
  outputScript: OutputScript;
  onOutputScriptChange: (s: OutputScript) => void;
  countryScope: string;
  onCountryScopeChange: (country: string) => void;
  language: ChatLanguage;
  onLanguageChange: (lang: ChatLanguage) => void;
  langMenuOpen: boolean;
  onToggleLangMenu: () => void;
  onCloseLangMenu: () => void;
  langMenuRef: React.RefObject<HTMLDivElement | null>;
  isRecording: boolean;
  isTranscribing: boolean;
  voiceModeActive: boolean;
  voicePhase: "idle" | "listening" | "thinking" | "speaking";
  audioLevel: number;
  onToggleMic: () => void;
  onToggleVoiceConversation: () => void;
  onVoiceSubmitTurn: () => void;
  onStopVoiceConversation: () => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
}

export function WuuriComposer({
  centered,
  workspaceMode,
  inputPrompt,
  onInputPromptChange,
  textareaRef,
  onSend,
  onSendExtractJson,
  attachments,
  onRemoveAttachment,
  onFileAttach,
  onDropFiles,
  useWebSearch,
  onToggleWebSearch,
  userPresent,
  knowledgeBases,
  selectedKbId,
  onSelectKbId,
  translitOpen,
  onToggleTranslitOpen,
  translitInput,
  onTranslitInputChange,
  translitTarget,
  onTranslitTargetChange,
  translitOutput,
  translitDetected,
  translitLoading,
  onRunTransliterate,
  outputScript,
  onOutputScriptChange,
  countryScope,
  onCountryScopeChange,
  language,
  onLanguageChange,
  langMenuOpen,
  onToggleLangMenu,
  onCloseLangMenu,
  langMenuRef,
  isRecording,
  isTranscribing,
  voiceModeActive,
  voicePhase,
  audioLevel,
  onToggleMic,
  onToggleVoiceConversation,
  onVoiceSubmitTurn,
  onStopVoiceConversation,
  isStreaming,
  onStopStreaming,
}: WuuriComposerProps) {
  const { t } = useLanguage();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = React.useState(false);

  return (
    <motion.form
      layoutId="wuuri-composer-shell"
      transition={{ duration: 0.28, ease: EASE_SNAPPY }}
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          e.preventDefault();
          setDragActive(true);
        }
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        if (e.dataTransfer?.files?.length) {
          e.preventDefault();
          setDragActive(false);
          onDropFiles?.(Array.from(e.dataTransfer.files));
        }
      }}
      className={cn(
        "rounded-2xl border bg-[#FFFFFF] dark:bg-[#11131A] px-4 pt-3.5 pb-3 transition-colors focus-within:border-[#2836D8]/60 dark:focus-within:border-[#5B76FF]/60 focus-within:bg-white dark:focus-within:bg-[#161923]",
        dragActive
          ? "border-[#22C55E] ring-2 ring-[#22C55E]/20"
          : "border-[#CDD3E0] dark:border-white/12",
        centered
          ? "shadow-[0_18px_48px_-24px_rgba(20,21,24,0.14)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)]"
          : ""
      )}
    >
      {attachments.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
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
                onClick={() => onRemoveAttachment(att.id)}
                aria-label={`Remove ${att.name}`}
                className="text-[#6B7280] hover:text-[#0F1420] dark:text-[#7B8498] dark:hover:text-[#F4F6FA] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}

          {onSendExtractJson && (
            <button
              type="button"
              disabled={isStreaming}
              onClick={onSendExtractJson}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/35 bg-emerald-600/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-600/15 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>{t("Extract JSON", "Extraire JSON")}</span>
            </button>
          )}
        </div>
      )}

      <textarea
        ref={textareaRef}
        rows={centered ? 2 : 1}
        value={inputPrompt}
        onChange={(e) => onInputPromptChange(e.target.value)}
        aria-label={t("Message Wuuri", "Écrire à Wuuri")}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSend();
          }
        }}
        placeholder={
          workspaceMode === "work"
            ? t(
                "Describe a multi-step task, report, or workflow...",
                "Décrivez une tâche complexe, un rapport ou un workflow..."
              )
            : centered
            ? t(
                "Ask Wuuri anything, or drop a file to inspect...",
                "Posez votre question ou déposez un document..."
              )
            : t("Follow up...", "Continuer...")
        }
        className="w-full resize-none bg-transparent px-1.5 text-[15px] leading-relaxed text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] dark:placeholder:text-[#7B8498] focus:outline-none"
      />

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf,.txt,.csv,.json,.md"
            onChange={onFileAttach}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach file, scan, or image"
            aria-label="Attach file, scan, or image"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleWebSearch}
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
            <span>{t("Search", "Web")}</span>
          </button>

          {userPresent && knowledgeBases.length > 0 && (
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
                onChange={(e) => onSelectKbId(e.target.value)}
                className="max-w-[115px] truncate bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                <option value="">{t("No KB", "Sans base")}</option>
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
            onClick={onToggleTranslitOpen}
            aria-pressed={translitOpen}
            title={t(
              "Open Latin / Adlam / N'Ko script converter",
              "Convertisseur Latin / Adlam / N'Ko"
            )}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
              translitOpen
                ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10"
            )}
          >
            <Languages className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t("Scripts", "Écritures")}</span>
          </button>

          <select
            aria-label={t("Country truth scope", "Pays de référence")}
            title={t(
              "Scope answers to verified country rules and tariffs",
              "Cibler les règles et tarifs d'un pays"
            )}
            value={countryScope}
            onChange={(e) => onCountryScopeChange(e.target.value)}
            className={cn(
              "h-8 rounded-full border px-2.5 text-xs font-medium focus:outline-none cursor-pointer",
              countryScope !== "All"
                ? "border-[#22C55E]/45 bg-[#22C55E]/10 text-emerald-700 dark:text-emerald-400"
                : "border-[#CDD3E0] dark:border-white/12 bg-transparent text-[#4E5668] dark:text-[#9CA5B8]"
            )}
          >
            {WORKSPACE_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? t("All Regions", "Tous pays") : c}
              </option>
            ))}
          </select>

          <select
            aria-label="Reply writing script"
            title="Select reply writing script (Latin, Adlam, or N'Ko)"
            value={outputScript}
            onChange={(e) =>
              onOutputScriptChange(e.target.value as OutputScript)
            }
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
              onClick={onToggleLangMenu}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="h-3.5 w-3.5 shrink-0 text-[#6B7280] dark:text-[#7B8498]" />
              <span className="max-w-[140px] truncate">
                {language === "Auto" ? "Auto" : language}
              </span>
              <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
            </button>

            {langMenuOpen && (
              <div className="absolute bottom-10 left-0 z-30 w-64 rounded-2xl border border-[#CDD3E0] dark:border-white/12 bg-[#FFFFFF] dark:bg-[#11131A] p-1.5 shadow-xl">
                {LANGUAGES.map((langOpt) => (
                  <button
                    key={langOpt.value}
                    type="button"
                    onClick={() => {
                      onLanguageChange(langOpt.value);
                      onCloseLangMenu();
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-xs transition-colors cursor-pointer",
                      language === langOpt.value
                        ? "bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 text-[#2836D8] dark:text-[#5B76FF] font-semibold"
                        : "text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/5"
                    )}
                  >
                    <div className="min-w-0">
                      <span className="block truncate">{langOpt.label}</span>
                      {langOpt.hint && (
                        <span className="block truncate text-[10px] font-normal text-[#6B7280] dark:text-[#7B8498]">
                          {langOpt.hint}
                        </span>
                      )}
                    </div>
                    {language === langOpt.value && (
                      <Check className="h-3 w-3 shrink-0" />
                    )}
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
            onClick={onToggleMic}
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
            onClick={onToggleVoiceConversation}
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
              {voiceModeActive ? t("Live", "Direct") : t("Voice", "Voix")}
            </span>
          </button>

          {isStreaming ? (
            <button
              type="button"
              onClick={onStopStreaming}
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
                "inline-flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-xl transition-all cursor-pointer",
                inputPrompt.trim() || attachments.length > 0
                  ? "bg-[#22C55E] text-white hover:bg-[#16A34A] dark:bg-[#22C55E] dark:hover:bg-[#16A34A] shadow-xs"
                  : "bg-[#E3E6EE] text-[#7B8498] dark:bg-white/10 dark:text-[#6B7280] cursor-not-allowed"
              )}
            >
              <ArrowUp className="h-4 w-4 stroke-[2.5]" />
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
              onClick={onToggleTranslitOpen}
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
              onChange={(e) => onTranslitInputChange(e.target.value)}
              placeholder="Paste Latin, Adlam, or N'Ko text to convert..."
              className="flex-1 rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
              dir="auto"
            />
            <select
              value={translitTarget}
              onChange={(e) =>
                onTranslitTargetChange(e.target.value as OutputScript)
              }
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
              onClick={onRunTransliterate}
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
                      onInputPromptChange(translitOutput);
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
                onClick={onVoiceSubmitTurn}
                className="min-h-[36px] rounded-full bg-[#2836D8] px-3.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] transition-colors cursor-pointer"
              >
                {voicePhase === "listening" ? "Send turn" : "Interrupt"}
              </button>
            )}
            <button
              type="button"
              onClick={onStopVoiceConversation}
              className="min-h-[36px] rounded-full border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#11131A] px-3.5 py-1.5 text-[11px] font-medium text-[#0F1420] dark:text-[#E5E7EB] hover:bg-[#F3F4F8] dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              End voice
            </button>
          </div>
        </div>
      )}
    </motion.form>
  );
}
