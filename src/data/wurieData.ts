export type AppCategory =
  | "All"
  | "Assistant"
  | "Industry"
  | "Healthcare"
  | "Climate"
  | "Education & Media";

export type AppStatus =
  | "Live Beta"
  | "Enterprise Pilot"
  | "Pilot Ready"
  | "In Research"
  | "Early Access";

export interface WurieAppItem {
  id: string;
  name: string;
  category: Exclude<AppCategory, "All">;
  status: AppStatus;
  tagline: string;
  summary: string;
  problemSolved: string;
  capabilities: string[];
  modelsUsed: string[];
  languages: string[];
  deploymentMode: string;
  metricsLabel: string;
  featuredOnHome?: boolean;
}

export interface WurieModelFamily {
  id: string;
  name: string;
  subtitle: string;
  modelId: string;
  summary: string;
  latencyLabel: string;
  footprintLabel: string;
  languages: string[];
  specs: {
    parameter: string;
    value: string;
  }[];
  playgroundTab: "chat" | "doc";
  useCases: string[];
}

export interface ArchitectureLayer {
  id: "models" | "factory" | "apps";
  index: string;
  tabLabel: string;
  title: string;
  summary: string;
  items: {
    name: string;
    code: string;
    detail: string;
  }[];
  route: string;
  ctaLabel: string;
}

export interface DeploymentMode {
  id: string;
  name: string;
  audience: string;
  residency: string;
  latencyTarget: string;
  hardware: string;
  retentionPolicy: string;
  compliance: string;
}

export interface WorkAgentBlueprint {
  id: string;
  name: string;
  channel: string;
  summary: string;
  steps: string[];
  avgThroughput: string;
}

export const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: "models",
    index: "01",
    tabLabel: "01. WurieModels",
    title: "Sovereign Foundation Models Trained for Real-World Complexity",
    summary:
      "Acoustic, document-vision, quantized edge, and domain reasoning models built from the ground up for tonal multilingual speech, high-noise industrial floors, and imperfect scans.",
    items: [
      {
        name: "WurieSpeech ASR & TTS",
        code: "wurie-speech-v1",
        detail:
          "Sub-250ms streaming speech recognition and natural neural synthesis across global languages, regional dialects, and mid-sentence code-switching.",
      },
      {
        name: "WurieDoc Vision OCR",
        code: "wurie-doc-v1",
        detail:
          "Layout-aware multilingual document parser turning faded port manifests, handwritten clinic charts, and stamped safety logs into typed JSON.",
      },
      {
        name: "WurieEdge Quantized",
        code: "wurie-edge-3b-q4",
        detail:
          "2B–4B parameter models running 100% offline on standard Android handsets and rural clinic workstations with zero cellular uplink.",
      },
      {
        name: "WurieLLM Reasoning",
        code: "wurie-llm-70b",
        detail:
          "Instruction-tuned multilingual reasoning grounded in commercial codes, industrial HSE safety protocols, and clinical guidelines.",
      },
    ],
    route: "/models",
    ctaLabel: "Inspect Model Specs",
  },
  {
    id: "factory",
    index: "02",
    tabLabel: "02. Token Factory",
    title: "Unified OpenAI-Compatible API & Sovereign Deployment Fabric",
    summary:
      "Drop-in SDK compatibility paired with zero-data-retention guarantees, visual Work Agent orchestration, and containerized air-gapped clusters for enterprises and public institutions.",
    items: [
      {
        name: "OpenAI-Compatible Gateway",
        code: "api.wurieai.com/v1",
        detail:
          "Switch base_url in existing Python or TypeScript pipelines to route chat, audio transcriptions, and structured extraction through sovereign POPs.",
      },
      {
        name: "Wurie Work Agents",
        code: "agents.wurieai.com",
        detail:
          "Compose multilingual Voice IVR trees, WhatsApp enterprise dispatchers, and automated document ingestion pipelines with deterministic guardrails.",
      },
      {
        name: "Air-Gapped Sovereign Containers",
        code: "wurie-onprem-oci",
        detail:
          "Single-command Helm and OCI bundles running inside private mining camps, hospital intranets, or enterprise data centers with zero outbound telemetry.",
      },
      {
        name: "Fine-Tuning & Terminology Adapters",
        code: "lora-domain-kit",
        detail:
          "Adapt base acoustic and vision weights to proprietary fleet callsigns, maritime HS-codes, or clinical formularies in hours.",
      },
    ],
    route: "/platform",
    ctaLabel: "Explore Token Factory",
  },
  {
    id: "apps",
    index: "03",
    tabLabel: "03. WurieApps",
    title: "Flagship Vertical Software Built on WurieCore",
    summary:
      "End-to-end operational products engineered for the teams driving heavy logistics, frontline healthcare, environmental stewardship, and technical education.",
    items: [
      {
        name: "WurieChat & WurieStudio",
        code: "Assistant · Media",
        detail:
          "Everyday voice-first assistant and automated audio/video dubbing studio bridging global knowledge across borders and dialects.",
      },
      {
        name: "WurieOps",
        code: "Mining · Rail · Port",
        detail:
          "Predictive machinery diagnostics, voice safety logging, and trilingual French/English/Mandarin tender and customs compliance automation.",
      },
      {
        name: "WurieMed",
        code: "Clinical AI",
        detail:
          "Ambient voice-to-EHR clinical scribe, primary triage support, and offline medical imaging pre-screening designed for high-volume clinics.",
      },
      {
        name: "WurieTerra",
        code: "Satellite · ESG",
        detail:
          "Earth-observation and drone vision monitoring site rehabilitation, watershed turbidity, and deforestation-free commodity corridors.",
      },
    ],
    route: "/apps",
    ctaLabel: "Browse App Suite",
  },
];

