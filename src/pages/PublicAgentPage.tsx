import * as React from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowUp, Globe } from "lucide-react";
import { MarkdownText } from "@/src/components/MarkdownText";
import { WurieLogo } from "@/src/components/WurieLogo";
import { cn } from "@/src/lib/utils";

interface PublicAgentConfig {
  slug: string;
  title: string;
  welcomeMessage: string;
  allowedLanguages: string[];
  accentColor: string;
  hasKnowledgeBase: boolean;
}

interface WidgetMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  latencyMs?: number;
  detectedLanguage?: string;
}

export function PublicAgentPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isEmbed = searchParams.get("embed") === "1";

  const [config, setConfig] = React.useState<PublicAgentConfig | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [language, setLanguage] = React.useState("Auto");
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [messages, setMessages] = React.useState<WidgetMessage[]>([]);
  const endRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!slug) {
      setLoadError("Invalid agent link.");
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/public/agents/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.agent) {
          throw new Error(data.error || "Agent desk unavailable.");
        }
        const loaded = data.agent as PublicAgentConfig;
        setConfig(loaded);
        if (loaded.allowedLanguages.length > 0) {
          setLanguage(loaded.allowedLanguages[0]);
        }
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : "Agent desk unavailable."
        );
      })
      .finally(() => setLoading(false));
  }, [slug]);

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug || !config || !input.trim() || sending) return;
    const text = input.trim();
    const userMsg: WidgetMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setSending(true);

    try {
      const res = await fetch(`/api/public/agents/${encodeURIComponent(slug)}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          language,
          history: nextHistory.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to process request.");
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: String(data.reply || ""),
          latencyMs: typeof data.latencyMs === "number" ? data.latencyMs : undefined,
          detectedLanguage:
            typeof data.detectedLanguage === "string"
              ? data.detectedLanguage
              : undefined,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof Error
              ? err.message
              : "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFB] dark:bg-[#090A0E] p-6">
        <p className="font-mono text-xs text-[#6B7280] dark:text-[#7B8498]">
          Loading agent intake desk...
        </p>
      </div>
    );
  }

  if (loadError || !config) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFB] dark:bg-[#090A0E] p-6">
        <div className="max-w-md rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 text-center">
          <AlertCircle className="mx-auto h-6 w-6 text-[#2836D8]" />
          <h1 className="mt-3 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
            Agent Link Unavailable
          </h1>
          <p className="mt-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            {loadError || "This public intake link is paused or does not exist."}
          </p>
        </div>
      </div>
    );
  }

  const accent = /^#[0-9a-fA-F]{6}$/.test(config.accentColor)
    ? config.accentColor
    : "#2836D8";

  return (
    <div
      className={cn(
        "flex flex-col bg-[#FAFAFB] dark:bg-[#090A0E] text-[#0F1420] dark:text-[#F4F6FA]",
        isEmbed ? "h-screen" : "min-h-screen"
      )}
    >
      <header className="border-b border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#0D0F16] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <WurieLogo showWordmark={false} size="sm" />
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                {config.title}
              </h1>
              <p className="font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498]">
                Powered by Wurie Work Agents
                {config.hasKnowledgeBase ? " · Knowledge Grounded" : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Globe className="h-3.5 w-3.5 text-[#6B7280]" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Reply language"
              className="rounded-lg border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-2.5 py-1 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:outline-none"
            >
              {config.allowedLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
            {config.welcomeMessage}
          </div>

          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "flex",
                m.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-3 text-sm",
                  m.role === "user"
                    ? "text-white"
                    : "border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] text-[#0F1420] dark:text-[#F4F6FA]"
                )}
                style={
                  m.role === "user" ? { backgroundColor: accent } : undefined
                }
              >
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap">{m.content}</p>
                ) : (
                  <>
                    <MarkdownText content={m.content} />
                    {(m.latencyMs || m.detectedLanguage) && (
                      <p className="mt-2 font-mono text-[10px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                        {m.detectedLanguage ? `${m.detectedLanguage} · ` : ""}
                        {m.latencyMs ? `${m.latencyMs} ms` : ""}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="text-xs font-mono text-[#6B7280] dark:text-[#7B8498]">
              Running multi-agent verification...
            </div>
          )}
          <div ref={endRef} />
        </div>
      </main>

      <footer className="border-t border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#0D0F16] px-4 py-3 sm:px-6">
        <form
          onSubmit={handleSend}
          className="mx-auto flex max-w-3xl items-center gap-2 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3 py-2"
        >
          <input
            type="text"
            maxLength={1500}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your request in any supported language..."
            className="flex-1 bg-transparent px-1.5 text-sm text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            style={{ backgroundColor: accent }}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white disabled:opacity-40 cursor-pointer"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </footer>
    </div>
  );
}
