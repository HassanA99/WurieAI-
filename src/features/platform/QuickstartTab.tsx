import * as React from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { ApiExplorerPanel } from "@/src/components/ApiExplorerPanel";
import { cn } from "@/src/lib/utils";
import type { EndpointTab, LangTab } from "./platformTypes";

interface QuickstartTabProps {
  endpoint: EndpointTab;
  onSelectEndpoint: (ep: EndpointTab) => void;
  lang: LangTab;
  onSelectLang: (lang: LangTab) => void;
  code: string;
  copied: boolean;
  onCopy: () => void;
  newlyMintedSecret: string | null;
  onOpenKeysTab: () => void;
}

export function QuickstartTab({
  endpoint,
  onSelectEndpoint,
  lang,
  onSelectLang,
  code,
  copied,
  onCopy,
  newlyMintedSecret,
  onOpenKeysTab,
}: QuickstartTabProps) {
  return (
    <section
      id="api-docs"
      className="border-b border-[#CDD3E0] dark:border-white/10"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
              SDK Quickstart
            </p>
            <h2 className="mt-2 font-display text-2xl font-medium tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
              Drop-in compatibility with your stack
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              Use standard OpenAI client libraries in Python, Node.js, or raw
              HTTPS. Swap the base URL and model ID to run multilingual chat,
              streaming speech transcription, and strict JSON extraction.
            </p>

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => onSelectEndpoint("chat")}
                className={cn(
                  "w-full rounded-2xl border p-4 text-left transition-colors cursor-pointer",
                  endpoint === "chat"
                    ? "border-[#2836D8]/70 dark:border-[#5B76FF]/60 bg-[#2836D8]/[0.04] dark:bg-[#5B76FF]/[0.08]"
                    : "border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] hover:border-[#8F98AD] dark:hover:border-white/20"
                )}
              >
                <p className="font-mono text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  POST /v1/chat/completions
                </p>
                <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  Multilingual reasoning &amp; tool calling via wurie-llm-70b
                  with zero-retention headers.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onSelectEndpoint("audio")}
                className={cn(
                  "w-full rounded-2xl border p-4 text-left transition-colors cursor-pointer",
                  endpoint === "audio"
                    ? "border-[#2836D8]/70 dark:border-[#5B76FF]/60 bg-[#2836D8]/[0.04] dark:bg-[#5B76FF]/[0.08]"
                    : "border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] hover:border-[#8F98AD] dark:hover:border-white/20"
                )}
              >
                <p className="font-mono text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  POST /v1/audio/transcriptions
                </p>
                <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  Automatic language detection and real-time voice transcription
                  across global and regional speech.
                </p>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#0F1420] text-[#F4F6FA]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#1C1D22] px-4 py-3">
                <div
                  role="tablist"
                  aria-label="SDK Language"
                  className="flex items-center gap-1"
                >
                  {(["python", "javascript", "curl"] as LangTab[]).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={lang === tab}
                        onClick={() => onSelectLang(tab)}
                        className={cn(
                          "rounded-lg px-3 py-1.5 font-mono text-xs capitalize transition-colors cursor-pointer",
                          lang === tab
                            ? "bg-[#F4F6FA] text-[#0F1420] font-semibold"
                            : "text-[#9CA5B8] hover:text-[#F4F6FA]"
                        )}
                      >
                        {tab === "curl" ? "cURL" : tab}
                      </button>
                    )
                  )}
                </div>

                <button
                  type="button"
                  onClick={onCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-xs text-[#F4F6FA] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>

              <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[#E3E6EE] sm:text-[13px]">
                <code>{code}</code>
              </pre>
            </div>
          </div>
        </div>

        <ApiExplorerPanel newlyMintedSecret={newlyMintedSecret} />

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6">
          <div>
            <p className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              Ready to authenticate live requests?
            </p>
            <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              Mint your personal Bearer API key and measure gateway latency
              directly from your workspace.
            </p>
          </div>
          <Button type="button" variant="accent" onClick={onOpenKeysTab}>
            Open API Keys &amp; Usage
          </Button>
        </div>
      </div>
    </section>
  );
}
