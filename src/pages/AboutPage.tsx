import * as React from "react";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Compass,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  PilotRequestForm,
  type PilotSubmissionResult,
} from "@/src/components/PilotRequestForm";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface PublicPilotSummary {
  totalRequests: number;
  activeCount: number;
  byFocus: Array<{ focus: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
}

interface AdminPilotRecord extends PilotSubmissionResult {
  notes?: string;
  operatorNotes?: string;
  updatedAt?: string;
}

const PILOT_STATUS_OPTIONS = [
  "Queued",
  "Technical Scoping",
  "Active Pilot",
  "Deployed",
  "Archived",
];

export function AboutPage() {
  const { user, getFreshToken } = useAuth();
  const [summary, setSummary] = React.useState<PublicPilotSummary | null>(null);
  const [myRequests, setMyRequests] = React.useState<PilotSubmissionResult[]>(
    []
  );
  const [adminRequests, setAdminRequests] = React.useState<AdminPilotRecord[]>(
    []
  );
  const [isOperator, setIsOperator] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<string>("All");
  const [editingNotes, setEditingNotes] = React.useState<Record<string, string>>(
    {}
  );
  const [savingId, setSavingId] = React.useState<string | null>(null);

  const loadPilotState = React.useCallback(async () => {
    try {
      const token = user ? await getFreshToken() : null;
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch("/api/pilot-requests", { headers });
      if (res.ok) {
        const data = await res.json();
        if (data.summary) setSummary(data.summary);
        if (Array.isArray(data.myRequests)) setMyRequests(data.myRequests);
      }

      if (token) {
        const adminRes = await fetch("/api/admin/pilot-requests", { headers });
        if (adminRes.ok) {
          const adminData = await adminRes.json();
          setIsOperator(true);
          if (Array.isArray(adminData.requests)) {
            setAdminRequests(adminData.requests);
            const noteMap: Record<string, string> = {};
            for (const item of adminData.requests) {
              noteMap[item.id] = item.operatorNotes || "";
            }
            setEditingNotes(noteMap);
          }
        } else {
          setIsOperator(false);
          setAdminRequests([]);
        }
      } else {
        setIsOperator(false);
        setAdminRequests([]);
      }
    } catch {
      // ignore transient network errors
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    loadPilotState();
  }, [loadPilotState]);

  const handleNewPilot = (record: PilotSubmissionResult) => {
    if (user) {
      setMyRequests((prev) => [record, ...prev]);
    }
    loadPilotState();
  };

  const handleAdminUpdate = async (
    id: string,
    nextStatus: string,
    nextNotes: string
  ) => {
    setSavingId(id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/admin/pilot-requests/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: nextStatus,
          operatorNotes: nextNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to update pilot status.");
      }
      setAdminRequests((prev) =>
        prev.map((item) => (item.id === id ? data.request : item))
      );
      toast.success(`Pilot ${id} updated to ${nextStatus}`);
      loadPilotState();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update pilot record."
      );
    } finally {
      setSavingId(null);
    }
  };

  const visibleAdminRequests =
    statusFilter === "All"
      ? adminRequests
      : adminRequests.filter((r) => r.status === statusFilter);

  return (
    <div>
      <section className="border-b border-zinc-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="text-xs font-medium text-[#45148E] dark:text-violet-400">
                Company · WurieAI
              </p>
              <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-4xl">
                General intelligence built to stay clear, capable, and human
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                WurieAI brings together foundation model researchers, systems engineers, and domain specialists building full-spectrum AI—from Wuuri, our conversational assistant, to private APIs and air-gapped enterprise deployments.
              </p>
            </div>

            <div className="flex justify-start lg:col-span-4 lg:justify-end">
              <div className="relative overflow-hidden rounded-2xl border border-[#45148E]/20 dark:border-violet-400/25 bg-gradient-to-br from-white via-zinc-50 to-violet-50/60 dark:from-[#0E0D14] dark:via-[#0B0A10] dark:to-[#18102A] p-6 shadow-[0_18px_50px_-24px_rgba(69,20,142,0.45)]">
                <div className="flex items-center gap-5">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-[#45148E]/25 shadow-md">
                    <img
                      src="/assets/aistudio/FB_IMG_1795201146067__1__ea8bfb31.jpg"
                      alt="Official WurieAI Shield Crest"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center origin-[50%_59%] scale-[1.35]"
                    />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#45148E] dark:text-violet-400">
                      Official Crest
                    </p>
                    <p className="mt-1 font-display text-xl font-bold tracking-tight text-zinc-950 dark:text-white">
                      <span className="text-[#45148E] dark:text-violet-400">Wurie</span>AI
                    </p>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      WurieGroup Intelligence Division · Sovereign Neural Shield
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-[#050507]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-200 dark:bg-white/10 md:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white dark:bg-[#0A0A0C] p-6">
              <Compass className="h-5 w-5 text-[#45148E] dark:text-violet-400" />
              <h2 className="mt-4 text-base font-semibold text-zinc-950 dark:text-white">
                Sovereign by Design
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                Teams keep complete custody of their prompts, code, documents, and weights across cloud VPC or air-gapped infrastructure.
              </p>
            </div>

            <div className="bg-white dark:bg-[#0A0A0C] p-6">
              <BookOpen className="h-5 w-5 text-[#45148E] dark:text-violet-400" />
              <h2 className="mt-4 text-base font-semibold text-zinc-950 dark:text-white">
                Borderless Language Fluency
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                In partnership with linguists and community archives, we train models that understand global languages, regional dialects, and natural code-switching.
              </p>
            </div>

            <div className="bg-white dark:bg-[#0A0A0C] p-6">
              <Building2 className="h-5 w-5 text-emerald-500" />
              <h2 className="mt-4 text-base font-semibold text-zinc-950 dark:text-white">
                Real-World Reliability
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                Engineered to run consistently across high-throughput APIs, industrial edge environments, and intermittent field connectivity.
              </p>
            </div>

            <div className="bg-white dark:bg-[#0A0A0C] p-6">
              <Users className="h-5 w-5 text-emerald-500" />
              <h2 className="mt-4 text-base font-semibold text-zinc-950 dark:text-white">
                Open Benchmarks & Safety
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                We publish reproducible evaluations and partner with academic and clinical researchers to verify safety before deployment.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-zinc-200 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 rounded-2xl border border-zinc-200 dark:border-white/10 bg-gradient-to-br from-white via-zinc-50/70 to-violet-50/30 dark:from-[#0A0A0E] dark:via-[#09090D] dark:to-[#130D22] p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              <div className="relative w-full max-w-[300px]">
                <div className="relative overflow-hidden rounded-2xl border border-[#45148E]/25 dark:border-violet-400/25 bg-zinc-950 shadow-[0_24px_60px_-24px_rgba(69,20,142,0.55)]">
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    <img
                      src="/assets/aistudio/FB_IMG_1794265359780_654c77fb.jpg"
                      alt="Hassana Diallo — Founder & Chief Architect of WurieAI"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-zinc-950/95 px-4 py-3.5 text-white">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold tracking-tight">
                        Hassana Diallo
                      </p>
                      <p className="truncate text-[11px] text-zinc-400">
                        Founder · Chief Architect
                      </p>
                    </div>
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-white/20">
                      <img
                        src="/assets/aistudio/FB_IMG_1795201146067__1__ea8bfb31.jpg"
                        alt="WurieAI Crest"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-center origin-[50%_59%] scale-[1.34]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#45148E] dark:text-violet-400">
                  Founder &amp; Group Lineage
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                  Built under WurieGroup
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA] sm:text-base">
                  WurieAI was founded by{" "}
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    Hassana Diallo
                  </span>{" "}
                  and operates as the sovereign artificial intelligence research
                  and deployment division of{" "}
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    WurieGroup
                  </span>
                  —engineering frontier reasoning, multilingual speech, and
                  autonomous field agent systems alongside open dialect
                  preservation initiatives published with{" "}
                  <span className="font-mono text-xs text-zinc-900 dark:text-zinc-200">
                    Pullo-Africa-Protagonist
                  </span>
                  .
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-zinc-200 dark:border-white/10 pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Founder Desk
                  </p>
                  <a
                    href="mailto:hassana.diallo.wuuri@gmail.com"
                    className="mt-1 block font-mono text-xs text-zinc-950 dark:text-zinc-100 hover:text-[#45148E] dark:hover:text-violet-400 transition-colors"
                  >
                    hassana.diallo.wuuri@gmail.com
                  </a>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Research &amp; Engineering Lab
                  </p>
                  <a
                    href="mailto:lab@wurieai.com"
                    className="mt-1 block font-mono text-xs text-zinc-950 dark:text-zinc-100 hover:text-[#45148E] dark:hover:text-violet-400 transition-colors"
                  >
                    lab@wurieai.com
                  </a>
                </div>
              </div>

              {isOperator && (
                <div className="pt-1">
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#45148E] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#381076] transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Open Founder Command &amp; Dialect Dataset Console</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Direct Engineering Desk
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
                Request an Enterprise Pilot or API Access
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
                Share your target languages, document pipelines, or air-gapped
                site requirements. Submissions are privacy-scoped and reviewed
                directly by WurieAI solutions engineers.
              </p>

              <div className="mt-6 space-y-2.5 border-t border-zinc-200 dark:border-white/10 pt-5 text-xs text-zinc-600 dark:text-[#A1A1AA]">
                <p>
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    Research & Enterprise:
                  </span>{" "}
                  <span className="font-mono">lab@wurieai.com</span>
                </p>
                <p>
                  <span className="font-semibold text-zinc-950 dark:text-white">
                    API Endpoint:
                  </span>{" "}
                  <span className="font-mono">https://api.wurieai.com/v1</span>
                </p>
              </div>
            </div>

            {/* Anonymized Aggregate Pilot Demand */}
            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Anonymized Intake Pipeline
                </h3>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                  <Lock className="h-3 w-3" />
                  {summary ? `${summary.activeCount} active` : "Loading"}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                Customer names and briefs remain confidential. Aggregate
                engineering queue by vertical:
              </p>
              <div className="mt-3 divide-y divide-zinc-200 dark:divide-white/10">
                {(summary?.byFocus ?? []).slice(0, 4).map((item) => (
                  <div
                    key={item.focus}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <span className="truncate text-zinc-800 dark:text-zinc-200">
                      {item.focus}
                    </span>
                    <span className="font-mono text-[11px] text-violet-600 dark:text-violet-400 tabular-nums shrink-0">
                      {item.count} {item.count === 1 ? "brief" : "briefs"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Signed-in User's Own Pilot Submissions */}
            {user && myRequests.length > 0 && (
              <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Your Submitted Briefs
                </h3>
                <div className="mt-3 divide-y divide-zinc-200 dark:divide-white/10">
                  {myRequests.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-zinc-950 dark:text-white">
                          {item.focus}
                        </p>
                        <p className="truncate font-mono text-[11px] text-zinc-500 tabular-nums">
                          {item.id} · {item.deployment}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400 shrink-0">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6 sm:p-8 lg:col-span-7">
            <PilotRequestForm onSuccess={handleNewPilot} />
          </div>
        </div>

        {/* Authenticated Lab Operator Pilot Triage Desk */}
        {isOperator && (
          <div className="mt-12 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 dark:border-white/10 pb-4 sm:flex-row sm:items-center">
              <div>
                <p className="flex items-center gap-1.5 font-mono text-xs text-violet-600 dark:text-violet-400">
                  <ShieldCheck className="h-4 w-4" />
                  Authenticated Lab Operator Console
                </p>
                <h3 className="mt-1 text-lg font-semibold text-zinc-950 dark:text-white">
                  Enterprise Pilot Triage Desk
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {["All", ...PILOT_STATUS_OPTIONS].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      statusFilter === status
                        ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                        : "border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    )}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 divide-y divide-zinc-200 dark:divide-white/10">
              {visibleAdminRequests.length === 0 ? (
                <p className="py-6 text-xs text-zinc-500">
                  No pilot requests match the selected filter.
                </p>
              ) : (
                visibleAdminRequests.map((reqItem) => (
                  <div
                    key={reqItem.id}
                    className="grid grid-cols-1 gap-4 py-4 lg:grid-cols-12 lg:items-center"
                  >
                    <div className="lg:col-span-5">
                      <p className="font-mono text-xs text-violet-600 dark:text-violet-400 tabular-nums">
                        {reqItem.id} · {reqItem.deployment}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">
                        {reqItem.organization}
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {reqItem.fullName} · {reqItem.email} · {reqItem.focus}
                      </p>
                      {reqItem.notes && (
                        <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                          “{reqItem.notes}”
                        </p>
                      )}
                    </div>

                    <div className="lg:col-span-4">
                      <input
                        type="text"
                        value={editingNotes[reqItem.id] ?? ""}
                        onChange={(e) =>
                          setEditingNotes((prev) => ({
                            ...prev,
                            [reqItem.id]: e.target.value,
                          }))
                        }
                        placeholder="Internal scoping notes..."
                        aria-label={`Operator notes for ${reqItem.organization}`}
                        className="w-full rounded-lg border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#050507] px-3 py-2 text-xs text-zinc-950 dark:text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 lg:col-span-3 lg:justify-end">
                      <select
                        value={reqItem.status}
                        aria-label={`Status for ${reqItem.organization}`}
                        onChange={(e) =>
                          handleAdminUpdate(
                            reqItem.id,
                            e.target.value,
                            editingNotes[reqItem.id] ?? ""
                          )
                        }
                        disabled={savingId === reqItem.id}
                        className="rounded-lg border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#050507] px-2.5 py-2 text-xs text-zinc-950 dark:text-white focus:border-violet-500 focus:outline-none"
                      >
                        {PILOT_STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={savingId === reqItem.id}
                        onClick={() =>
                          handleAdminUpdate(
                            reqItem.id,
                            reqItem.status,
                            editingNotes[reqItem.id] ?? ""
                          )
                        }
                      >
                        {savingId === reqItem.id ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