export const WURIE_MODELS: WurieModelFamily[] = [
  {
    id: "wuriespeech",
    name: "WurieSpeech v1",
    subtitle: "Multilingual Acoustic ASR & Natural TTS",
    modelId: "wurie-speech-v1",
    summary:
      "Trained on diverse real-world accents, mid-sentence code-switching, and high-noise industrial environments—excelling where generic speech models drop tonal and phonetic fidelity.",
    latencyLabel: "210 ms TTFA",
    footprintLabel: "Streaming & Batch",
    languages: ["Auto-Detect", "Global Languages", "Code-Switching"],
    specs: [
      { parameter: "Model Identifier", value: "wurie-speech-v1" },
      { parameter: "First-Token Latency", value: "210 ms (streaming WebSocket)" },
      { parameter: "Code-Switching", value: "Seamless mid-sentence auto-detection" },
      { parameter: "Noise Floor Tolerance", value: "Up to 88 dB industrial SNR" },
      { parameter: "TTS Sample Rate", value: "24 kHz neural vocoder" },
      { parameter: "Deployment Footprint", value: "Cloud API · On-Prem GPU" },
    ],
    playgroundTab: "chat",
    useCases: [
      "Hands-free heavy-haul fleet safety reporting",
      "Voice-first frontline clinical intake and triage",
      "Multilingual enterprise & public-service IVR hotlines",
    ],
  },
  {
    id: "wuriedoc",
    name: "WurieDoc v1",
    subtitle: "Multilingual Layout & Document Vision",
    modelId: "wurie-doc-v1",
    summary:
      "End-to-end document layout understanding and structured JSON extraction built specifically for low-DPI scans, folded customs manifests, bilingual tenders, and handwritten clinic registries.",
    latencyLabel: "640 ms / page",
    footprintLabel: "Vision-Language 7B",
    languages: ["Auto-Detect", "Latin, CJK & Arabic Scripts", "Handwriting"],
    specs: [
      { parameter: "Model Identifier", value: "wurie-doc-v1" },
      { parameter: "Throughput", value: "640 ms per A4 page (300 DPI)" },
      { parameter: "Schema Enforcement", value: "Strict JSON Schema + bounding boxes" },
      { parameter: "Trilingual Tables", value: "French / English / Mandarin manifests" },
      { parameter: "Handwriting Support", value: "French & medical Latin shorthand" },
      { parameter: "Max Resolution", value: "4096 × 4096 tiled patches" },
    ],
    playgroundTab: "doc",
    useCases: [
      "Deepwater port customs manifest parsing",
      "Heavy equipment inspection log digitization",
      "Handwritten prescription & lab-slip structuring",
    ],
  },
  {
    id: "wurieedge",
    name: "WurieEdge",
    subtitle: "On-Device Quantized Field Intelligence",
    modelId: "wurie-edge-3b-q4",
    summary:
      "Ultra-compact 2B to 4B models quantized to 4-bit weights so field inspectors, clinicians, and agronomists run speech transcription and decision support completely offline.",
    latencyLabel: "38 tok/s on Android",
    footprintLabel: "1.9 GB – 2.4 GB RAM",
    languages: ["Auto-Detect", "On-Device Multilingual", "Offline Voice"],
    specs: [
      { parameter: "Model Identifiers", value: "wurie-edge-2b-q4 / 4b-q4" },
      { parameter: "Memory Footprint", value: "1.9 GB (2B) · 2.4 GB (4B)" },
      { parameter: "Target Hardware", value: "Snapdragon 7+ / Apple Silicon / x86 CPU" },
      { parameter: "Network Requirement", value: "0 kbps (100% air-gapped)" },
      { parameter: "Power Profile", value: "< 4.2 W sustained inference" },
      { parameter: "Context Window", value: "16,384 tokens local KV cache" },
    ],
    playgroundTab: "chat",
    useCases: [
      "Offline clinical triage in low-connectivity clinics",
      "Rail corridor inspection tablets without cellular coverage",
      "On-device agricultural advisory in spoken languages",
    ],
  },
  {
    id: "wuriellm",
    name: "WurieLLM",
    subtitle: "Domain Reasoning & Technical Instruction",
    modelId: "wurie-llm-70b",
    summary:
      "Instruction-tuned multilingual reasoning family aligned to commercial regulatory frameworks, mining operations SOPs, public health protocols, and cross-border logistics terminology.",
    latencyLabel: "240 ms TTFT",
    footprintLabel: "14B & 70B Dense",
    languages: ["Auto-Detect", "Global & Regional Languages", "Tool Calling"],
    specs: [
      { parameter: "Model Identifiers", value: "wurie-llm-14b / wurie-llm-70b" },
      { parameter: "Time to First Token", value: "240 ms (dedicated cluster)" },
      { parameter: "Context Length", value: "128,000 tokens" },
      { parameter: "Tool Calling", value: "Deterministic JSON function calling" },
      { parameter: "Domain Grounding", value: "Mining, Maritime, Clinical, Forestry" },
      { parameter: "Data Retention", value: "Zero-Retention & On-Prem eligible" },
    ],
    playgroundTab: "chat",
    useCases: [
      "Trilingual tender compliance & clause verification",
      "Equipment fault root-cause synthesis",
      "Bilingual STEM curriculum tutoring",
    ],
  },
];

