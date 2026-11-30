import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";

export interface PilotSubmissionResult {
  id: string;
  fullName: string;
  organization: string;
  email: string;
  focus: string;
  deployment: string;
  status: string;
  createdAt: string;
}

interface PilotRequestFormProps {
  defaultFocus?: string;
  onSuccess?: (record: PilotSubmissionResult) => void;
}

const FOCUS_OPTIONS = [
  "Wurie Token Factory (Developer API)",
  "Growth API Tier (5M tok/mo)",
  "Sovereign Dedicated Cluster",
  "WurieChat (Multilingual Assistant)",
  "WurieOps (Mining, Rail & Port)",
  "WurieMed (Clinical & Offline Edge)",
  "WurieTerra (Satellite & ESG)",
  "WurieTutor / WurieStudio",
  "Air-Gapped On-Premise Deployment",
];

const DEPLOYMENT_OPTIONS = [
  "Cloud Sovereign API",
  "Zero-Data-Retention VPC",
  "Air-Gapped On-Premise",
  "Android / Clinic Edge Pack",
];

export function PilotRequestForm({
  defaultFocus,
  onSuccess,
}: PilotRequestFormProps) {
  const { user, getFreshToken } = useAuth();
  const [fullName, setFullName] = React.useState(user?.displayName || "");
  const [organization, setOrganization] = React.useState("");
  const [email, setEmail] = React.useState(user?.email || "");
  const [focus, setFocus] = React.useState(
    defaultFocus && FOCUS_OPTIONS.some((opt) => opt.includes(defaultFocus))
      ? FOCUS_OPTIONS.find((opt) => opt.includes(defaultFocus)) ||
          FOCUS_OPTIONS[0]
      : FOCUS_OPTIONS[0]
  );
  const [deployment, setDeployment] = React.useState(DEPLOYMENT_OPTIONS[0]);
  const [notes, setNotes] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [submittedRecord, setSubmittedRecord] =
    React.useState<PilotSubmissionResult | null>(null);

  React.useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.displayName || "");
      setEmail((prev) => prev || user.email || "");
    }
  }, [user]);

  React.useEffect(() => {
    if (defaultFocus) {
      const matched = FOCUS_OPTIONS.find((opt) =>
        opt.toLowerCase().includes(defaultFocus.toLowerCase())
      );
      if (matched) setFocus(matched);
    }
  }, [defaultFocus]);

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = "Please enter your full name.";
    if (!organization.trim())
      nextErrors.organization = "Please enter your organization or ministry.";
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid work email address.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch("/api/pilot-requests", {
        method: "POST",
        headers,
        body: JSON.stringify({
          fullName: fullName.trim(),
          organization: organization.trim(),
          email: email.trim(),
          focus,
          deployment,
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to submit pilot request.");
      }

      setSubmittedRecord(data.request);
      toast.success(`Pilot request ${data.request.id} saved`, {
        description: `Routed to WurieAI Solutions Engineering for ${email.trim()}.`,
      });
      if (onSuccess) {
        onSuccess(data.request);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to submit pilot request.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRecord) {
    return (
      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
          <div>
            <p className="font-mono text-xs text-emerald-600 dark:text-emerald-400">
              Reference {submittedRecord.id} · {submittedRecord.status}
            </p>
            <h3 className="mt-1 text-base font-semibold text-zinc-950 dark:text-white">
              Pilot & API Brief Registered
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
              Thank you,{" "}
              <span className="font-medium text-zinc-950 dark:text-zinc-200">
                {submittedRecord.fullName}
              </span>
              . Your request for{" "}
              <span className="font-medium text-zinc-950 dark:text-zinc-200">
                {submittedRecord.focus}
              </span>{" "}
              ({submittedRecord.deployment}) is persisted in our engineering
              intake queue.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setSubmittedRecord(null);
                setNotes("");
              }}
            >
              Submit Another Request
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pilot-name"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Full Name
          </label>
          <input
            id="pilot-name"
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors({ ...errors, fullName: "" });
            }}
            placeholder="Mamadou Diallo"
            className="mt-1.5 w-full rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
          />
          {errors.fullName && (
            <p className="mt-1 text-xs text-rose-500">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="pilot-org"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Organization / Ministry
          </label>
          <input
            id="pilot-org"
            type="text"
            value={organization}
            onChange={(e) => {
              setOrganization(e.target.value);
              if (errors.organization)
                setErrors({ ...errors, organization: "" });
            }}
            placeholder="Meridian Logistics Corp"
            className="mt-1.5 w-full rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
          />
          {errors.organization && (
            <p className="mt-1 text-xs text-rose-500">{errors.organization}</p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="pilot-email"
          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
        >
          Work Email
        </label>
        <input
          id="pilot-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors({ ...errors, email: "" });
          }}
          placeholder="ops@meridian-logistics.com"
          className="mt-1.5 w-full rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none"
        />
        {errors.email && (
          <p className="mt-1 text-xs text-rose-500">{errors.email}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="pilot-focus"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Product or API Focus
          </label>
          <select
            id="pilot-focus"
            value={focus}
            onChange={(e) => setFocus(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-zinc-950 dark:text-white focus:border-amber-500 focus:outline-none"
          >
            {FOCUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="pilot-deployment"
            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
          >
            Deployment Mode
          </label>
          <select
            id="pilot-deployment"
            value={deployment}
            onChange={(e) => setDeployment(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-zinc-950 dark:text-white focus:border-amber-500 focus:outline-none"
          >
            {DEPLOYMENT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="pilot-notes"
          className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
        >
          Operational Requirements (Optional)
        </label>
        <textarea
          id="pilot-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Target languages, document volume, offline site requirements..."
          className="mt-1.5 w-full rounded-lg border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#09090B] px-3 py-2 text-sm text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
        />
      </div>

      <div className="pt-1">
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? "Registering Pilot Request..." : "Submit Pilot Request"}
        </Button>
      </div>
    </form>
  );
}
