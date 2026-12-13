export const ALLOWED_ATTACHMENT_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "text/plain",
  "text/csv",
  "text/markdown",
  "application/json",
]);

export const ALLOWED_AUDIO_MIMES = new Set([
  "audio/webm",
  "audio/wav",
  "audio/x-wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/flac",
  "audio/aac",
]);

export const ALLOWED_SPONSOR_CATEGORIES = new Set([
  "general",
  "developer",
  "fintech",
  "telecom",
  "agritech",
  "logistics",
  "education",
]);

export const ALLOWED_CONTRIB_LANGUAGES = new Set([
  "Standard Fula",
  "Fula",
  "Pular (Guinea)",
  "Pulaar (Senegal)",
  "Fulfulde (Mali / Burkina)",
  "Fulfulde (Nigeria / Cameroon)",
  "Pular",
  "Susu",
  "Maninka",
  "Krio",
  "French",
  "English",
  "Code-Switched",
]);

export const ALLOWED_DUB_LANGUAGES = new Set([
  "English",
  "French",
  "Standard Fula",
  "Fula",
  "Pular (Guinea)",
  "Pulaar (Senegal)",
  "Fulfulde (Mali / Burkina)",
  "Fulfulde (Nigeria / Cameroon)",
  "Pular",
  "Susu",
  "Maninka",
  "Krio",
  "Arabic",
  "Wolof",
]);

export function normalizeMimeType(raw: unknown): string {
  return String(raw || "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

export function isReasonableBase64(
  raw: unknown,
  maxChars: number
): raw is string {
  return (
    typeof raw === "string" &&
    raw.length > 0 &&
    raw.length <= maxChars &&
    /^[A-Za-z0-9+/=]+$/.test(raw)
  );
}

export function sanitizeSponsorTargetUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 400) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
