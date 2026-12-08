import * as React from "react";
import { ArrowRight } from "lucide-react";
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
    <div className="bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
                Company · WurieAI · Conakry
              </p>
              <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-5xl">
                Built by West African engineers for teams who want to own their tools.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-lg">
                Started under WurieGroup SAS in Conakry, WurieAI brings together speech researchers, software engineers, and linguists building Wuuri, Adlam and N&apos;Ko writing tools, and offline-ready clinic and port systems.
              </p>
            </div>

            <div className="flex justify-start lg:col-span-4 lg:justify-end">
              <div className="relative overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6">
                <div className="flex items-center gap-5">
                  <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-white ring-1 ring-[#CDD3E0] shadow-sm">
                    <img
                      src="/assets/aistudio/FB_IMG_1795201146067__1__ea8bfb31.jpg"
                      alt="Official WurieAI Shield Crest"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center origin-[50%_59%] scale-[1.35]"
                    />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold tracking-wide text-[#2836D8] dark:text-[#5B76FF]">
                      Official Crest
                    </p>
                    <p className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]">
                      wurie<span className="text-[#2836D8] dark:text-[#5B76FF]">.ai</span>
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280] dark:text-[#7B8498]">
                      WurieGroup SAS · Conakry
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#0D0F16]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#E3E6EE] dark:bg-white/10 md:grid-cols-2 lg:grid-cols-4">
            <div className="bg-white dark:bg-[#11131A] p-7">
              <span className="font-mono text-xs font-bold text-[#2836D8] dark:text-[#5B76FF]">01</span>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Private by Default
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                Clinics and companies keep control of their prompts, charts, and hosting on private cloud or local site servers.
              </p>
            </div>

            <div className="bg-white dark:bg-[#11131A] p-7">
              <span className="font-mono text-xs font-bold text-[#2836D8] dark:text-[#5B76FF]">02</span>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Real Spoken Speech
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                Working with linguists and community archives, we train software for real Guinean accents and mixed-language conversation.
              </p>
            </div>

            <div className="bg-white dark:bg-[#11131A] p-7">
              <span className="font-mono text-xs font-bold text-[#2836D8] dark:text-[#5B76FF]">03</span>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Built for Weak Signal
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                Compact page loads, local caching, and quantized offline models for sites where mobile data drops out.
              </p>
            </div>

            <div className="bg-white dark:bg-[#11131A] p-7">
              <span className="font-mono text-xs font-bold text-[#2836D8] dark:text-[#5B76FF]">04</span>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Open Benchmarks
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                We test live latency and accuracy openly alongside researchers and let users compare answers side by side.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#E3E6EE] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 flex justify-center lg:justify-start">
              <div className="relative w-full max-w-[300px]">
                <div className="relative overflow-hidden rounded-2xl border border-[#CDD3E0] dark:border-white/15 bg-[#0F1420]">
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    <img
                      src="/assets/aistudio/FB_IMG_1794265359780_654c77fb.jpg"
                      alt="Hassana Diallo, Founder of WurieAI"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#0F1420] px-4 py-3.5 text-[#F4F6FA]">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold tracking-tight">
                        Hassana Diallo
                      </p>
                      <p className="truncate text-[11px] text-[#9CA5B8]">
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
                <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  Founder &amp; Group Lineage
                </p>
                <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
                  Built under WurieGroup in Conakry
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] sm:text-base">
                  WurieAI was founded by{" "}
                  <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    Hassana Diallo
                  </span>{" "}
                  under{" "}
                  <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    WurieGroup SAS
                  </span>
                  . We build voice tools, document scanning, and Adlam/N&apos;Ko writing software alongside open language archives published with{" "}
                  <span className="font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                    Pullo-Africa-Protagonist
                  </span>
                  .
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#E3E6EE] dark:border-white/10 pt-5 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold text-[#6B7280] dark:text-[#7B8498]">
                    Founder Desk
                  </p>
                  <a
                    href="mailto:hassana.diallo.wuuri@gmail.com"
                    className="mt-1 block font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] hover:text-[#2836D8] dark:hover:text-[#5B76FF] transition-colors"
                  >
                    hassana.diallo.wuuri@gmail.com
                  </a>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-[#6B7280] dark:text-[#7B8498]">
                    Research &amp; Engineering Lab
                  </p>
                  <a
                    href="mailto:lab@wurieai.com"
                    className="mt-1 block font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] hover:text-[#2836D8] dark:hover:text-[#5B76FF] transition-colors"
                  >
                    lab@wurieai.com
                  </a>
                </div>
              </div>

              {isOperator && (
                <div className="pt-1">
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2836D8] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#1F2BB8] transition-colors"
                  >
                    <span>Open Founder Desk &amp; Dataset Console</span>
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
              <p className="text-xs font-medium text-[#6B7280] dark:text-[#7B8498]">
                Direct Inquiries
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-3xl">
                Request Private Hosting or API Access
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                Share your languages, document needs, or on-premise requirements. Inquiries go directly to WurieAI engineers.
              </p>

              <div className="mt-6 space-y-2.5 border-t border-[#E3E6EE] dark:border-white/10 pt-5 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                <p>
                  <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    Email:
                  </span>{" "}
                  <span className="font-mono">lab@wurieai.com</span>
                </p>
                <p>
                  <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    API Endpoint:
                  </span>{" "}
                  <span className="font-mono">https://api.wurieai.com/v1</span>
                </p>
              </div>
            </div>

            {/* Anonymized Aggregate Pilot Demand */}
            <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                  Intake Queue
                </h3>
                <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                  {summary ? `${summary.activeCount} active` : "Loading"}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#6B7280] dark:text-[#7B8498]">
                Organization names stay confidential. Current engineering queue by sector:
              </p>
              <div className="mt-3 divide-y divide-[#E3E6EE] dark:divide-white/10">
                {(summary?.byFocus ?? []).slice(0, 4).map((item) => (
                  <div
                    key={item.focus}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <span className="truncate text-[#0F1420] dark:text-[#F4F6FA]">
                      {item.focus}
                    </span>
                    <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF] tabular-nums shrink-0">
                      {item.count} {item.count === 1 ? "brief" : "briefs"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {user && myRequests.length > 0 && (
              <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5">
                <h3 className="text-xs font-semibold text-[#6B7280] dark:text-[#7B8498]">
                  Your Submitted Briefs
                </h3>
                <div className="mt-3 divide-y divide-[#E3E6EE] dark:divide-white/10">
                  {myRequests.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                          {item.focus}
                        </p>
                        <p className="truncate font-mono text-[11px] text-[#6B7280] tabular-nums">
                          {item.id} · {item.deployment}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF] shrink-0">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8 lg:col-span-7">
            <PilotRequestForm onSuccess={handleNewPilot} />
          </div>
        </div>

        {isOperator && (
          <div className="mt-12 rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  Operator Desk
                </p>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                  Pilot Triage Queue
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {["All", ...PILOT_STATUS_OPTIONS].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      statusFilter === status
                        ? "bg-[#0F1420] text-white dark:bg-[#F4F6FA] dark:text-[#0F1420]"
                        : "border border-[#CDD3E0] dark:border-white/10 text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                    )}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 divide-y divide-[#E3E6EE] dark:divide-white/10">
              {visibleAdminRequests.length === 0 ? (
                <p className="py-6 text-xs text-[#6B7280]">
                  No requests match the selected filter.
                </p>
              ) : (
                visibleAdminRequests.map((reqItem) => (
                  <div
                    key={reqItem.id}
                    className="grid grid-cols-1 gap-4 py-4 lg:grid-cols-12 lg:items-center"
                  >
                    <div className="lg:col-span-5">
                      <p className="font-mono text-xs text-[#2836D8] dark:text-[#5B76FF] tabular-nums">
                        {reqItem.id} · {reqItem.deployment}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        {reqItem.organization}
                      </p>
                      <p className="text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                        {reqItem.fullName} · {reqItem.email} · {reqItem.focus}
                      </p>
                      {reqItem.notes && (
                        <p className="mt-1.5 text-xs text-[#6B7280] dark:text-[#7B8498]">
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
                        className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#0D0F16] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#7B8498] focus:border-[#2836D8] focus:outline-none"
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
                        className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#0D0F16] px-2.5 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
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
