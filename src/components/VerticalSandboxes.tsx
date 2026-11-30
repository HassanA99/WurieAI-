import * as React from "react";
import {
  AlertCircle,
  Check,
  CheckSquare,
  Copy,
  HeartPulse,
  Mic,
  Pickaxe,
  Play,
  ShieldAlert,
  Square,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

export type SandboxId = "wurieops" | "wuriemed";

interface VerticalSandboxesProps {
  activeSandbox: SandboxId;
  onSelectSandbox: (id: SandboxId) => void;
}

const OPS_PRESETS = [
  {
    id: "haul-truck",
    label: "Haul Truck Pre-Shift Check",
    mode: "HSE Safety Checklist",
    text: `SHIFT HANDOVER — PIT SECTOR NORTH-4 | ASSET: KOMATSU HD785 (#HT-408)
Engine hours: 18,410 h | Operator voice note (FR/Pular):
"Fuite hydraulique légère au niveau du raccord B du circuit de benne. Pression mesurée à 185 bar (normale 210 bar). Pneu arrière droit usure à 85%. Freins de service OK mais alarme température essieu déclenchée à 112°C en montée rampe 3."
Action demandée: Vérifier consignation LOTO et autorisation de roulage.`,
  },
  {
    id: "berth-manifest",
    label: "Berth 3 Trilingual Manifest",
    mode: "Customs Clearance Audit",
    text: `MARITIME TERMINAL BERTH 3 — MANIFESTE / 货物舱单
Vessel: MV AURORA BULK (IMO 9741205) | Consignee: Meridian Port Ops
Item A: 24x Heavy Conveyor Rollers (输送机托辊) | HS Code: 8431.39.00 | Gross: 9,200 kg | CIF: 64,500 USD
Item B: 8x Diesel Particulate Filters | HS Code: 8421.39.85 | Gross: 1,140 kg | Missing Certificate of Origin
Customs Flag: Hold Item B pending compliance document.`,
  },
  {
    id: "conveyor-loto",
    label: "Conveyor Drive LOTO Alert",
    mode: "HSE Safety Checklist",
    text: `CONVEYOR CORRIDOR B4 — BELT SPLICE & MOTOR VIBRATION LOG
Drive motor M2 vibration RMS: 11.4 mm/s (trip threshold 8.0 mm/s). Guard panel #G4 unlatched during night shift inspection. Conveyor belt tracking drift +45 mm left near idler station 12. Recommend immediate Lockout-Tagout before splice repair.`,
  },
];

const MED_PRESETS = [
  {
    id: "pediatric-fever",
    label: "Malaria & Fever Triage (FR/Pular)",
    outputLang: "French",
    text: `Consultation triage clinique — Patient M.B., 7 ans, poids 22 kg.
Symptômes rapportés en Pular & Français : "Ɓiɗɗo oo ina jogii nguleeki gila balɗe ɗiɗi, omo tuuta hannde subaka." Fièvre persistante 39.4°C depuis 48h, deux épisodes de vomissements ce matin, fatigue marquée, pas de convulsions ni raideur de nuque.
Constantes: Temp 39.4°C, FC 118 bpm, FR 26/min, SpO2 97%, TDR Paludisme (RDT): POSITIF (+). Hydratation modérée.`,
  },
  {
    id: "maternal-bp",
    label: "Maternal Hypertension Screen",
    outputLang: "Bilingual (French + English)",
    text: `Antenatal clinic visit — Patient F.K., 29 years old, 32 weeks gestation (G2P1).
Chief complaint: Intermittent frontal headache and mild pedal edema over 3 days. Fetal movements normal.
Vitals: BP 148/94 mmHg (repeat 146/92 mmHg after 15 min rest), HR 86 bpm, Temp 36.8°C, Urine dipstick protein: +1. Evaluate pre-eclampsia escalation protocol.`,
  },
  {
    id: "respiratory",
    label: "Acute Respiratory Triage",
    outputLang: "English",
    text: `Outpatient respiratory encounter — Patient A.S., 54-year-old site technician.
History: 5 days productive cough, low-grade fever 37.9°C, mild exertional dyspnea. Non-smoker, no TB contact reported.
Vitals: SpO2 93% on room air, RR 24/min, HR 96 bpm, BP 128/80 mmHg. Crackles heard at right lower base.`,
  },
];

export function VerticalSandboxes({
  activeSandbox,
  onSelectSandbox,
}: VerticalSandboxesProps) {
  const { getFreshToken } = useAuth();

  // WurieOps State
  const [opsPresetId, setOpsPresetId] = React.useState(OPS_PRESETS[0].id);
  const [opsMode, setOpsMode] = React.useState(OPS_PRESETS[0].mode);
  const [opsInput, setOpsInput] = React.useState(OPS_PRESETS[0].text);
  const [opsResult, setOpsResult] = React.useState<Record<string, unknown> | null>(
    null
  );
  const [opsLatency, setOpsLatency] = React.useState<number | null>(null);
  const [opsLoading, setOpsLoading] = React.useState(false);
  const [opsError, setOpsError] = React.useState<string | null>(null);
  const [opsChecked, setOpsChecked] = React.useState<Record<number, boolean>>({});
  const [opsShowRaw, setOpsShowRaw] = React.useState(false);

  // WurieMed State
  const [medPresetId, setMedPresetId] = React.useState(MED_PRESETS[0].id);
  const [medLang, setMedLang] = React.useState(MED_PRESETS[0].outputLang);
  const [medInput, setMedInput] = React.useState(MED_PRESETS[0].text);
  const [medResult, setMedResult] = React.useState<Record<string, unknown> | null>(
    null
  );
  const [medLatency, setMedLatency] = React.useState<number | null>(null);
  const [medLoading, setMedLoading] = React.useState(false);
  const [medError, setMedError] = React.useState<string | null>(null);
  const [medShowRaw, setMedShowRaw] = React.useState(false);
  const [isSpeakingSoap, setIsSpeakingSoap] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  // Shared Voice Dictation State
  const [recordingFor, setRecordingFor] = React.useState<SandboxId | null>(null);
  const [transcribingFor, setTranscribingFor] = React.useState<SandboxId | null>(
    null
  );
  const recorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);

  React.useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const handleToggleVoiceInput = async (target: SandboxId) => {
    if (recordingFor === target) {
      setRecordingFor(null);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone recording is unavailable in this browser.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        if (blob.size < 200) return;

        setTranscribingFor(target);
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const dataUrl = String(reader.result || "");
            const base64Audio = dataUrl.split(",")[1] || "";
            const token = await getFreshToken();
            const headers: Record<string, string> = {
              "Content-Type": "application/json",
            };
            if (token) headers.Authorization = `Bearer ${token}`;

            const res = await fetch("/api/v1/audio/transcriptions", {
              method: "POST",
              headers,
              body: JSON.stringify({
                base64Audio,
                mimeType: blob.type || "audio/webm",
              }),
            });
            const payload = await res.json();
            if (!res.ok) {
              throw new Error(payload.error || "Transcription failed.");
            }
            if (payload.text) {
              if (target === "wurieops") {
                setOpsInput((prev) =>
                  prev ? `${prev}\n${payload.text}` : payload.text
                );
              } else {
                setMedInput((prev) =>
                  prev ? `${prev}\n${payload.text}` : payload.text
                );
              }
              toast.success(`Voice transcribed in ${payload.latencyMs} ms`);
            }
          } catch (err) {
            toast.error(
              err instanceof Error ? err.message : "Voice transcription failed."
            );
          } finally {
            setTranscribingFor(null);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecordingFor(target);
    } catch {
      toast.error("Microphone permission not granted.");
    }
  };

  const handleRunOps = async () => {
    if (!opsInput.trim() || opsLoading) return;
    setOpsLoading(true);
    setOpsError(null);
    setOpsChecked({});

    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const schemaHint = `WurieOps ${opsMode}. Return JSON with keys:
- "summary" (string)
- "overall_risk" ("CRITICAL" | "WARNING" | "NOMINAL")
- "asset_or_vessel" (string)
- "checklist_items" (array of { "step": string, "priority": "CRITICAL" | "HIGH" | "STANDARD", "system": string })
- "compliance_flags" (array of strings)
- "recommended_dispatch" (string)`;

      const res = await fetch("/api/v1/documents/extract", {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: `WurieOps: ${opsMode}`,
          rawText: opsInput,
          documentHint: schemaHint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "WurieOps extraction failed.");
      }

      setOpsResult(data.extractedJson);
      setOpsLatency(data.latencyMs);
      toast.success(`WurieOps checklist generated (${data.latencyMs} ms)`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to run WurieOps.";
      setOpsError(msg);
      toast.error(msg);
    } finally {
      setOpsLoading(false);
    }
  };

  const handleRunMed = async () => {
    if (!medInput.trim() || medLoading) return;
    setMedLoading(true);
    setMedError(null);

    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const schemaHint = `WurieMed Clinical Triage & SOAP Scribe. Output language: ${medLang}.
Return JSON with keys:
- "triage_acuity" ("EMERGENCY" | "URGENT" | "ROUTINE")
- "patient_summary" (string)
- "vitals" (object of key-value pairs)
- "soap": { "subjective": string, "objective": string, "assessment": string, "plan": string }
- "red_flags" (array of strings)
- "clinician_signoff_required": true`;

      const res = await fetch("/api/v1/documents/extract", {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: `WurieMed SOAP (${medLang})`,
          rawText: medInput,
          documentHint: schemaHint,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "WurieMed SOAP generation failed.");
      }

      setMedResult(data.extractedJson);
      setMedLatency(data.latencyMs);
      toast.success(`Clinical SOAP note structured (${data.latencyMs} ms)`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to generate SOAP note.";
      setMedError(msg);
      toast.error(msg);
    } finally {
      setMedLoading(false);
    }
  };

  const handleListenSoap = async () => {
    if (isSpeakingSoap) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setIsSpeakingSoap(false);
      return;
    }
    if (!medResult) return;

    const soapObj = (medResult.soap as Record<string, unknown>) || {};
    const summaryText = [
      `Triage level: ${String(medResult.triage_acuity || "Clinical review")}.`,
      soapObj.assessment ? `Assessment: ${String(soapObj.assessment)}.` : "",
      soapObj.plan ? `Plan: ${String(soapObj.plan)}` : "",
    ]
      .filter(Boolean)
      .join(" ");

    if (!summaryText.trim()) return;
    setIsSpeakingSoap(true);
    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch("/api/v1/audio/speech", {
        method: "POST",
        headers,
        body: JSON.stringify({ text: summaryText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Audio synthesis failed.");

      const audio = new Audio(`data:audio/wav;base64,${data.base64Wav}`);
      audioRef.current = audio;
      audio.onended = () => {
        setIsSpeakingSoap(false);
        audioRef.current = null;
      };
      audio.onerror = () => {
        setIsSpeakingSoap(false);
        audioRef.current = null;
      };
      await audio.play();
    } catch (err) {
      setIsSpeakingSoap(false);
      toast.error(
        err instanceof Error ? err.message : "Unable to play clinical readback."
      );
    }
  };

  const opsChecklist = Array.isArray(opsResult?.checklist_items)
    ? (opsResult.checklist_items as Array<{
        step?: string;
        priority?: string;
        system?: string;
      }>)
    : [];
  const opsFlags = Array.isArray(opsResult?.compliance_flags)
    ? (opsResult.compliance_flags as string[])
    : [];

  const soap = (medResult?.soap as Record<string, unknown> | undefined) ?? {};
  const medFlags = Array.isArray(medResult?.red_flags)
    ? (medResult.red_flags as string[])
    : [];
  const medVitals =
    medResult?.vitals && typeof medResult.vitals === "object"
      ? (medResult.vitals as Record<string, unknown>)
      : {};

  return (
    <section
      id="sandboxes"
      className="border-t border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-[#050507]"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Live Vertical Sandboxes · WurieCore
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
              Test WurieOps & WurieMed Workflows Live
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-[#A1A1AA]">
              Run real-time voice or text logs through our vertical extraction
              pipelines for heavy-haul industrial checklists and clinical SOAP
              triage notes.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Select Vertical Sandbox"
            className="inline-flex rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0D0D10] p-1 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSandbox === "wurieops"}
              onClick={() => onSelectSandbox("wurieops")}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                activeSandbox === "wurieops"
                  ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 font-semibold"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              )}
            >
              <Pickaxe className="h-3.5 w-3.5" />
              WurieOps Sandbox
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSandbox === "wuriemed"}
              onClick={() => onSelectSandbox("wuriemed")}
              className={cn(
                "inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                activeSandbox === "wuriemed"
                  ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 font-semibold"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
              )}
            >
              <HeartPulse className="h-3.5 w-3.5" />
              WurieMed Sandbox
            </button>
          </div>
        </div>

        {activeSandbox === "wurieops" ? (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Input Panel */}
            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-white/10 pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Industrial Shift / Manifest Input
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    wurie-speech-v1 + wurie-doc-v1
                  </p>
                </div>

                <select
                  value={opsMode}
                  onChange={(e) => setOpsMode(e.target.value)}
                  aria-label="WurieOps Output Mode"
                  className="rounded-md border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-violet-500 focus:outline-none"
                >
                  <option value="HSE Safety Checklist">
                    HSE Safety Checklist
                  </option>
                  <option value="Customs Clearance Audit">
                    Customs Clearance Audit
                  </option>
                </select>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {OPS_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setOpsPresetId(preset.id);
                      setOpsMode(preset.mode);
                      setOpsInput(preset.text);
                      setOpsError(null);
                    }}
                    className={cn(
                      "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      opsPresetId === preset.id
                        ? "border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-400"
                        : "border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={9}
                value={opsInput}
                onChange={(e) => setOpsInput(e.target.value)}
                placeholder="Paste operator shift log, equipment inspection note, or customs manifest..."
                className="mt-4 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] p-4 font-mono text-xs leading-relaxed text-zinc-900 dark:text-zinc-200 focus:border-violet-500 focus:outline-none"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleVoiceInput("wurieops")}
                  disabled={transcribingFor === "wurieops"}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer",
                    recordingFor === "wurieops"
                      ? "border-rose-500 bg-rose-500 text-white"
                      : "border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
                  )}
                >
                  {recordingFor === "wurieops" ? (
                    <>
                      <Square className="h-3.5 w-3.5" />
                      Stop Recording
                    </>
                  ) : transcribingFor === "wurieops" ? (
                    <span>Transcribing audio...</span>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-violet-500" />
                      Dictate Shift Log
                    </>
                  )}
                </button>

                <Button
                  type="button"
                  onClick={handleRunOps}
                  disabled={opsLoading || !opsInput.trim()}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>
                    {opsLoading ? "Analyzing..." : "Generate Ops Checklist"}
                  </span>
                </Button>
              </div>
            </div>

            {/* Right Output Panel */}
            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-white/10 pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Operational Dispatch & Checklist
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {opsLatency !== null
                      ? `Extracted in ${opsLatency} ms`
                      : "Ready for live extraction"}
                  </p>
                </div>

                {opsResult && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOpsShowRaw((prev) => !prev)}
                      className="rounded-md border border-zinc-200 dark:border-white/10 px-2.5 py-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      {opsShowRaw ? "Checklist View" : "Raw JSON"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          JSON.stringify(opsResult, null, 2)
                        );
                        toast.success("WurieOps output copied");
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/10 px-2.5 py-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  </div>
                )}
              </div>

              {opsError && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{opsError}</span>
                </div>
              )}

              {!opsResult && !opsLoading ? (
                <div className="py-20 text-center text-xs text-zinc-500">
                  Select a preset or dictate an operator note and click{" "}
                  <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                    Generate Ops Checklist
                  </span>
                  .
                </div>
              ) : opsLoading ? (
                <div className="py-20 text-center font-mono text-xs text-violet-500">
                  Running WurieOps telemetry & compliance extraction...
                </div>
              ) : opsResult && opsShowRaw ? (
                <pre className="mt-4 max-h-[360px] overflow-auto rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-950 p-4 font-mono text-xs text-zinc-200">
                  <code>{JSON.stringify(opsResult, null, 2)}</code>
                </pre>
              ) : opsResult ? (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] p-3.5">
                    <div>
                      <p className="font-mono text-[11px] text-zinc-500">
                        {String(opsResult.asset_or_vessel || "Field Asset")}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-zinc-950 dark:text-white">
                        {String(opsResult.summary || "Operational assessment complete.")}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold uppercase",
                        String(opsResult.overall_risk).toUpperCase() === "CRITICAL"
                          ? "bg-rose-500/15 text-rose-500"
                          : String(opsResult.overall_risk).toUpperCase() ===
                            "WARNING"
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-emerald-500/15 text-emerald-500"
                      )}
                    >
                      {String(opsResult.overall_risk || "REVIEW")}
                    </span>
                  </div>

                  {opsChecklist.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                        Actionable Field Checklist
                      </p>
                      {opsChecklist.map((item, idx) => {
                        const checked = Boolean(opsChecked[idx]);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setOpsChecked((prev) => ({
                                ...prev,
                                [idx]: !prev[idx],
                              }))
                            }
                            className={cn(
                              "flex w-full items-start gap-3 rounded-lg border p-3 text-left text-xs transition-colors cursor-pointer",
                              checked
                                ? "border-emerald-500/40 bg-emerald-500/5"
                                : "border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507]"
                            )}
                          >
                            <CheckSquare
                              className={cn(
                                "mt-0.5 h-4 w-4 shrink-0",
                                checked ? "text-emerald-500" : "text-zinc-400"
                              )}
                            />
                            <div className="flex-1">
                              <p
                                className={cn(
                                  "font-medium",
                                  checked
                                    ? "line-through text-zinc-500"
                                    : "text-zinc-900 dark:text-zinc-100"
                                )}
                              >
                                {item.step}
                              </p>
                              <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                                {item.system || "Operations"} ·{" "}
                                {item.priority || "STANDARD"}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {opsFlags.length > 0 && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                      <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Compliance & Hazard Flags
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                        {opsFlags.map((flag, idx) => (
                          <li key={idx}>• {flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {Boolean(opsResult.recommended_dispatch) && (
                    <p className="font-mono text-xs text-violet-600 dark:text-violet-400">
                      Dispatch: {String(opsResult.recommended_dispatch)}
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          /* WurieMed Clinical SOAP Scribe Sandbox */
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Clinical Input */}
            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-white/10 pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Patient Triage / Ambient Encounter Transcript
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                    wurie-speech-v1 + wurie-edge-3b-q4
                  </p>
                </div>

                <select
                  value={medLang}
                  onChange={(e) => setMedLang(e.target.value)}
                  aria-label="SOAP Note Language"
                  className="rounded-md border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#050507] px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:text-zinc-100 focus:border-violet-500 focus:outline-none"
                >
                  <option value="French">French SOAP</option>
                  <option value="English">English SOAP</option>
                  <option value="Bilingual (French + English)">
                    Bilingual (FR + EN)
                  </option>
                </select>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {MED_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setMedPresetId(preset.id);
                      setMedLang(preset.outputLang);
                      setMedInput(preset.text);
                      setMedError(null);
                    }}
                    className={cn(
                      "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      medPresetId === preset.id
                        ? "border-violet-500 bg-violet-500/10 text-violet-600 dark:text-violet-400"
                        : "border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={9}
                value={medInput}
                onChange={(e) => setMedInput(e.target.value)}
                placeholder="Dictate or paste consultation notes, vitals, and spoken patient history..."
                className="mt-4 w-full rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] p-4 font-mono text-xs leading-relaxed text-zinc-900 dark:text-zinc-200 focus:border-violet-500 focus:outline-none"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleVoiceInput("wuriemed")}
                  disabled={transcribingFor === "wuriemed"}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors cursor-pointer",
                    recordingFor === "wuriemed"
                      ? "border-rose-500 bg-rose-500 text-white"
                      : "border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
                  )}
                >
                  {recordingFor === "wuriemed" ? (
                    <>
                      <Square className="h-3.5 w-3.5" />
                      Stop Dictation
                    </>
                  ) : transcribingFor === "wuriemed" ? (
                    <span>Transcribing...</span>
                  ) : (
                    <>
                      <Mic className="h-3.5 w-3.5 text-violet-500" />
                      Dictate Encounter
                    </>
                  )}
                </button>

                <Button
                  type="button"
                  onClick={handleRunMed}
                  disabled={medLoading || !medInput.trim()}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>
                    {medLoading ? "Structuring SOAP..." : "Generate SOAP Note"}
                  </span>
                </Button>
              </div>
            </div>

            {/* Right Clinical SOAP Card */}
            <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0A0A0C] p-6 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-white/10 pb-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                    Structured Clinical SOAP Note
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {medLatency !== null
                      ? `Generated in ${medLatency} ms`
                      : "Decision-support draft · Clinician review required"}
                  </p>
                </div>

                {medResult && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleListenSoap}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/10 px-2.5 py-1 font-mono text-[11px] cursor-pointer",
                        isSpeakingSoap
                          ? "text-violet-500 font-semibold"
                          : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5"
                      )}
                    >
                      {isSpeakingSoap ? (
                        <>
                          <Square className="h-3 w-3" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" />
                          Listen
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMedShowRaw((prev) => !prev)}
                      className="rounded-md border border-zinc-200 dark:border-white/10 px-2.5 py-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      {medShowRaw ? "SOAP View" : "Raw JSON"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          JSON.stringify(medResult, null, 2)
                        );
                        toast.success("Clinical SOAP note copied");
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-white/10 px-2.5 py-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      Copy
                    </button>
                  </div>
                )}
              </div>

              {medError && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{medError}</span>
                </div>
              )}

              {!medResult && !medLoading ? (
                <div className="py-20 text-center text-xs text-zinc-500">
                  Select a clinical encounter or dictate triage notes and click{" "}
                  <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                    Generate SOAP Note
                  </span>
                  .
                </div>
              ) : medLoading ? (
                <div className="py-20 text-center font-mono text-xs text-violet-500">
                  Structuring multilingual consultation into SOAP format...
                </div>
              ) : medResult && medShowRaw ? (
                <pre className="mt-4 max-h-[360px] overflow-auto rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-950 p-4 font-mono text-xs text-zinc-200">
                  <code>{JSON.stringify(medResult, null, 2)}</code>
                </pre>
              ) : medResult ? (
                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#050507] p-3.5">
                    <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {String(medResult.patient_summary || "Clinical Triage Summary")}
                    </p>
                    <span
                      className={cn(
                        "rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold uppercase",
                        String(medResult.triage_acuity).toUpperCase() ===
                          "EMERGENCY"
                          ? "bg-rose-500/15 text-rose-500"
                          : String(medResult.triage_acuity).toUpperCase() ===
                            "URGENT"
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-emerald-500/15 text-emerald-500"
                      )}
                    >
                      {String(medResult.triage_acuity || "URGENT")}
                    </span>
                  </div>

                  {Object.keys(medVitals).length > 0 && (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {Object.entries(medVitals).map(([k, v]) => (
                        <div
                          key={k}
                          className="rounded-md border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] px-3 py-2"
                        >
                          <p className="font-mono text-[10px] uppercase text-zinc-500">
                            {k.replace(/_/g, " ")}
                          </p>
                          <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-950 dark:text-white tabular-nums">
                            {String(v)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {(
                      [
                        ["S — Subjective", soap.subjective],
                        ["O — Objective", soap.objective],
                        ["A — Assessment", soap.assessment],
                        ["P — Plan", soap.plan],
                      ] as Array<[string, unknown]>
                    ).map(([label, val]) =>
                      val ? (
                        <div
                          key={label}
                          className="rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-[#050507] p-3"
                        >
                          <p className="font-mono text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                            {label}
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                            {String(val)}
                          </p>
                        </div>
                      ) : null
                    )}
                  </div>

                  {medFlags.length > 0 && (
                    <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3">
                      <p className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-rose-500">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Escalation Red Flags
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                        {medFlags.map((flag, idx) => (
                          <li key={idx}>• {flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    Decision-support draft — licensed clinician verification required before prescribing.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
