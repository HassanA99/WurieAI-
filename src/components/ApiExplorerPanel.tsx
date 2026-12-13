import * as React from "react";
import { Check, Copy, Play, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

type ExplorerEndpointId = "chat" | "extract" | "speech";

interface ExplorerEndpointSpec {
  id: ExplorerEndpointId;
  method: "POST";
  path: string;
  label: string;
  description: string;
  defaultBody: string;
}

const ENDPOINTS: ExplorerEndpointSpec[] = [
  {
    id: "chat",
    method: "POST",
    path: "/api/v1/chat/completions",
    label: "Chat Completions",
    description:
      "OpenAI-compatible JSON inference across global and regional languages.",
    defaultBody: JSON.stringify(
      {
        model: "wurie-llm-70b",
        language: "Auto",
        stream: false,
        messages: [
          {
            role: "user",
            content:
              "Give me a 2-sentence bilingual safety briefing in French and Pular on port crane inspections.",
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: "extract",
    method: "POST",
    path: "/api/v1/documents/extract",
    label: "Document Extraction",
    description:
      "Extract structured typed JSON fields from bilingual operational text.",
    defaultBody: JSON.stringify(
      {
        title: "Warehouse Dispatch & Freight Log",
        documentHint: "Maritime manifest & container hold temperature log",
        rawText:
          "Vessel: MV Horizon Bulk | Berth: B4 | Date: 2027-02-18 | Container MSKU-449812 Temp: -18.4C Verified | Customs Cleared: Yes | Inspector: M. Diallo",
      },
      null,
      2
    ),
  },
  {
    id: "speech",
    method: "POST",
    path: "/api/v1/audio/speech",
    label: "Neural Speech (TTS)",
    description:
      "Synthesize clean WAV audio directly from multilingual text prompts.",
    defaultBody: JSON.stringify(
      {
        language: "French",
        text: "Bonjour l'équipe logistique. Le contrôle du port est terminé et les documents sont validés.",
      },
      null,
      2
    ),
  },
];

interface ApiExplorerPanelProps {
  newlyMintedSecret?: string | null;
}

export function ApiExplorerPanel({ newlyMintedSecret }: ApiExplorerPanelProps) {
  const { user, getFreshToken } = useAuth();
  const [selectedId, setSelectedId] =
    React.useState<ExplorerEndpointId>("chat");
  const [requestBody, setRequestBody] = React.useState(ENDPOINTS[0].defaultBody);
  const [authMode, setAuthMode] = React.useState<"session" | "apikey">(
    newlyMintedSecret ? "apikey" : "session"
  );
  const [apiKeyInput, setApiKeyInput] = React.useState(newlyMintedSecret || "");

  const [executing, setExecuting] = React.useState(false);
  const [responseStatus, setResponseStatus] = React.useState<number | null>(
    null
  );
  const [responseLatencyMs, setResponseLatencyMs] = React.useState<
    number | null
  >(null);
  const [responseText, setResponseText] = React.useState<string>("");
  const [audioBase64, setAudioBase64] = React.useState<string | null>(null);
  const [copiedResponse, setCopiedResponse] = React.useState(false);

  React.useEffect(() => {
    if (newlyMintedSecret) {
      setApiKeyInput(newlyMintedSecret);
      setAuthMode("apikey");
    }
  }, [newlyMintedSecret]);

  const activeSpec =
    ENDPOINTS.find((e) => e.id === selectedId) || ENDPOINTS[0];

  const handleSwitchEndpoint = (id: ExplorerEndpointId) => {
    setSelectedId(id);
    const spec = ENDPOINTS.find((e) => e.id === id) || ENDPOINTS[0];
    setRequestBody(spec.defaultBody);
    setResponseStatus(null);
    setResponseLatencyMs(null);
    setResponseText("");
    setAudioBase64(null);
  };

  const handleExecute = async () => {
    if (executing) return;
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(requestBody);
    } catch {
      toast.error("Request body must be valid JSON.");
      return;
    }

    setExecuting(true);
    setResponseStatus(null);
    setResponseLatencyMs(null);
    setAudioBase64(null);
    const started = performance.now();

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (authMode === "apikey" && apiKeyInput.trim()) {
        headers.Authorization = `Bearer ${apiKeyInput.trim()}`;
      } else if (user) {
        const token = await getFreshToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(activeSpec.path, {
        method: activeSpec.method,
        headers,
        body: JSON.stringify(parsedJson),
      });

      const elapsed = Math.round(performance.now() - started);
      setResponseStatus(res.status);
      setResponseLatencyMs(elapsed);

      const raw = await res.json().catch(() => ({}));
      if (
        activeSpec.id === "speech" &&
        res.ok &&
        typeof raw?.base64Wav === "string"
      ) {
        setAudioBase64(raw.base64Wav);
        const sanitizedDisplay = {
          ...raw,
          base64Wav: `<${raw.base64Wav.length.toLocaleString()} base64 chars, click Play Audio below>`,
        };
        setResponseText(JSON.stringify(sanitizedDisplay, null, 2));
      } else {
        setResponseText(JSON.stringify(raw, null, 2));
      }

      if (res.ok) {
        toast.success(`${activeSpec.path} · HTTP ${res.status} (${elapsed} ms)`);
      } else {
        toast.error(`HTTP ${res.status} returned from gateway`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      setResponseStatus(0);
      setResponseText(JSON.stringify({ error: msg }, null, 2));
      toast.error(msg);
    } finally {
      setExecuting(false);
    }
  };

  const handlePlayAudio = () => {
    if (!audioBase64) return;
    const binary = atob(audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.onended = () => URL.revokeObjectURL(url);
    void audio.play();
  };

  return (
    <div className="mt-10 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
            Interactive API Explorer
          </p>
          <h3 className="mt-1.5 font-display text-2xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
            Test Live Endpoints Against the Token Factory Gateway
          </h3>
          <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            Edit JSON payloads, authenticate with your session or a Bearer key
            kept strictly in memory, and inspect live latency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-1">
          {ENDPOINTS.map((ep) => (
            <button
              key={ep.id}
              type="button"
              onClick={() => handleSwitchEndpoint(ep.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                selectedId === ep.id
                  ? "bg-[#2836D8] text-white"
                  : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
              )}
            >
              {ep.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Request Builder */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="rounded bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                {activeSpec.method}
              </span>
              <span className="truncate font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                {activeSpec.path}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#4E5668] dark:text-[#9CA5B8]">
              <input
                type="radio"
                name="explorer-auth"
                checked={authMode === "session"}
                onChange={() => setAuthMode("session")}
                className="accent-[#2836D8]"
              />
              <span>
                {user ? "Firebase Session Token" : "Guest Sandbox Quota"}
              </span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#4E5668] dark:text-[#9CA5B8]">
              <input
                type="radio"
                name="explorer-auth"
                checked={authMode === "apikey"}
                onChange={() => setAuthMode("apikey")}
                className="accent-[#2836D8]"
              />
              <span>Custom Bearer API Key (in-memory only)</span>
            </label>
          </div>

          {authMode === "apikey" && (
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste wurie_sk_live_... token"
              aria-label="Bearer API Key"
              className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-3 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
            />
          )}

          <div>
            <label
              htmlFor="explorer-json-body"
              className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
            >
              JSON Payload
            </label>
            <textarea
              id="explorer-json-body"
              rows={11}
              value={requestBody}
              onChange={(e) => setRequestBody(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-3.5 font-mono text-xs leading-relaxed text-[#0F1420] dark:text-[#E5E7EB] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
            />
          </div>

          <Button
            type="button"
            variant="accent"
            onClick={() => void handleExecute()}
            disabled={executing}
          >
            <Play className="h-3.5 w-3.5" />
            <span>{executing ? "Sending Request..." : "Send Live Request"}</span>
          </Button>
        </div>

        {/* Live Response Inspector */}
        <div className="rounded-2xl border border-[#2C2D33] bg-[#0F1420] p-5 text-[#E5E7EB] flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-medium text-[#F4F6FA]">
                Gateway Response
              </span>
              {responseStatus !== null && (
                <span
                  className={cn(
                    "font-mono text-[11px] tabular-nums",
                    responseStatus >= 200 && responseStatus < 300
                      ? "text-emerald-400"
                      : "text-rose-400"
                  )}
                >
                  HTTP {responseStatus}
                </span>
              )}
              {responseLatencyMs !== null && (
                <span className="font-mono text-[11px] text-[#9CA5B8] tabular-nums">
                  {responseLatencyMs} ms
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {audioBase64 && (
                <button
                  type="button"
                  onClick={handlePlayAudio}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/10 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-white/15 cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Play WAV</span>
                </button>
              )}
              {responseText && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(responseText);
                    setCopiedResponse(true);
                    setTimeout(() => setCopiedResponse(false), 1600);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-[#E5E7EB] hover:bg-white/10 cursor-pointer"
                >
                  {copiedResponse ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedResponse ? "Copied" : "Copy"}</span>
                </button>
              )}
            </div>
          </div>

          <pre className="mt-3 flex-1 max-h-[340px] overflow-auto rounded-xl border border-white/10 bg-[#090A0E] p-4 font-mono text-xs leading-relaxed text-[#E3E6EE]">
            <code>
              {executing
                ? "Executing live request..."
                : responseText ||
                  "// Click Send Live Request to inspect HTTP status, roundtrip latency, and JSON payload."}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
}