export const WURIE_APPS: WurieAppItem[] = [
  {
    id: "wuriechat",
    name: "Wuuri",
    category: "Assistant",
    status: "Live Beta",
    tagline: "Frontier voice-and-text intelligence built for everyday reasoning, creation, and work.",
    summary:
      "Converse naturally by voice or text in any language with automatic detection, mid-sentence code-switching, code synthesis, and multimodal analysis.",
    problemSolved:
      "Fragmented assistants break on code-switched speech, slow down under complex multi-file workflows, and lack private deployment controls.",
    capabilities: [
      "Hands-free voice conversation with automatic language detection and natural replies",
      "Seamless mid-sentence code-switching across global and regional languages",
      "Document upload & structured synthesis for PDFs, field photos, and code",
      "Low-bandwidth progressive web and mobile client under 12 MB",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "Global & Regional Languages"],
    deploymentMode: "Cloud Sovereign API & Mobile Web",
    metricsLabel: "Sub-300ms voice turnaround",
    featuredOnHome: true,
  },
  {
    id: "wurieops",
    name: "WurieOps",
    category: "Industry",
    status: "Enterprise Pilot",
    tagline: "Predictive fleet diagnostics, voice safety logs, and trilingual tender AI for mining, rail, and ports.",
    summary:
      "Engineered for heavy mineral corridors, rail logistics, and maritime terminals—uniting machine telemetry, hands-free safety reporting, and French/English/Mandarin tender & customs compliance.",
    problemSolved:
      "Heavy industrial corridors lose millions annually to unscheduled haul-fleet downtime, paper safety logs trapped in binders, and slow trilingual contract reconciliation.",
    capabilities: [
      "Hands-free voice safety incident capture in noisy pit & rail environments",
      "Trilingual (French / English / Mandarin) technical tender & HS-code extraction",
      "Predictive anomaly alerts correlating vibration, oil analysis, and operator logs",
      "Air-gapped site server deployment for zero-connectivity industrial camps",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-doc-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "Cross-Border Technical Multilingual"],
    deploymentMode: "Air-Gapped On-Premise or Zero-Retention VPC",
    metricsLabel: "Multilingual port & rail compliance",
    featuredOnHome: true,
  },
  {
    id: "wuriemed",
    name: "WurieMed",
    category: "Healthcare",
    status: "Pilot Ready",
    tagline: "Voice-to-EHR clinical scribe, symptom triage, and offline medical pre-screening.",
    summary:
      "Empowers doctors, midwives, and community clinicians to document patient encounters in spoken languages and run diagnostic triage even when facilities go offline.",
    problemSolved:
      "Overburdened clinics spend hours manually transcribing paper registers and lack specialist decision support in low-bandwidth zones.",
    capabilities: [
      "Ambient consultation scribe turning spoken triage into structured SOAP notes",
      "Offline-capable symptom triage and protocol checklist on standard clinic laptops",
      "Medical imaging pre-screening assistant for chest X-ray and microscopy slides",
      "Strict patient privacy with local-first storage and zero third-party retention",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-edge-3b-q4", "wurie-doc-v1"],
    languages: ["Auto-Detect", "Spoken Clinical & Local Dialects"],
    deploymentMode: "Offline Edge & Institutional Private Cloud",
    metricsLabel: "100% offline-capable triage",
    featuredOnHome: true,
  },
  {
    id: "wurieterra",
    name: "WurieTerra",
    category: "Climate",
    status: "In Research",
    tagline: "Satellite & drone vision for industrial ESG, watershed monitoring, and deforestation-free crops.",
    summary:
      "Combines multi-spectral orbital imagery and drone surveys to monitor mine site rehabilitation, water turbidity, and deforestation-free cocoa, cashew, and coffee traceability.",
    problemSolved:
      "Manual environmental audits across vast watersheds and export cooperatives are slow, costly, and unable to deliver continuous compliance evidence.",
    capabilities: [
      "Automated tailing-pond, sediment plume, and riparian canopy change detection",
      "Polygon-level deforestation verification for cocoa, cashew, and coffee exports",
      "Drone orthomosaic ingestion for progressive site reclamation scoring",
      "Automated bilingual ESG audit briefs generated from satellite change vectors",
    ],
    modelsUsed: ["wurie-doc-v1", "wurie-llm-70b"],
    languages: ["French", "English"],
    deploymentMode: "Sovereign Cloud & Geospatial API",
    metricsLabel: "10m Sentinel + sub-5cm drone fusion",
    featuredOnHome: true,
  },
  {
    id: "wurietutor",
    name: "WurieTutor",
    category: "Education & Media",
    status: "Live Beta",
    tagline: "Bilingual STEM, coding, and industrial safety simulator for students and technicians.",
    summary:
      "Interactive Socratic tutor and safety scenario simulator helping students, university engineers, and heavy-equipment apprentices master technical skills across languages.",
    problemSolved:
      "Technical textbooks and safety certifications rarely bridge academic terminology with the everyday spoken languages trainees think in.",
    capabilities: [
      "Step-by-step math, physics, and Python tutoring with voice explanations",
      "Interactive industrial lockout-tagout and rail safety simulation drills",
      "Offline tablet packs for technical institutes and campus labs",
      "Instructor cohort dashboards tracking mastery without invasive tracking",
    ],
    modelsUsed: ["wurie-edge-3b-q4", "wurie-speech-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "Multilingual STEM & Safety"],
    deploymentMode: "Cloud & Offline Campus Appliance",
    metricsLabel: "Multilingual STEM & safety drills",
  },
  {
    id: "wuriestudio",
    name: "WurieStudio",
    category: "Education & Media",
    status: "Early Access",
    tagline: "Automated audio/video translation and natural prosody dubbing across global and regional languages.",
    summary:
      "Enables broadcasters, educators, public-health teams, and media studios to translate and dub video or radio assets into natural spoken voices with preserved tone and timing.",
    problemSolved:
      "Essential technical, medical, and civic media stays locked in single languages while global audiences rely on radio and mobile video in their native tongues.",
    capabilities: [
      "Multi-speaker diarization and prosody-preserving neural voice dubbing",
      "Time-aligned subtitle generation across global and regional scripts",
      "Custom glossary lock for medical, agricultural, and safety terms",
      "Batch audio rendering for broadcast and field distribution",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "Global & Regional Dubbing"],
    deploymentMode: "Managed Studio Cloud & Batch API",
    metricsLabel: "Natural prosody dubbing",
  },
];

export const DEPLOYMENT_MODES: DeploymentMode[] = [
  {
    id: "cloud",
    name: "Cloud Sovereign API",
    audience: "Startups, SaaS builders, & research teams",
    residency: "Dedicated Sovereign Cloud POPs",
    latencyTarget: "210–250 ms TTFT",
    hardware: "Managed H100 / L40S inference clusters",
    retentionPolicy: "30-day opt-out or instant zero-retention header",
    compliance: "TLS 1.3 · SOC2-aligned controls",
  },
  {
    id: "zdr",
    name: "Zero-Data-Retention Enterprise",
    audience: "Hospitals, telecoms, & logistics operators",
    residency: "Dedicated single-tenant enterprise VPC",
    latencyTarget: "< 180 ms dedicated throughput",
    hardware: "Isolated GPU pool with hardware KMS",
    retentionPolicy: "0 bytes persisted; ephemeral RAM-only inference",
    compliance: "Strict data sovereignty + cryptographic audit logs",
  },
  {
    id: "onprem",
    name: "Air-Gapped On-Premise",
    audience: "Mining camps, rail corridors, & ministries",
    residency: "100% customer data center / site bunker",
    latencyTarget: "Local LAN (< 45 ms)",
    hardware: "Signed OCI containers (2× L40S or 4× A100)",
    retentionPolicy: "Zero external network calls ever",
    compliance: "Offline license & cryptographic checksums",
  },
];

export const WORK_AGENTS: WorkAgentBlueprint[] = [
  {
    id: "ivr",
    name: "Voice IVR Agents",
    channel: "SIP / GSM Telephony",
    summary:
      "Turn legacy DTMF phone menus into natural conversational dispatchers with automatic language and dialect detection.",
    steps: [
      "Inbound SIP Call",
      "WurieSpeech Streaming ASR",
      "WurieLLM Policy Router",
      "Neural TTS Response",
    ],
    avgThroughput: "220 ms turn-taking",
  },
  {
    id: "whatsapp",
    name: "WhatsApp Enterprise Agents",
    channel: "WhatsApp Business Voice + Text",
    summary:
      "Accept 60-second multilingual voice notes from field crews or technicians, run ERP lookups, and reply in voice or structured text.",
    steps: [
      "Voice Note Ingest",
      "Dialect Detection",
      "ERP / Safety Ticket Sync",
      "Multilingual Voice Reply",
    ],
    avgThroughput: "1.4s end-to-end",
  },
  {
    id: "docpipe",
    name: "Document Extraction Pipelines",
    channel: "S3 / Watch Folder / Email",
    summary:
      "Ingest scanned customs declarations, weighbridge tickets, and clinic logs into typed JSON validated against your schema.",
    steps: [
      "Skew & Scan Normalize",
      "WurieDoc Vision Parse",
      "Schema & Checksum Verify",
      "Webhook / ERP Push",
    ],
    avgThroughput: "640 ms per page",
  },
];

export interface CodeSnippetMap {
  python: string;
  javascript: string;
  curl: string;
}

export function buildTokenFactorySnippets(
  apiKey: string
): Record<"chat" | "audio", CodeSnippetMap> {
  const safeKey = apiKey || "wurie_sk_live_7f4a9c2e81b04d318a91";
  return {
    chat: {
      python: `from openai import OpenAI

client = OpenAI(
    base_url="https://api.wurieai.com/v1",
    api_key="${safeKey}"
)

response = client.chat.completions.create(
    model="wurie-llm-70b",
    messages=[
        {"role": "system", "content": "Respond concisely with bilingual operational safety steps."},
        {"role": "user", "content": "Summarize shift handover risks for rail corridor sector 4."}
    ],
    extra_headers={"X-Wurie-Retention": "zero"}
)

print(response.choices[0].message.content)`,
      javascript: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://api.wurieai.com/v1",
  apiKey: "${safeKey}",
  defaultHeaders: { "X-Wurie-Retention": "zero" },
});

const completion = await client.chat.completions.create({
  model: "wurie-llm-70b",
  messages: [
    { role: "system", content: "Respond concisely for maritime terminal dispatch." },
    { role: "user", content: "Verify customs manifest codes for berth 3 bulk vessel." },
  ],
});

console.log(completion.choices[0].message.content);`,
      curl: `curl https://api.wurieai.com/v1/chat/completions \\
  -H "Authorization: Bearer ${safeKey}" \\
  -H "Content-Type: application/json" \\
  -H "X-Wurie-Retention: zero" \\
  -d '{
    "model": "wurie-llm-70b",
    "messages": [
      {"role": "user", "content": "Translate safety alert into Pular and Susu."}
    ]
  }'`,
    },
    audio: {
      python: `from openai import OpenAI

client = OpenAI(
    base_url="https://api.wurieai.com/v1",
    api_key="${safeKey}"
)

with open("field_voice_note.ogg", "rb") as audio_file:
    transcript = client.audio.transcriptions.create(
        model="wurie-speech-v1",
        file=audio_file,
        language="auto",  # Auto-detects spoken language and code-switching
        response_format="verbose_json"
    )

print(transcript.text)`,
      javascript: `import fs from "node:fs";
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://api.wurieai.com/v1",
  apiKey: "${safeKey}",
});

const transcript = await client.audio.transcriptions.create({
  model: "wurie-speech-v1",
  file: fs.createReadStream("./clinic_intake.wav"),
  response_format: "verbose_json",
});

console.log(transcript.text);`,
      curl: `curl https://api.wurieai.com/v1/audio/transcriptions \\
  -H "Authorization: Bearer ${safeKey}" \\
  -F file="@field_voice_note.ogg" \\
  -F model="wurie-speech-v1" \\
  -F response_format="verbose_json"`,
    },
  };
}

