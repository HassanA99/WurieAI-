export type FulaVariantId = "standard_fula";

export interface FulaVariantProfile {
  id: FulaVariantId;
  canonicalName: string;
  shortLabel: string;
  regionLabel: string;
  dbMatchValues: string[];
  positiveMarkers: string[];
  forbiddenCrossBorrowings: string[];
  grammarRuleSummary: string;
  anchorExamples: Array<{
    english: string;
    native: string;
    note: string;
  }>;
}

export const ALL_FULA_DB_VALUES = [
  "Standard Fula",
  "Fula",
  "Pular (Guinea)",
  "Pular",
  "Pular Fuuta Jallon",
  "Pulaar (Senegal)",
  "Pulaar",
  "Pulaar Fuuta Tooro",
  "Fulfulde (Mali / Burkina)",
  "Fulfulde Maasina",
  "Fulfulde Liptako",
  "Fulfulde (Nigeria / Cameroon)",
  "Fulfulde Adamawa",
  "Fulfulde",
];

export const FULA_VARIANTS: Record<FulaVariantId, FulaVariantProfile> = {
  standard_fula: {
    id: "standard_fula",
    canonicalName: "Standard Fula",
    shortLabel: "Standard Fula · Harmonized",
    regionLabel: "Pan-West & Central Africa (Guinea, Senegal, Mali, Burkina, Nigeria, Cameroon)",
    dbMatchValues: ALL_FULA_DB_VALUES,
    positiveMarkers: [
      "Follow clean harmonized Pan-Fula Latin orthography with implosives (ɓ, ɗ, ƴ, ŋ) and consistent gemination/vowel length (aa, ee, ii, oo, uu)",
      "Understand regional forms seamlessly (whether -gol, -de, or -go infinitives in user input) and reply in clear, natural, widely understood Standard Fula",
      "Prefer shared core vocabulary across Pular/Pulaar/Fulfulde (jam, jaaraama / on jaraama, moƴƴi, faamude/faamugol, woni, hannde) with natural French or English technical terms only when needed",
      "Support clean Adlam Unicode (𞤀𞤣𞤤𞤢𞤥) when Adlam script is requested without corrupting character forms",
    ],
    forbiddenCrossBorrowings: [
      "Do NOT invent artificial European loanwords when clear Fula words exist (e.g., use kaayit / ɗereeji, jawdi / ceede, suudu nyawndo, luumo / coggu)",
      "Do NOT switch mid-sentence randomly between incompatible regional markers; keep phrasing internally consistent and easy to read across regions",
    ],
    grammarRuleSummary:
      "Respond in clear, harmonized Standard Fula using accurate ɓ/ɗ/ƴ/ŋ orthography, natural Pan-Fula phrasing understood across Guinea, Senegal, Mali, and Cameroon, and clean consistency throughout the response.",
    anchorExamples: [
      {
        english: "How are you today? Peace only, thank you.",
        native: "No mbaɗɗaa hannde? Jam tan, on jaaraama.",
        note: "Clear harmonized greeting understood widely",
      },
      {
        english: "I want to verify the market prices and customs rules before traveling.",
        native: "Miɗo yiɗi tabitinde coggu luumo ngoo e sarɗiyeeji duwaan ɗii hade am yahde.",
        note: "Clean Pan-Fula orthography with accurate implosives and vowel length",
      },
      {
        english: "Where is the clinic and what documents do I need?",
        native: "Hoto suudu nyawndo nduu woni, hol kaayitaaji ɗi pot-mi naworde?",
        note: "Structured, polite, and immediately clear across West Africa",
      },
    ],
  },
};

const FULA_LABEL_SET = new Set(
  ALL_FULA_DB_VALUES.map((v) => v.toLowerCase())
);

export interface FulaDetectionResult {
  isFulaContext: boolean;
  isComparisonQuery: boolean;
  lockedVariant: FulaVariantProfile | null;
  confidence: "explicit" | "detected" | "default" | "none";
  systemDirective: string;
}

export function resolveFulaVariantFromLabel(
  languageLabel?: string | null
): FulaVariantProfile | null {
  const key = String(languageLabel || "")
    .trim()
    .toLowerCase();
  if (!key) return null;
  if (FULA_LABEL_SET.has(key) || key === "fulani") {
    return FULA_VARIANTS.standard_fula;
  }
  return null;
}

export function isFulaLanguageLabel(languageLabel?: string | null): boolean {
  return resolveFulaVariantFromLabel(languageLabel) !== null;
}

export function getDbMatchValuesForLanguage(languageLabel?: string | null): string[] {
  const explicit = resolveFulaVariantFromLabel(languageLabel);
  if (explicit) {
    return explicit.dbMatchValues;
  }
  const clean = String(languageLabel || "").trim();
  if (!clean || clean.toLowerCase() === "auto") {
    return [
      ...ALL_FULA_DB_VALUES,
      "Susu",
      "Maninka",
      "Krio",
      "Code-Switched",
    ];
  }
  return [clean, "Code-Switched"];
}

export function isComparisonBetweenFulaDialects(_text: string): boolean {
  return false;
}

export function analyzeFulaContext(params: {
  language?: string | null;
  prompt: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}): FulaDetectionResult {
  const explicit = resolveFulaVariantFromLabel(params.language);
  const combinedText = [
    params.prompt || "",
    ...(params.history ?? []).slice(-3).map((m) => m.content || ""),
  ].join("\n");

  const hasGeneralFulaCue =
    /[ɓɗƴŋ\u{1E900}-\u{1E95F}]/iu.test(combinedText) ||
    /\b(pular|pulaar|fulfulde|fula|fulani|adlam|miɗo|mbiɗo|jam tan|tanaa alaa|jaaraama|useko|coggu|hoto|honto)\b/iu.test(
      combinedText
    );

  if (explicit) {
    return {
      isFulaContext: true,
      isComparisonQuery: false,
      lockedVariant: explicit,
      confidence: "explicit",
      systemDirective: formatVariantDirective(explicit),
    };
  }

  const isAuto = !params.language || params.language.toLowerCase() === "auto";
  if (isAuto && hasGeneralFulaCue) {
    return {
      isFulaContext: true,
      isComparisonQuery: false,
      lockedVariant: FULA_VARIANTS.standard_fula,
      confidence: "detected",
      systemDirective: formatVariantDirective(FULA_VARIANTS.standard_fula),
    };
  }

  return {
    isFulaContext: false,
    isComparisonQuery: false,
    lockedVariant: null,
    confidence: "none",
    systemDirective: "",
  };
}

function formatVariantDirective(profile: FulaVariantProfile): string {
  const examples = profile.anchorExamples
    .map((ex) => `"${ex.english}" -> "${ex.native}"`)
    .join(" | ");

  return [
    `STANDARD FULA HARMONIZED MODE (${profile.canonicalName}):`,
    profile.grammarRuleSummary,
    `ORTHOGRAPHY & CLARITY STANDARDS: ${profile.positiveMarkers.join("; ")}.`,
    `GUARDRAILS: ${profile.forbiddenCrossBorrowings.join("; ")}.`,
    `ANCHOR EXAMPLES: ${examples}.`,
    "Keep orthography (ɓ, ɗ, ƴ, ŋ) and tone natural and consistent throughout the entire response.",
  ].join(" ");
}
