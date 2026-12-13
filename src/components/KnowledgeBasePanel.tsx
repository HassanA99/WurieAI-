import * as React from "react";
import {
  Check,
  FileText,
  LogIn,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

export interface KnowledgeDocumentSummary {
  id: string;
  kbId: string;
  title: string;
  mimeType: string;
  charCount: number;
  chunkCount: number;
  createdAt: string;
}

export interface KnowledgeBaseRecord {
  id: string;
  name: string;
  description: string;
  docCount: number;
  createdAt: string;
  updatedAt: string;
  documents: KnowledgeDocumentSummary[];
}

interface KnowledgeBasePanelProps {
  selectedKbId?: string | null;
  onSelectKb?: (kbId: string | null) => void;
  onLoaded?: (kbs: KnowledgeBaseRecord[]) => void;
}

export function KnowledgeBasePanel({
  selectedKbId,
  onSelectKb,
  onLoaded,
}: KnowledgeBasePanelProps) {
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [kbs, setKbs] = React.useState<KnowledgeBaseRecord[]>([]);
  const [loading, setLoading] = React.useState(false);

  const [newName, setNewName] = React.useState("");
  const [newDesc, setNewDesc] = React.useState("");
  const [creatingKb, setCreatingKb] = React.useState(false);

  const [activeKbId, setActiveKbId] = React.useState<string>("");
  const [docTitle, setDocTitle] = React.useState("");
  const [docText, setDocText] = React.useState("");
  const [docFile, setDocFile] = React.useState<{
    name: string;
    mimeType: string;
    base64Data: string;
    sizeBytes: number;
  } | null>(null);
  const [uploadingDoc, setUploadingDoc] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const fetchKnowledgeBases = React.useCallback(async () => {
    if (!user) {
      setKbs([]);
      onLoaded?.([]);
      return;
    }
    setLoading(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/knowledge-bases", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.knowledgeBases)) {
        const list = data.knowledgeBases as KnowledgeBaseRecord[];
        setKbs(list);
        onLoaded?.(list);
        setActiveKbId((prev) =>
          prev && list.some((k) => k.id === prev) ? prev : list[0]?.id || ""
        );
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [user, getFreshToken, onLoaded]);

  React.useEffect(() => {
    void fetchKnowledgeBases();
  }, [fetchKnowledgeBases]);

  const handleCreateKb = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || creatingKb) return;
    if (newName.trim().length < 2) {
      toast.error("Enter a knowledge base name (at least 2 characters).");
      return;
    }
    setCreatingKb(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/knowledge-bases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create knowledge base.");
      const created = data.knowledgeBase as KnowledgeBaseRecord;
      setKbs((prev) => [created, ...prev]);
      setActiveKbId(created.id);
      onSelectKb?.(created.id);
      setNewName("");
      setNewDesc("");
      toast.success("Knowledge base created");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create knowledge base"
      );
    } finally {
      setCreatingKb(false);
    }
  };

  const handleDeleteKb = async (kbId: string) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/knowledge-bases/${kbId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Delete failed");
      setKbs((prev) => prev.filter((k) => k.id !== kbId));
      if (selectedKbId === kbId) onSelectKb?.(null);
      if (activeKbId === kbId) setActiveKbId("");
      toast.success("Knowledge base deleted");
    } catch {
      toast.error("Unable to delete knowledge base.");
    }
  };

  const handleSelectFile = (file: File) => {
    if (file.size > 6 * 1024 * 1024) {
      toast.error("File exceeds 6 MB upload limit.");
      return;
    }
    const mimeType = file.type || "application/octet-stream";
    const isText =
      mimeType.startsWith("text/") ||
      /\.(txt|md|csv|json)$/i.test(file.name);
    if (isText) {
      const reader = new FileReader();
      reader.onload = () => {
        setDocFile(null);
        if (!docTitle.trim()) setDocTitle(file.name);
        setDocText(String(reader.result || "").slice(0, 150_000));
        toast.success(`Loaded ${file.name}`);
      };
      reader.readAsText(file);
      return;
    }

    const isSupported =
      mimeType.startsWith("image/") || mimeType === "application/pdf";
    if (!isSupported) {
      toast.error("Supported files: PDF, PNG, JPG, WebP, TXT, MD, CSV, JSON.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const idx = dataUrl.indexOf(",");
      const base64Data = idx !== -1 ? dataUrl.slice(idx + 1) : dataUrl;
      setDocFile({
        name: file.name,
        mimeType,
        base64Data,
        sizeBytes: file.size,
      });
      if (!docTitle.trim()) setDocTitle(file.name);
      toast.success(`Prepared ${file.name} for indexing`);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeKbId || uploadingDoc) return;
    if (!docText.trim() && !docFile) {
      toast.error("Paste document text or upload a file to index.");
      return;
    }
    setUploadingDoc(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/knowledge-bases/${activeKbId}/documents`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: docTitle.trim() || docFile?.name || "Operational Reference",
          text: docText.trim(),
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
      if (!res.ok) throw new Error(data.error || "Document indexing failed.");
      setDocTitle("");
      setDocText("");
      setDocFile(null);
      toast.success(
        `Indexed "${data.document.title}" (${data.document.chunkCount} chunks)`
      );
      await fetchKnowledgeBases();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to index document"
      );
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDoc = async (kbId: string, docId: string) => {
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch(`/api/knowledge-bases/${kbId}/documents/${docId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Document removed from index");
      await fetchKnowledgeBases();
    } catch {
      toast.error("Unable to delete document.");
    }
  };

  if (!user) {
    return (
      <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-8 text-center">
        <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
          Workspace Knowledge Bases · Private RAG
        </p>
        <h3 className="mt-2 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
          Sign in to build isolated document collections
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
          Index SOP manuals, customs tariffs, clinical guidelines, and contracts
          in Cloud SQL. Passages are scoped strictly to your workspace and
          ground answers in Wuuri Chat and Work Agents.
        </p>
        <Button
          type="button"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="mt-5"
        >
          <LogIn className="h-4 w-4" />
          <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
        </Button>
      </div>
    );
  }

  const activeKb = kbs.find((k) => k.id === activeKbId) || kbs[0] || null;

  return (
    <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
            Workspace Knowledge Bases · Scoped Retrieval
          </p>
          <h3 className="mt-1.5 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
            Upload SOPs, Tariffs &amp; Manuals for Grounded Answers
          </h3>
          <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            Documents are chunked and stored strictly under your user ID. Select
            a collection inside Wuuri Chat or link it to a Work Agent.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void fetchKnowledgeBases()}
          disabled={loading}
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", loading && "animate-spin")}
          />
          <span>Refresh</span>
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Create & List Knowledge Bases */}
        <div className="space-y-5 lg:col-span-5">
          <form
            onSubmit={handleCreateKb}
            className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 space-y-3"
          >
            <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              01. Create Collection
            </h4>
            <div>
              <label
                htmlFor="kb-name"
                className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Collection Name
              </label>
              <input
                id="kb-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Standard Operating Procedures 2027"
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="kb-desc"
                className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Scope Notes (optional)
              </label>
              <input
                id="kb-desc"
                type="text"
                maxLength={300}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Tariff classifications, inspection rules, HSE checklists"
                className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              disabled={creatingKb}
              className="w-full sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{creatingKb ? "Creating..." : "Create Knowledge Base"}</span>
            </Button>
          </form>

          <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5">
            <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              Your Collections ({kbs.length})
            </h4>
            {kbs.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B7280] dark:text-[#7B8498]">
                No knowledge bases yet. Create one above to index your first SOP
                or manual.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {kbs.map((kb) => {
                  const isActive = activeKb?.id === kb.id;
                  const isSelected = selectedKbId === kb.id;
                  return (
                    <div
                      key={kb.id}
                      onClick={() => setActiveKbId(kb.id)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border p-3 cursor-pointer transition-colors",
                        isActive
                          ? "border-[#2836D8]/60 dark:border-[#5B76FF]/60 bg-[#2836D8]/[0.04] dark:bg-[#5B76FF]/[0.08]"
                          : "border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A]"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                          {kb.name}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                          {kb.docCount} {kb.docCount === 1 ? "doc" : "docs"} ·{" "}
                          {kb.documents.reduce((acc, d) => acc + d.chunkCount, 0)}{" "}
                          chunks
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {onSelectKb && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectKb(isSelected ? null : kb.id);
                            }}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium cursor-pointer",
                              isSelected
                                ? "border-[#2836D8] bg-[#2836D8] text-white"
                                : "border-[#CDD3E0] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8]"
                            )}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                            <span>{isSelected ? "Active" : "Use"}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteKb(kb.id);
                          }}
                          aria-label={`Delete ${kb.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CDD3E0] dark:border-white/10 text-[#6B7280] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Upload Documents + Inspect Indexed Docs */}
        <div className="space-y-5 lg:col-span-7">
          {!activeKb ? (
            <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-8 text-center text-xs text-[#6B7280] dark:text-[#7B8498]">
              Create or select a Knowledge Base on the left to upload manuals,
              PDFs, or text notes.
            </div>
          ) : (
            <>
              <form
                onSubmit={handleUploadDocument}
                className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    02. Index Document into &ldquo;{activeKb.name}&rdquo;
                  </h4>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.csv,.json,.pdf,image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleSelectFile(f);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload File (PDF / Text / Scan)</span>
                  </Button>
                </div>

                {docFile && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2836D8]/30 bg-[#2836D8]/5 px-3 py-2 text-xs">
                    <span className="truncate font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      {docFile.name} ({Math.max(1, Math.round(docFile.sizeBytes / 1024))} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setDocFile(null)}
                      className="text-xs text-rose-600 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="kb-doc-title"
                    className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                  >
                    Document Title
                  </label>
                  <input
                    id="kb-doc-title"
                    type="text"
                    maxLength={120}
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="e.g., Port Clearance Tariff Schedule 2027"
                    className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="kb-doc-text"
                    className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
                  >
                    Document Content {docFile ? "(optional extra notes)" : "(paste SOP, spec, or policy text)"}
                  </label>
                  <textarea
                    id="kb-doc-text"
                    rows={5}
                    value={docText}
                    onChange={(e) => setDocText(e.target.value)}
                    placeholder="Paste text here or upload a TXT, MD, CSV, JSON, PDF, or scan above..."
                    className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-3 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  size="sm"
                  variant="accent"
                  disabled={uploadingDoc || (!docText.trim() && !docFile)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {uploadingDoc
                      ? "Chunking & Indexing..."
                      : "Chunk & Index Document"}
                  </span>
                </Button>
              </form>

              <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] p-5">
                <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                  Indexed Documents ({activeKb.documents.length})
                </h4>
                {activeKb.documents.length === 0 ? (
                  <p className="mt-3 text-xs text-[#6B7280] dark:text-[#7B8498]">
                    No documents indexed in this collection yet.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-[#E3E6EE] dark:divide-white/10">
                    {activeKb.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="h-4 w-4 shrink-0 text-[#2836D8] dark:text-[#5B76FF]" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                              {doc.title}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                              {doc.mimeType} · {doc.chunkCount} chunks ·{" "}
                              {doc.charCount.toLocaleString()} chars
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDeleteDoc(activeKb.id, doc.id)
                          }
                          aria-label={`Remove ${doc.title}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#CDD3E0] dark:border-white/10 text-[#6B7280] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