export interface PlaygroundChatSample {
  id: string;
  label: string;
  language: "French" | "Pular" | "Susu" | "Maninka" | "English";
  prompt: string;
  voiceTranscript: string;
  response: string;
  models: string;
  latencyMs: number;
}

export const PLAYGROUND_CHAT_SAMPLES: PlaygroundChatSample[] = [
  {
    id: "mining-safety",
    label: "Mining Safety Report",
    language: "French",
    prompt:
      "Rapport vocal secteur Nord-4 : fuite hydraulique détectée sur le tombereau HT-408 près de la rampe 3. Action immédiate ?",
    voiceTranscript:
      "Ici chef d'équipe secteur Nord-4, le camion HT-408 perd de l'huile hydraulique à la rampe 3, zone glissante.",
    response:
      "Alerte critique enregistrée (Secteur Nord-4 · HT-408).\n\n1. Immobilisation immédiate : Coupez le moteur du tombereau HT-408 et activez les freins de stationnement + cales de roue.\n2. Périmètre Rampe 3 : Posez les cônes à 25m en amont et déviez les convois vers la voie B.\n3. Dispatch maintenance : Bon d'intervention #MNT-408 généré pour l'équipe hydraulique avec kit absorbant hydrocarbures.\n4. Journal HSE : Incident horodaté en mode hors-ligne et prêt pour synchronisation superviseur.",
    models: "wurie-speech-v1 + wurie-llm-70b",
    latencyMs: 228,
  },
  {
    id: "rural-triage",
    label: "Clinical Triage (Pular)",
    language: "Pular",
    prompt:
      "Jom suudu ina jogii nguleeki 39.2°C balɗe tati, ina ɓeydoo ɓuuɓde e nder jemma. Hol ko haani ƴeewteede ko yaawi?",
    voiceTranscript:
      "Gorko oo ina jogii nguleeki mawki gila altine, omo welaa ko ñaami, omo ɗaanoo no feewi.",
    response:
      "Ciimtol ƴeewndo adanngo (WurieMed Triage · Offline Edge) :\n\n• Ƴeewndo jaawngo : Waɗ TDR paludisme (RDT) e ƴeewndo ƴiiƴam ko yaawi.\n• Maandeeji kulɓiniiɗi : Ƴeew so tawii ina woodi tuutde, ŋakkere ndiyam e ɓanndu, walla muusol daande.\n• Ballal adanngal : Njaram SRO (ORS) e ustaade nguleeki so tawii ko doktoor jaɓi.\n• Note clinique générée en français : Fièvre persistante 39.2°C (J3), asthénie — TDR prioritaire.",
    models: "wurie-speech-v1 + wurie-edge-3b-q4",
    latencyMs: 194,
  },
  {
    id: "voice-translation",
    label: "Port Voice Translation (Susu)",
    language: "Susu",
    prompt:
      "Traduire et résumer cette note vocale du terminal portuaire (Susu → Français & Anglais) : 'Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ.'",
    voiceTranscript:
      "Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ.",
    response:
      "Transcription Susu détectée (Confiance 98.4%) :\n« Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ. »\n\n• Traduction Français : « Le conteneur est au quai 4, mais son manifeste de tonnage est manquant ; veuillez envoyer le document. »\n• English Translation : \"The container is at Berth 4, its tonnage manifest is missing; please dispatch the paperwork.\"",
    models: "wurie-speech-v1 + wurie-llm-14b",
    latencyMs: 245,
  },
  {
    id: "maninka-agro",
    label: "Agronomy Advisory (Maninka)",
    language: "Maninka",
    prompt:
      "Sanji bɛ na tuma min na, an ka kan ka kɛnɛya kɛ di kafe ni kaju yiriw la?",
    voiceTranscript:
      "Sanji bɛ taa ka bɛn, an bɛ kaju yiriw ladon cogo di?",
    response:
      "Laadilikan sɛnɛkɛlaw ye (WurieChat Maninka) :\n\n1. Sɛnɛ kɛnɛya (Kaju & Kafe) : A ka kan ka bin juguw bɔ yiriw kɔrɔ sani sanji bɛɛ ka ben, ka nɔgɔya la yiri kɔrɔ.\n2. Sanji sira : A bɛ sira dɔw labɛn jii ka taa, janko jii kana jɔ yiri juw la.\n3. Traçabilité WurieTerra : Enregistrez les coordonnées de la parcelle hors ligne pour la conformité export sans déforestation.",
    models: "wurie-speech-v1 + wurie-llm-70b",
    latencyMs: 238,
  },
  {
    id: "english-port",
    label: "Terminal Operations Notice",
    language: "English",
    prompt:
      "Draft an urgent bilingual shift notice (English + French) for deepwater terminal conveyor belt preventive maintenance at 02:00 UTC.",
    voiceTranscript:
      "Schedule preventive belt splice inspection at maritime terminal jetty two at 02:00 UTC.",
    response:
      "TERMINAL OPERATIONS NOTICE — JETTY 2 CONVEYOR\n\n[EN] Preventive Maintenance Window: 02:00–04:30 UTC. Lockout-Tagout (LOTO) mandatory on Drive Station B4 prior to splice inspection. Vessel loading resumes 04:45 UTC.\n\n[FR] Fenêtre de maintenance préventive : 02h00–04h30 UTC. Consignation LOTO obligatoire sur la station d'entraînement B4 avant l'inspection de jonction. Reprise du chargement navire à 04h45 UTC.",
    models: "wurie-llm-70b",
    latencyMs: 215,
  },
];

