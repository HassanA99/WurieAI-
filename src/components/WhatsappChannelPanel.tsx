import * as React from "react";
import {
  Check,
  Copy,
  Link2,
  LogIn,
  RefreshCw,
  Send,
  Unlink,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface WhatsappConfigStatus {
  ready: boolean;
  appSecretConfigured: boolean;
  verifyTokenConfigured: boolean;
  accessTokenConfigured: boolean;
  phoneNumberIdConfigured: boolean;
  displayNumber: string | null;
}

interface WhatsappLinkInfo {
  waPhoneMasked: string;
  activeSessionId: string | null;
  syncToWeb: boolean;
  voiceRepliesEnabled: boolean;
  linkedAt: string;
  lastMessageAt: string | null;
}

interface WhatsappEventRow {
  messageId: string;
  waPhoneMasked: string;
  messageType: string;
  status: string;
  latencyMs: number | null;
  errorDetail: string | null;
  createdAt: string;
}

interface WhatsappStatusPayload {
  config: WhatsappConfigStatus;
  webhookUrl: string;
  linked: boolean;
  link: WhatsappLinkInfo | null;
  activePairing: { expiresAt: string } | null;
  recentEvents: WhatsappEventRow[];
}

function formatRemaining(expiresAtIso: string, nowMs: number): string {
  const diffSec = Math.max(
    0,
    Math.floor((new Date(expiresAtIso).getTime() - nowMs) / 1000)
  );
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function WhatsappChannelPanel() {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [status, setStatus] = React.useState<WhatsappStatusPayload | null>(
    null
  );
  const [loading, setLoading] = React.useState(false);
  const [pairingCode, setPairingCode] = React.useState<{
    code: string;
    expiresAt: string;
  } | null>(null);
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  const [generatingCode, setGeneratingCode] = React.useState(false);
  const [updatingPref, setUpdatingPref] = React.useState(false);
  const [unlinking, setUnlinking] = React.useState(false);
  const [copiedWebhook, setCopiedWebhook] = React.useState(false);
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [simPrompt, setSimPrompt] = React.useState(
    "Summarize today's warehouse dispatch notes in two crisp bullet points."
  );
  const [simulating, setSimulating] = React.useState(false);
  const [simResult, setSimResult] = React.useState<{
    reply: string;
    latencyMs: number;
    model: string;
  } | null>(null);

  const loadWhatsappStatus = React.useCallback(async () => {
    if (!user) {
      setStatus(null);
      return;
    }
    setLoading(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/whatsapp/status", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as WhatsappStatusPayload;
      setStatus(data);
      if (data.linked) {
        setPairingCode(null);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    loadWhatsappStatus();
  }, [loadWhatsappStatus]);

  React.useEffect(() => {
    const activeExpiry =
      pairingCode?.expiresAt || status?.activePairing?.expiresAt;
    if (!activeExpiry) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [pairingCode?.expiresAt, status?.activePairing?.expiresAt]);

  const handleGeneratePairingCode = async () => {
    if (!user || generatingCode) return;
    setGeneratingCode(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/whatsapp/link-code", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate link code");
      }
      setPairingCode({ code: data.code, expiresAt: data.expiresAt });
      toast.success("WhatsApp pairing code generated (valid for 10 minutes)");
      void loadWhatsappStatus();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not generate pairing code"
      );
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleTogglePreference = async (
    key: "syncToWeb" | "voiceRepliesEnabled",
    value: boolean
  ) => {
    if (!user || updatingPref) return;
    setUpdatingPref(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/whatsapp/preferences", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ [key]: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update preference");
      }
      setStatus((prev) =>
        prev && prev.link
          ? {
              ...prev,
              link: {
                ...prev.link,
                syncToWeb: data.link.syncToWeb,
                voiceRepliesEnabled: data.link.voiceRepliesEnabled,
              },
            }
          : prev
      );
      toast.success("WhatsApp preference updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update preference"
      );
    } finally {
      setUpdatingPref(false);
    }
  };

  const handleUnlink = async () => {
    if (!user || unlinking) return;
    setUnlinking(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/whatsapp/link", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to unlink WhatsApp");
      toast.success("WhatsApp device unlinked");
      await loadWhatsappStatus();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to unlink WhatsApp"
      );
    } finally {
      setUnlinking(false);
    }
  };

  const handleSimulateTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || simulating || !simPrompt.trim()) return;
    setSimulating(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/whatsapp/simulate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ prompt: simPrompt.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Preview failed");
      setSimResult({
        reply: data.reply,
        latencyMs: data.latencyMs,
        model: data.model,
      });
      toast.success(`WhatsApp reply generated & synced (${data.latencyMs} ms)`);
      void loadWhatsappStatus();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "WhatsApp preview failed"
      );
    } finally {
      setSimulating(false);
    }
  };

  if (!user) {
    return (
      <section
        id="whatsapp"
        className="border-b border-[#E3E6EE] dark:border-white/10"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
                  Messaging Channel
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Official Wuuri WhatsApp Channel
                </h3>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  Sign in to pair your WhatsApp number with Wuuri for text,
                  voice note, image, and document conversations synced to your
                  web workspace, and review Meta Cloud API readiness.
                </p>
              </div>
              <Button
                type="button"
                variant="accent"
                onClick={signInWithGoogle}
                disabled={signingIn}
                className="shrink-0"
              >
                <LogIn className="h-4 w-4" />
                <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const activeCountdown = pairingCode
    ? formatRemaining(pairingCode.expiresAt, nowMs)
    : status?.activePairing
    ? formatRemaining(status.activePairing.expiresAt, nowMs)
    : null;

  const readinessItems = [
    {
      label: "META_APP_SECRET",
      ok: Boolean(status?.config.appSecretConfigured),
      detail: "Signed webhook HMAC verification",
    },
    {
      label: "WHATSAPP_VERIFY_TOKEN",
      ok: Boolean(status?.config.verifyTokenConfigured),
      detail: "Meta challenge handshake",
    },
    {
      label: "WHATSAPP_ACCESS_TOKEN",
      ok: Boolean(status?.config.accessTokenConfigured),
      detail: "Graph API v22.0 media & replies",
    },
    {
      label: "WHATSAPP_PHONE_NUMBER_ID",
      ok: Boolean(status?.config.phoneNumberIdConfigured),
      detail: "Sender business phone channel",
    },
  ];

  const cleanWaDigits = status?.config.displayNumber
    ? status.config.displayNumber.replace(/[^\d]/g, "")
    : "";

  return (
    <section
      id="whatsapp"
      className="border-b border-[#E3E6EE] dark:border-white/10"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Account Linking Panel */}
          <div className="lg:col-span-7 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  WhatsApp Account Sync
                </h3>
                <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  Link your WhatsApp number to send voice notes, scans, or text
                  to Wuuri and continue threads on desktop.
                </p>
              </div>
              <button
                type="button"
                onClick={loadWhatsappStatus}
                aria-label="Refresh WhatsApp status"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CDD3E0] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/5 cursor-pointer"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                />
              </button>
            </div>

            {loading && !status ? (
              <div className="mt-5 space-y-3">
                <div className="h-11 rounded-xl bg-[#F3F4F8] dark:bg-white/5 animate-pulse" />
                <div className="h-11 rounded-xl bg-[#F3F4F8] dark:bg-white/5 animate-pulse" />
              </div>
            ) : status?.linked && status.link ? (
              <div className="mt-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-600/30 bg-emerald-600/5 px-4 py-3">
                  <div>
                    <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Linked Device
                    </span>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                      {status.link.waPhoneMasked}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleUnlink}
                    disabled={unlinking}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CDD3E0] dark:border-white/10 px-3 py-1.5 font-mono text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50"
                  >
                    <Unlink className="h-3.5 w-3.5" />
                    <span>{unlinking ? "Unlinking..." : "Unlink"}</span>
                  </button>
                </div>

                <div className="divide-y divide-[#E3E6EE] dark:divide-white/10 rounded-xl border border-[#CDD3E0] dark:border-white/10">
                  <label className="flex items-center justify-between gap-4 px-4 py-3.5 cursor-pointer">
                    <div>
                      <p className="text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                        Sync WhatsApp chats to Wuuri sidebar
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                        Appear in Recent history on web so you can inspect code
                        in Wuuri Canvas.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={status.link.syncToWeb}
                      disabled={updatingPref}
                      onChange={(e) =>
                        handleTogglePreference("syncToWeb", e.target.checked)
                      }
                      className="h-4 w-4 accent-[#2836D8] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-4 px-4 py-3.5 cursor-pointer">
                    <div>
                      <p className="text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                        Reply with voice notes to voice messages
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                        When you send a WhatsApp voice note, Wuuri responds with
                        both text and spoken audio.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={status.link.voiceRepliesEnabled}
                      disabled={updatingPref}
                      onChange={(e) =>
                        handleTogglePreference(
                          "voiceRepliesEnabled",
                          e.target.checked
                        )
                      }
                      className="h-4 w-4 accent-[#2836D8] cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {pairingCode ? (
                  <div className="rounded-xl border border-[#2836D8]/35 dark:border-[#5B76FF]/35 bg-[#2836D8]/5 dark:bg-[#5B76FF]/10 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                          One-Time Pairing Command
                        </p>
                        <p className="mt-1 font-mono text-xl font-bold tracking-wider text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                          LINK {pairingCode.code}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {activeCountdown && (
                          <span className="font-mono text-xs text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                            Expires {activeCountdown}
                          </span>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard.writeText(
                              `LINK ${pairingCode.code}`
                            );
                            setCopiedCode(true);
                            toast.success("Pairing command copied");
                            setTimeout(() => setCopiedCode(false), 1800);
                          }}
                        >
                          {copiedCode ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{copiedCode ? "Copied" : "Copy"}</span>
                        </Button>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs text-[#4E5668] dark:text-[#D5D0C5]">
                      Send{" "}
                      <code className="font-mono font-semibold text-[#0F1420] dark:text-white">
                        LINK {pairingCode.code}
                      </code>{" "}
                      to{" "}
                      {status?.config.displayNumber
                        ? status.config.displayNumber
                        : "your configured Wuuri WhatsApp number"}{" "}
                      to complete pairing.
                    </p>
                    {cleanWaDigits && (
                      <a
                        href={`https://wa.me/${cleanWaDigits}?text=${encodeURIComponent(
                          `LINK ${pairingCode.code}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#2836D8] dark:text-[#5B76FF] underline underline-offset-2"
                      >
                        Open directly in WhatsApp
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#CDD3E0] dark:border-white/15 p-5">
                    <p className="text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      No WhatsApp device linked yet
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                      Generate a single-use 6-character pairing code and send it
                      from your phone to link WhatsApp directly to your Wuuri
                      account.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Button
                        type="button"
                        variant="accent"
                        onClick={handleGeneratePairingCode}
                        disabled={generatingCode}
                      >
                        <Link2 className="h-4 w-4" />
                        <span>
                          {generatingCode
                            ? "Generating..."
                            : "Generate Link Code"}
                        </span>
                      </Button>
                      {activeCountdown && (
                        <span className="font-mono text-xs text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                          Active code expires in {activeCountdown}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Meta Cloud API Readiness Panel */}
          <div className="lg:col-span-5 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6">
            <div className="flex items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Meta Cloud API Readiness
                </h3>
                <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  Direct Graph API v22.0 webhook verification.
                </p>
              </div>
              <span
                className={cn(
                  "rounded-lg px-2.5 py-1 text-[11px] font-semibold",
                  status?.config.ready
                    ? "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                    : "bg-[#2836D8]/10 text-[#2836D8] dark:text-[#5B76FF]"
                )}
              >
                {status?.config.ready ? "Live Ready" : "Awaiting Secrets"}
              </span>
            </div>

            <div className="mt-4">
              <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                Webhook Callback URL
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] px-3 py-2">
                <code className="truncate font-mono text-[11px] text-[#0F1420] dark:text-[#F4F6FA]">
                  {status?.webhookUrl || "/api/webhooks/whatsapp"}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    if (!status?.webhookUrl) return;
                    navigator.clipboard.writeText(status.webhookUrl);
                    setCopiedWebhook(true);
                    toast.success("Webhook URL copied");
                    setTimeout(() => setCopiedWebhook(false), 1800);
                  }}
                  aria-label="Copy Webhook URL"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F8] dark:hover:bg-white/10 cursor-pointer"
                >
                  {copiedWebhook ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="mt-4 divide-y divide-[#E3E6EE] dark:divide-white/10 rounded-xl border border-[#CDD3E0] dark:border-white/10">
              {readinessItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">{item.detail}</p>
                  </div>
                  <span
                    className={cn(
                      "text-[11px] font-semibold shrink-0",
                      item.ok
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-[#2836D8] dark:text-[#5B76FF]"
                    )}
                  >
                    {item.ok ? "Configured" : "Unset"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Pipeline Preview + Recent Activity */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6">
            <h4 className="font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              Test WhatsApp Pipeline
            </h4>
            <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              Run a real message through the WhatsApp handler and sync the
              thread straight to your Wuuri sidebar.
            </p>

            <form onSubmit={handleSimulateTurn} className="mt-4 space-y-3">
              <textarea
                rows={3}
                value={simPrompt}
                onChange={(e) => setSimPrompt(e.target.value)}
                placeholder="Type a message as if sent from WhatsApp..."
                className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E] p-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#7B8498] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="submit"
                  size="sm"
                  variant="accent"
                  disabled={simulating || !simPrompt.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{simulating ? "Running..." : "Send Preview Turn"}</span>
                </Button>
                <Link
                  to="/wuuri"
                  className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                >
                  Open Wuuri Threads
                </Link>
              </div>
            </form>

            {simResult && (
              <div className="mt-4 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-3.5 text-xs">
                <p className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {simResult.model} · {simResult.latencyMs} ms
                </p>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-[#1E2538] dark:text-[#E5E7EB]">
                  {simResult.reply}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6">
            <div className="flex items-center justify-between gap-2 border-b border-[#E3E6EE] dark:border-white/10 pb-3">
              <h4 className="font-display text-base font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Recent WhatsApp Webhook Events
              </h4>
              <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                {status?.recentEvents.length ?? 0} logged
              </span>
            </div>

            {!status || status.recentEvents.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#6B7280] dark:text-[#7B8498]">
                No WhatsApp events yet. Send a preview turn or message your
                configured WhatsApp number once secrets are set.
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E3E6EE] dark:border-white/10 text-[11px] font-semibold text-[#6B7280] dark:text-[#7B8498]">
                      <th className="py-2 pr-3">Sender</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3 text-right">Latency</th>
                      <th className="py-2 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E6EE] dark:divide-white/10">
                    {status.recentEvents.map((ev) => (
                      <tr
                        key={ev.messageId}
                        className="h-10 hover:bg-[#FFFFFF] dark:hover:bg-white/[0.02]"
                      >
                        <td className="py-2 pr-3 font-mono text-[11px] text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                          {ev.waPhoneMasked}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                          {ev.messageType}
                        </td>
                        <td className="py-2 pr-3">
                          <span
                            className={cn(
                              "text-[11px] font-semibold",
                              ev.status === "replied" || ev.status === "linked"
                                ? "text-emerald-700 dark:text-emerald-400"
                                : ev.status === "failed"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-[#2836D8] dark:text-[#5B76FF]"
                            )}
                          >
                            {ev.status}
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-right font-mono text-[11px] text-[#4E5668] dark:text-[#9CA5B8] tabular-nums">
                          {ev.latencyMs ? `${ev.latencyMs} ms` : "—"}
                        </td>
                        <td className="py-2 text-right font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                          {new Date(ev.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
