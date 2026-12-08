import * as React from "react";
import {
  AlertCircle,
  Download,
  Mic,
  Pause,
  Play,
  Square,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface DubbingCue {
  index: number;
  startTime: string;
  endTime: string;
  speaker: string;
  originalText: string;
  translatedText: string;
}

interface DubbingResult {
  sourceLanguage: string;
  targetLanguage: string;
  transcript: string;
  translatedTranscript: string;
  cues: DubbingCue[];
  srt: string;
  vtt: string;
  dubbedAudioBase64: string | null;
  dubbedMimeType: string | null;
  latencyMs: number;
}

const TARGET_LANGUAGES = [
  "French",
  "English",
  "Pular",
  "Susu",
  "Maninka",
  "Krio",
  "Arabic",
  "Wolof",
] as const;

export function AudioDubbingStudio() {
  const { getFreshToken } = useAuth();
  const [targetLanguage, setTargetLanguage] = React.useState<string>("French");
  const [synthesizeDub, setSynthesizeDub] = React.useState(true);

  const [audioPayload, setAudioPayload] = React.useState<{
    name: string;
    mimeType: string;
    base64Data: string;
    sizeBytes: number;
    previewUrl: string;
  } | null>(null);

  const [recording, setRecording] = React.useState(false);
  const [processing, setProcessing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<DubbingResult | null>(null);
  const [subtitleView, setSubtitleView] = React.useState<"cues" | "srt" | "vtt">(
    "cues"
  );
  const [playingDub, setPlayingDub] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<BlobPart[]>([]);
  const dubAudioRef = React.useRef<HTMLAudioElement | null>(null);
  const dubBlobUrlRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (dubAudioRef.current) {
        dubAudioRef.current.pause();
      }
      if (dubBlobUrlRef.current) {
        URL.revokeObjectURL(dubBlobUrlRef.current);
      }
      if (audioPayload?.previewUrl) {
        URL.revokeObjectURL(audioPayload.previewUrl);
      }
    };
  }, [audioPayload?.previewUrl]);

  const handleSelectAudioFile = (file: File) => {
    if (file.size > 7.5 * 1024 * 1024) {
      toast.error("Audio clip exceeds 7.5 MB upload limit.");
      return;
    }
    const cleanMime = (file.type || "audio/mpeg").split(";")[0].trim().toLowerCase();
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const comma = dataUrl.indexOf(",");
      const base64Data = comma !== -1 ? dataUrl.slice(comma + 1) : dataUrl;
      const previewUrl = URL.createObjectURL(file);
      setAudioPayload({
        name: file.name,
        mimeType: cleanMime || "audio/mpeg",
        base64Data,
        sizeBytes: file.size,
        previewUrl,
      });
      setError(null);
      toast.success(`Loaded ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handleToggleRecord = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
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
        const mimeType = recorder.mimeType.split(";")[0] || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          const comma = dataUrl.indexOf(",");
          const base64Data = comma !== -1 ? dataUrl.slice(comma + 1) : dataUrl;
          const previewUrl = URL.createObjectURL(blob);
          setAudioPayload({
            name: `mic-recording-${new Date().toISOString().slice(11, 19)}.webm`,
            mimeType,
            base64Data,
            sizeBytes: blob.size,
            previewUrl,
          });
          setError(null);
          toast.success("Recording captured");
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      toast.error("Microphone permission denied or unavailable.");
    }
  };

  const handleRunStudio = async () => {
    if (!audioPayload || processing) return;
    setProcessing(true);
    setError(null);
    setPlayingDub(false);
    if (dubAudioRef.current) {
      dubAudioRef.current.pause();
    }
    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch("/api/v1/studio/dub", {
        method: "POST",
        headers,
        body: JSON.stringify({
          base64Audio: audioPayload.base64Data,
          mimeType: audioPayload.mimeType,
          targetLanguage,
          synthesizeDub,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Dubbing pipeline failed.");
      }
      setResult(data as DubbingResult);
      toast.success(`Transcribed & dubbed in ${data.latencyMs} ms`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Audio dubbing failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  const handlePlayDubbedAudio = () => {
    if (!result?.dubbedAudioBase64) return;
    if (playingDub && dubAudioRef.current) {
      dubAudioRef.current.pause();
      setPlayingDub(false);
      return;
    }
    try {
      const binary = atob(result.dubbedAudioBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], {
        type: result.dubbedMimeType || "audio/wav",
      });
      if (dubBlobUrlRef.current) URL.revokeObjectURL(dubBlobUrlRef.current);
      const url = URL.createObjectURL(blob);
      dubBlobUrlRef.current = url;
      const audio = new Audio(url);
      dubAudioRef.current = audio;
      audio.onended = () => setPlayingDub(false);
      audio.onerror = () => setPlayingDub(false);
      void audio.play();
      setPlayingDub(true);
    } catch {
      toast.error("Unable to play synthesized audio.");
    }
  };

  const handleDownloadText = (content: string, filename: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadDubWav = () => {
    if (!result?.dubbedAudioBase64) return;
    const binary = atob(result.dubbedAudioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], {
      type: result.dubbedMimeType || "audio/wav",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wuuri-dub-${result.targetLanguage.toLowerCase()}.wav`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Controls Header */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              03. Audio &amp; Dubbing Studio
            </p>
            <h2 className="mt-1 font-display text-xl font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              Transcribe, Subtitle &amp; Dub Multilingual Field Audio
            </h2>
            <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
              Record or upload field recordings, generate timestamped SRT/VTT
              subtitles, and synthesize dubbed playback across regional languages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label
              htmlFor="dub-target-lang"
              className="text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
            >
              Dub to
            </label>
            <select
              id="dub-target-lang"
              value={targetLanguage}
              onChange={(e) => setTargetLanguage(e.target.value)}
              className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
            >
              {TARGET_LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#4E5668] dark:text-[#9CA5B8] cursor-pointer px-2">
              <input
                type="checkbox"
                checked={synthesizeDub}
                onChange={(e) => setSynthesizeDub(e.target.checked)}
                className="accent-[#2836D8]"
              />
              <span>Voice Dub</span>
            </label>

            <Button
              type="button"
              variant="accent"
              onClick={handleRunStudio}
              disabled={!audioPayload || processing}
            >
              {processing ? "Transcribing & Dubbing..." : "Process Audio"}
            </Button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Audio Source */}
          <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-5 space-y-4 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#E3E6EE] dark:border-white/10 pb-3">
              <h3 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                Source Audio Clip
              </h3>
              <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                Max 7.5 MB
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleSelectAudioFile(file);
                e.target.value = "";
              }}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={recording ? "accent" : "outline"}
                onClick={() => void handleToggleRecord()}
              >
                {recording ? (
                  <>
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop Recording</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    <span>Record Voice</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Audio</span>
              </Button>
            </div>

            {audioPayload ? (
              <div className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                      {audioPayload.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                      {audioPayload.mimeType} ·{" "}
                      {Math.max(1, Math.round(audioPayload.sizeBytes / 1024))}{" "}
                      KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAudioPayload(null)}
                    aria-label="Remove audio clip"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:text-rose-600 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <audio
                  controls
                  src={audioPayload.previewUrl}
                  className="w-full h-9"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#CDD3E0] dark:border-white/15 bg-[#FFFFFF] dark:bg-[#090A0E] p-8 text-center">
                <p className="text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                  Record a voice clip directly with your microphone or upload an
                  MP3, WAV, M4A, OGG, or WebM recording.
                </p>
              </div>
            )}

            {result && (
              <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#090A0E] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                    Dubbed Output ({result.targetLanguage})
                  </span>
                  <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {result.latencyMs} ms
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#0F1420] dark:text-[#E5E7EB]">
                  {result.translatedTranscript}
                </p>
                {result.dubbedAudioBase64 && (
                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handlePlayDubbedAudio}
                    >
                      {playingDub ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />
                          <span>Pause Dub</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Play Dubbed Audio</span>
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleDownloadDubWav}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download WAV</span>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Timestamped Subtitles & Exports */}
          <div className="rounded-2xl border border-[#2C2D33] bg-[#0F1420] p-5 text-[#E5E7EB] flex flex-col lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-base font-medium text-[#F4F6FA]">
                  Transcript &amp; Subtitle Cues
                </h3>
                {result && (
                  <p className="mt-0.5 font-mono text-[11px] text-[#9CA5B8]">
                    Detected: {result.sourceLanguage} · Target:{" "}
                    {result.targetLanguage} · {result.cues.length} cues
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(["cues", "srt", "vtt"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSubtitleView(tab)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 font-mono text-xs cursor-pointer",
                      subtitleView === tab
                        ? "bg-[#F4F6FA] text-[#0F1420] font-semibold"
                        : "bg-white/5 text-[#9CA5B8] hover:text-white"
                    )}
                  >
                    {tab}
                  </button>
                ))}

                {result && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadText(
                          result.srt,
                          `wuuri-subtitles-${result.targetLanguage.toLowerCase()}.srt`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-white/10 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>.SRT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadText(
                          result.vtt,
                          `wuuri-subtitles-${result.targetLanguage.toLowerCase()}.vtt`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-white/10 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>.VTT</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 flex-1 max-h-[460px] overflow-auto rounded-xl border border-white/10 bg-[#090A0E] p-4">
              {processing ? (
                <div className="py-24 text-center text-xs text-[#7B8498]">
                  Running speech recognition, speaker cue alignment,
                  translation, and neural voice dubbing...
                </div>
              ) : !result ? (
                <div className="py-24 text-center text-xs text-[#7B8498]">
                  Record or upload an audio clip and click Process Audio to view
                  speaker-aligned transcripts, subtitles, and dubbed audio.
                </div>
              ) : subtitleView === "srt" ? (
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#E3E6EE]">
                  {result.srt}
                </pre>
              ) : subtitleView === "vtt" ? (
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#E3E6EE]">
                  {result.vtt}
                </pre>
              ) : (
                <div className="space-y-3">
                  {result.cues.map((cue) => (
                    <div
                      key={cue.index}
                      className="rounded-xl border border-white/10 bg-[#11131A] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#5B76FF] tabular-nums">
                        <span>{cue.speaker}</span>
                        <span>
                          {cue.startTime} → {cue.endTime}
                        </span>
                      </div>
                      <p className="text-xs text-[#9CA5B8]">
                        {cue.originalText}
                      </p>
                      <p className="text-xs font-medium text-[#F4F6FA]">
                        {cue.translatedText}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