export interface PlaygroundDocSample {
  id: string;
  title: string;
  docType: string;
  sourceMeta: string;
  rawText: string;
  extractedJson: Record<string, unknown>;
  confidence: string;
  latencyMs: number;
}

export const PLAYGROUND_DOC_SAMPLES: PlaygroundDocSample[] = [
  {
    id: "customs-manifest",
    title: "Port Customs Manifest PDF",
    docType: "Maritime Manifest · French / English / Chinese",
    sourceMeta: "Scan 240 DPI · Deepwater Bulk Terminal · Stamp Detected",
    rawText: `DEEPWATER PORT AUTHORITY — MANIFESTE CARGO / 货物舱单
Navire / Vessel: MV NIMBA HORIZON (IMO 9842110)
Quai / Berth: Mineral Bulk Terminal Berth 3 | Date: 2026-11-18
Consignataire: Meridian Maritime & Logistics SA
Lot #1: 42x Vérins Hydrauliques Komatsu HD785 | Code SH: 8412.21.00 | Poids: 18,450 kg | Valeur CIF: 214,800 USD
Lot #2: 12x Capteurs Vibration Rail-S1 (标准件) | Code SH: 9031.80.90 | Poids: 420 kg
Visa Douane: VERIFIE - BRIGADE PORTUAIRE #MP-TRM-09`,
    extractedJson: {
      document_type: "maritime_customs_manifest",
      terminal: "Deepwater Bulk Terminal",
      vessel: { name: "MV NIMBA HORIZON", imo: "9842110", berth: "Berth 3" },
      consignee: "Meridian Maritime & Logistics SA",
      clearance_date: "2026-11-18",
      languages_detected: ["fr", "en", "zh"],
      line_items: [
        {
          lot: 1,
          description: "Vérins Hydrauliques Komatsu HD785",
          quantity: 42,
          hs_code: "8412.21.00",
          weight_kg: 18450,
          cif_usd: 214800,
        },
        {
          lot: 2,
          description: "Capteurs Vibration Rail-S1",
          quantity: 12,
          hs_code: "9031.80.90",
          weight_kg: 420,
        },
      ],
      customs_stamp: { verified: true, office_code: "MP-TRM-09" },
    },
    confidence: "99.1%",
    latencyMs: 610,
  },
  {
    id: "mine-inspection",
    title: "Mine Equipment Inspection Log",
    docType: "Field Safety & Maintenance Form · Handwritten + Printed",
    sourceMeta: "Mobile Camera Capture · Rail Corridor Sector 4",
    rawText: `FICHE D'INSPECTION JOURNALIÈRE — ENGINS LOURDS
Site: Corridor Ferroviaire Km 142 | Équipe: B-Matin
Engin: Pelleteuse CAT 395 (#EXC-19) | Compteur Horaire: 14,822 h
[✓] Niveau huile moteur: Nominal
[!] Pression circuit auxiliaire: 192 bar (seuil min 210 bar) - Suintement raccord B
[✓] Extincteur cabine: Scellé valide 08/2027
Note manuscrite chef poste: "Remplacer flexible haute pression avant poste de nuit. Pular alert: ɗaɗol nebam ina siimta."
Statut recommandé: MAINTENANCE REQUISE`,
    extractedJson: {
      document_type: "heavy_equipment_inspection",
      site: "Corridor Ferroviaire Km 142",
      shift: "B-Matin",
      asset: { type: "CAT 395 Excavator", id: "EXC-19", engine_hours: 14822 },
      checks: [
        { system: "engine_oil_level", status: "nominal" },
        {
          system: "auxiliary_hydraulic_pressure",
          status: "warning",
          measured_bar: 192,
          threshold_min_bar: 210,
          note: "Suintement raccord B",
        },
        { system: "cab_extinguisher", status: "nominal", valid_until: "2027-08" },
      ],
      handwritten_note_normalized:
        "Replace high-pressure hose before night shift (oil line weeping).",
      dispatch_action: "MAINTENANCE_REQUIRED",
    },
    confidence: "97.8%",
    latencyMs: 675,
  },
  {
    id: "clinic-prescription",
    title: "Clinic Prescription Scan",
    docType: "Handwritten Primary Care Intake · French + Medical Shorthand",
    sourceMeta: "Flatbed Scan 200 DPI · Regional Health Center",
    rawText: `CENTRE DE SANTÉ COMMUNAUTAIRE — UNITÉ TRIAGE
Patient ID: RT-2026-4418 | Âge: 34 ans | Poids: 68 kg | T°: 38.9°C
Motif: Fièvre intermittente 48h, céphalées. TDR Paludisme: POSITIF (+)
Ordonnance:
1. Artéméther / Luméfantrine 20/120 mg — 4 comp. x 2/j pendant 3 jours (avec repas)
2. Paracétamol 1000 mg — 1 comp. si T° > 38.5°C (max 3/j)
Contrôle clinique J+3 si persistance fièvre.`,
    extractedJson: {
      document_type: "clinical_prescription",
      facility: "Centre de Santé Communautaire — Unité Triage",
      patient: { id: "RT-2026-4418", age_years: 34, weight_kg: 68 },
      vitals: { temperature_c: 38.9 },
      diagnostics: [{ test: "TDR Paludisme (RDT)", result: "POSITIVE" }],
      medications: [
        {
          name: "Artemether / Lumefantrine",
          strength: "20/120 mg",
          dosage: "4 tablets twice daily",
          duration_days: 3,
          instruction: "Take with meal",
        },
        {
          name: "Paracetamol",
          strength: "1000 mg",
          dosage: "1 tablet PRN if temp > 38.5°C (max 3/day)",
        },
      ],
      follow_up: "Day +3 clinical review if fever persists",
    },
    confidence: "98.6%",
    latencyMs: 590,
  },
];
