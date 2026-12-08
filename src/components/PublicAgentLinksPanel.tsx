import * as React from "react";
import { Check, Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import type { KnowledgeBaseRecord } from "@/src/components/KnowledgeBasePanel";
import { cn } from "@/src/lib/utils";

interface WorkflowOption {
  id: string;
  name: string;
  enabled: boolean;
}

export interface PublicAgentLinkRecord {
  id: string;
  workflowId: string;
  slug: string;
  title: string;
  welcomeMessage: string;
  allowedLanguages: string[];
  accentColor: string;
  knowledgeBaseId: string | null;
  enabled: boolean;
  totalRuns: number;
  workflowName: string;
  workflowEnabled: boolean;
}

interface PublicAgentLinksPanelProps {
  workflows: WorkflowOption[];
}

export function PublicAgentLinksPanel({
  workflows,
}: PublicAgentLinksPanelProps) {
  const { user, getFreshToken } = useAuth();
  const [links, setLinks] = React.useState<PublicAgentLinkRecord[]>([]);
  const [kbs, setKbs] = React.useState<KnowledgeBaseRecord[]>([]);
  const [workflowId, setWorkflowId] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [welcomeMessage, setWelcomeMessage] = React.useState(
    "Ask our intake desk in English, French, Pular, Susu, or Maninka."
  );
  const [accentColor, setAccentColor] = React.useState("#2836D8");
  const [kbId, setKbId] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (!user) {
      setLinks([]);
      setKbs([]);
      return;
    }
    try {
      const token = await getFreshToken();
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };
      const [linksRes, kbsRes] = await Promise.all([
        fetch("/api/agents/public-links", { headers }),
        fetch("/api/knowledge-bases", { headers }),
      ]);
      if (linksRes.ok) {
        const d = await linksRes.json();
        if (Array.isArray(d.links)) setLinks(d.links);
      }
      if (kbsRes.ok) {
        const k = await kbsRes.json();
        if (Array.isArray(k.knowledgeBases)) setKbs(k.knowledgeBases);
      }
    } catch {
      // ignore transient errors
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  React.useEffect(() => {
    if (!workflowId && workflows.length > 0) {
      setWorkflowId(workflows[0].id);
      if (!title) setTitle(workflows[0].name);
    }
  }, [workflows, workflowId, title]);

  if (!user) return null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workflowId || saving) return;
    setSaving(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/agents/public-links", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          workflowId,
          title: title.trim(),
          welcomeMessage: welcomeMessage.trim(),
          accentColor,
          knowledgeBaseId: kbId || null,
          enabled: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to publish link.");
      toast.success("Public agent link & embed widget published");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to publish.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLink = async (id: string) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/agents/public-links/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Delete failed");
      setLinks((prev) => prev.filter((l) => l.id !== id));
      toast.success("Public link removed");
    } catch {
      toast.error("Unable to delete public link.");
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://wurieai.com";

  return (
    <div className="mt-8 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
            Shareable Public Agents &amp; Embeddable Widget
          </p>
          <h3 className="mt-1.5 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
            Publish Workflows as Branded Intake Pages &amp; Iframes
          </h3>
          <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            Share a public URL or embed an iframe widget on any portal. Rate
            limited per IP and slug, with webhook secrets never exposed publicly.
          </p>
        </div>
      </div>

      {workflows.length === 0 ? (
        <p className="mt-5 text-xs text-[#6B7280] dark:text-[#7B8498]">
          Create at least one Agent Workflow above first, then publish it here
          as a shareable public link or embeddable widget.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handlePublish}
            className="space-y-4 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 lg:col-span-5"
          >
            <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              Configure Public Link
            </h4>

            <div>
              <label
                htmlFor="pub-wf"
                className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Target Workflow
              </label>
              <select
                id="pub-wf"
                value={workflowId}
                onChange={(e) => setWorkflowId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
              >
                {workflows.map((wf) => (
                  <option key={wf.id} value={wf.id}>
                    {wf.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label
                  htmlFor="pub-title"
                  className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                >
                  Public Assistant Title
                </label>
                <input
                  id="pub-title"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Conakry Logistics Intake"
                  className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="pub-color"
                  className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                >
                  Brand Color
                </label>
                <input
                  id="pub-color"
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] p-1 cursor-pointer"
                />
              </div>
            </div>

            {kbs.length > 0 && (
              <div>
                <label
                  htmlFor="pub-kb"
                  className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                >
                  Ground Answers with Knowledge Base (optional)
                </label>
                <select
                  id="pub-kb"
                  value={kbId}
                  onChange={(e) => setKbId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                >
                  <option value="">None</option>
                  {kbs.map((kb) => (
                    <option key={kb.id} value={kb.id}>
                      {kb.name} ({kb.docCount} docs)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label
                htmlFor="pub-welcome"
                className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Welcome Prompt
              </label>
              <textarea
                id="pub-welcome"
                rows={2}
                required
                minLength={4}
                maxLength={300}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
              />
            </div>

            <Button type="submit" size="sm" disabled={saving}>
              <Plus className="h-3.5 w-3.5" />
              <span>{saving ? "Publishing..." : "Publish Public Link"}</span>
            </Button>
          </form>

          <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 lg:col-span-7">
            <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              Published Agent Endpoints ({links.length})
            </h4>

            {links.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B7280] dark:text-[#7B8498]">
                Publish a workflow on the left to generate a live public URL and
                sandboxed iframe embed snippet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {links.map((link) => {
                  const shareUrl = `${origin}/a/${link.slug}`;
                  const iframeCode = `<iframe src="${shareUrl}?embed=1" title="${link.title}" width="100%" height="580" style="border:1px solid #CDD3E0;border-radius:16px;"></iframe>`;
                  return (
                    <div
                      key={link.id}
                      className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                            {link.title}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                            {link.workflowName} · {link.totalRuns} public runs
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={`/a/${link.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] px-2.5 text-[11px] font-medium text-[#2836D8] dark:text-[#5B76FF]"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>Open</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleDeleteLink(link.id)}
                            aria-label={`Unpublish ${link.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CDD3E0] dark:border-white/10 text-[#6B7280] hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#090A0E] px-3 py-1.5 font-mono text-[11px] text-[#0F1420] dark:text-[#E5E7EB]">
                        <span className="truncate">{shareUrl}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(shareUrl);
                            setCopiedId(`url-${link.id}`);
                            toast.success("Public agent URL copied");
                            setTimeout(() => setCopiedId(null), 1600);
                          }}
                          className="shrink-0 text-[#2836D8] dark:text-[#5B76FF] cursor-pointer"
                        >
                          {copiedId === `url-${link.id}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                            Embed Snippet (Safe Iframe)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(iframeCode);
                              setCopiedId(`embed-${link.id}`);
                              toast.success("Iframe snippet copied");
                              setTimeout(() => setCopiedId(null), 1600);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 text-[11px] font-medium text-[#2836D8] dark:text-[#5B76FF] cursor-pointer"
                            )}
                          >
                            {copiedId === `embed-${link.id}` ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy Embed</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="mt-1 overflow-x-auto rounded-lg bg-[#0F1420] p-2.5 font-mono text-[10px] text-[#E5E7EB]">
                          <code>{iframeCode}</code>
                        </pre>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
