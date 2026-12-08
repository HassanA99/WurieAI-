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
    title: "Acoustic, Script, and Vision Weights Built for Field Noise",
    summary:
      "Models trained directly on tonal West African speech, Adlam and N'Ko orthography, low-DPI customs manifests, and offline clinic workstations.",
    items: [
      {
        name: "WurieSpeech ASR & TTS",
        code: "wurie-speech-v1",
        detail:
          "Sub-250ms streaming speech recognition and synthesis built for Pular, Susu, Maninka, Krio, French, English, and natural mid-sentence switching.",
      },
      {
        name: "WurieDoc Vision OCR",
        code: "wurie-doc-v1",
        detail:
          "Layout parser turning folded customs manifests, handwritten clinic charts, and stamped safety logs into typed JSON.",
      },
      {
        name: "WurieEdge Quantized",
        code: "wurie-edge-3b-q4",
        detail:
          "2B–4B quantized weights running locally on Android phones and district clinic laptops with zero cellular signal.",
      },
      {
        name: "WurieLLM & Script Engine",
        code: "wurie-llm-70b",
        detail:
          "Multilingual reasoning across Latin, Adlam (𞤀𞤣𞤤𞤢𞤥), and N'Ko (ߒߞߏ), aligned to maritime HS-codes, rail HSE safety, and clinical protocols.",
      },
    ],
    route: "/models",
    ctaLabel: "Inspect Model Specs",
  },
  {
    id: "factory",
    index: "02",
    tabLabel: "02. Token Factory",
    title: "OpenAI-Compatible Endpoints & Sovereign Cluster Custody",
    summary:
      "Drop-in SDK routing paired with zero-retention headers, WhatsApp & SIP agents, and air-gapped site containers inside your own network.",
    items: [
      {
        name: "OpenAI-Compatible Gateway",
        code: "api.wurieai.com/v1",
        detail:
          "Point existing Python or TypeScript SDKs to Wurie endpoints for chat, native script conversion, speech, and document JSON.",
      },
      {
        name: "Wurie Work Agents",
        code: "agents.wurieai.com",
        detail:
          "Turn spoken hotline calls, WhatsApp field voice notes, and port manifest queues into clean ERP and safety tickets.",
      },
      {
        name: "On-Site Server Containers",
        code: "wurie-onprem-oci",
        detail:
          "Signed OCI bundles running inside mining camps, hospital intranets, or ministries with zero outbound calls.",
      },
      {
        name: "Terminology & Dialect Adapters",
        code: "lora-domain-kit",
        detail:
          "Adapt voice recognition and extraction to fleet callsigns, clinic shorthand, and port tariffs in hours.",
      },
    ],
    route: "/platform",
    ctaLabel: "Explore Token Factory",
  },
  {
    id: "apps",
    index: "03",
    tabLabel: "03. WurieApps",
    title: "Software Used Across Clinics, Ports & Rail Lines",
    summary:
      "Practical tools for heavy logistics, primary care triage, watershed monitoring, and technician training.",
    items: [
      {
        name: "Wuuri & WurieStudio",
        code: "Workspace · Dubbing",
        detail:
          "Voice and script workspace with Adlam/N'Ko conversion and time-aligned audio dubbing for radio and health broadcasts.",
      },
      {
        name: "WurieOps",
        code: "Mining · Rail · Port",
        detail:
          "Truck fault alerts, hands-free safety logs, and French/English/Mandarin customs manifest verification.",
      },
      {
        name: "WurieMed",
        code: "Clinical Intake",
        detail:
          "Spoken consultation notes turned into SOAP charts, offline triage checklists, and local-first patient privacy.",
      },
      {
        name: "WurieTerra",
        code: "Satellite · ESG",
        detail:
          "Satellite and drone imagery tracking river buffers, mine reclamation, and deforestation-free farm plots.",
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
    subtitle: "Multilingual Speech Recognition & Natural Voice",
    modelId: "wurie-speech-v1",
    summary:
      "Trained on everyday West African accents, mid-sentence language switching, and noisy sites where generic speech models drop words.",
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
      "Voice-first clinic intake and triage",
      "Multilingual phone hotlines",
    ],
  },
  {
    id: "wuriedoc",
    name: "WurieDoc v1",
    subtitle: "Multilingual Layout & Document Vision",
    modelId: "wurie-doc-v1",
    summary:
      "Reads folded customs manifests, bilingual tenders, receipts, and handwritten clinic registers directly into structured JSON.",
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
    subtitle: "Compact Offline Field Weights",
    modelId: "wurie-edge-3b-q4",
    summary:
      "Compact 2B to 4B quantized models so field inspectors, midwives, and agronomists run voice transcription and checklists without internet.",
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
    subtitle: "Domain Reasoning & Technical Writing",
    modelId: "wurie-llm-70b",
    summary:
      "Instruction-tuned multilingual reasoning aligned to port customs rules, mining SOPs, clinic protocols, and Adlam/N'Ko writing.",
    latencyLabel: "240 ms TTFT",
    footprintLabel: "14B & 70B Dense",
    languages: ["Auto-Detect", "Global & Regional Languages", "Tool Calling"],
    specs: [
      { parameter: "Model Identifiers", value: "wurie-llm-14b / wurie-llm-70b" },
      { parameter: "Time to First Token", value: "240 ms (dedicated cluster)" },
      { parameter: "Context Length", value: "128,000 tokens" },
      { parameter: "Tool Calling", value: "Strict JSON function calling" },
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
    tagline: "Talk or write in Pular, Susu, Maninka, Krio, French, and English, including Adlam and N'Ko.",
    summary:
      "Speak or type the way you normally talk, switching between languages mid-sentence, and get clear answers, code, or Adlam and N'Ko text.",
    problemSolved:
      "Mainstream assistants often stumble on Guinean accents, lack native Adlam and N'Ko support, and cannot be paid for locally in GNF.",
    capabilities: [
      "Hands-free voice transcription and playback across regional accents",
      "Unicode Adlam (𞤀𞤣𞤤𞤢𞤥) and N'Ko (ߒߞߏ) writing plus instant transliteration",
      "Reads PDFs, berth manifests, field photos, and handwritten slips",
      "Free ad-supported browser mode or prepaid GNF packs via Orange Money",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-llm-70b"],
    languages: ["Pular", "Susu", "Maninka", "Krio", "French", "English"],
    deploymentMode: "Web & Mobile (Free or Orange Money)",
    metricsLabel: "Fast voice & script reply",
    featuredOnHome: true,
  },
  {
    id: "wurieops",
    name: "WurieOps",
    category: "Industry",
    status: "Enterprise Pilot",
    tagline: "Spoken truck safety checks, fleet alerts, and port manifest verification.",
    summary:
      "Made for mining rail corridors and deepwater terminals. Connects equipment telemetry, spoken shift notes, and French/English/Chinese cargo manifests.",
    problemSolved:
      "Operations teams lose hours to unscheduled haul-truck downtime, paper safety logs stuck in binders, and slow trilingual customs checks.",
    capabilities: [
      "Hands-free voice safety capture calibrated for 88 dB pit and rail environments",
      "Trilingual (French / English / Mandarin) technical tender and HS-code extraction",
      "Fault alerts tying vibration spikes and oil pressure to field operator notes",
      "Local site server containers for camps without external connectivity",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-doc-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "French / English / Mandarin", "Pular / Susu"],
    deploymentMode: "Local Site Server or Private VPC",
    metricsLabel: "Port & rail manifest checks",
    featuredOnHome: true,
  },
  {
    id: "wuriemed",
    name: "WurieMed",
    category: "Healthcare",
    status: "Pilot Ready",
    tagline: "Spoken patient notes, offline triage guides, and handwritten clinic records.",
    summary:
      "Helps doctors, nurses, and midwives write consultation charts in local languages and review triage protocols even when the clinic has no signal.",
    problemSolved:
      "Busy clinics lose hours copying paper registers by hand and run without reference decision support when mobile networks drop.",
    capabilities: [
      "Consultation scribe turning spoken triage in Pular, Susu, or French into SOAP notes",
      "Offline symptom triage and dosage checklists on standard clinic laptops",
      "Reads handwritten prescriptions and lab slips into clinic registers",
      "Local-first patient storage with zero outside data retention",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-edge-3b-q4", "wurie-doc-v1"],
    languages: ["Pular", "Susu", "Maninka", "French", "English"],
    deploymentMode: "Offline Laptop & Clinic Server",
    metricsLabel: "100% offline triage ready",
    featuredOnHome: true,
  },
  {
    id: "wurieterra",
    name: "WurieTerra",
    category: "Climate",
    status: "In Research",
    tagline: "Satellite and drone checks for river buffers, mine cleanup, and farm plots.",
    summary:
      "Uses satellite imagery and drone surveys to check mine rehabilitation, river turbidity, and deforestation-free cocoa, cashew, and coffee plots.",
    problemSolved:
      "Manual environmental audits across wide watersheds and farm cooperatives take months and cost too much to repeat regularly.",
    capabilities: [
      "Tailing-pond, sediment plume, and riverbank canopy change checks",
      "Polygon-level deforestation verification for cocoa, cashew, and coffee exports",
      "Drone orthomosaic ingestion for progressive site reclamation scoring",
      "Bilingual ESG audit briefs generated from satellite change vectors",
    ],
    modelsUsed: ["wurie-doc-v1", "wurie-llm-70b"],
    languages: ["French", "English"],
    deploymentMode: "Private Cloud & Geospatial API",
    metricsLabel: "10m Sentinel + drone fusion",
    featuredOnHome: true,
  },
  {
    id: "wurietutor",
    name: "WurieTutor",
    category: "Education & Media",
    status: "Live Beta",
    tagline: "Bilingual STEM, coding, and safety training for students and apprentices.",
    summary:
      "Step-by-step tutor and safety drill simulator helping university students and heavy-equipment apprentices learn technical concepts in everyday speech.",
    problemSolved:
      "Technical textbooks rarely connect academic terminology with the everyday spoken languages trainees actually think in.",
    capabilities: [
      "Step-by-step math, physics, and Python tutoring with voice explanations",
      "Interactive industrial lockout-tagout and rail safety simulation drills",
      "Offline tablet packs for technical institutes and campus labs",
      "Instructor cohort dashboards without invasive tracking",
    ],
    modelsUsed: ["wurie-edge-3b-q4", "wurie-speech-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "Multilingual STEM & Safety"],
    deploymentMode: "Web & Offline Campus Server",
    metricsLabel: "Multilingual STEM & safety drills",
  },
  {
    id: "wuriestudio",
    name: "WurieStudio",
    category: "Education & Media",
    status: "Early Access",
    tagline: "Audio and video translation and natural dubbing across regional languages.",
    summary:
      "Helps broadcasters, educators, and health teams translate and dub radio or video clips into natural spoken regional voices while keeping speaker tone.",
    problemSolved:
      "Practical medical, farm, and civic broadcasts often stay trapped in one language while local listeners rely on radio in their own tongue.",
    capabilities: [
      "Multi-speaker diarization and prosody-preserving voice dubbing",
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
    name: "Regional Cloud API",
    audience: "Startups, builders, & research teams",
    residency: "Managed Cloud Endpoints",
    latencyTarget: "210–250 ms TTFT",
    hardware: "Managed H100 / L40S inference clusters",
    retentionPolicy: "30-day opt-out or instant zero-retention header",
    compliance: "TLS 1.3 · SOC2-aligned controls",
  },
  {
    id: "zdr",
    name: "Zero-Data-Retention Private VPC",
    audience: "Hospitals, telecoms, & port operators",
    residency: "Single-tenant private VPC",
    latencyTarget: "< 180 ms dedicated throughput",
    hardware: "Isolated GPU pool with customer KMS",
    retentionPolicy: "0 bytes stored; RAM-only request handling",
    compliance: "Private hosting + audit logs",
  },
  {
    id: "onprem",
    name: "Offline Site Server",
    audience: "Mining camps, rail corridors, & clinics",
    residency: "100% customer data center / site bunker",
    latencyTarget: "Local LAN (< 45 ms)",
    hardware: "Signed OCI containers (2× L40S or 4× A100)",
    retentionPolicy: "Zero external network calls ever",
    compliance: "Offline license & checksum verification",
  },
];

export const WORK_AGENTS: WorkAgentBlueprint[] = [
  {
    id: "ivr",
    name: "Voice Hotline Agents",
    channel: "SIP / GSM Telephony",
    summary:
      "Replace rigid keypad phone trees with spoken dispatchers that understand Pular, Susu, Maninka, Krio, French, and English directly over cellular calls.",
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
    name: "WhatsApp Field Dispatchers",
    channel: "WhatsApp Business Voice + Text",
    summary:
      "Ingest 60-second voice notes from haul drivers or community health workers, sync ERP or triage tickets, and answer back in clear voice or text.",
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
      "Parse scanned customs declarations, weighbridge tickets, and clinic registers into strict JSON validated against your schema.",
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
  const safeKey = apiKey || "wurie_sk_live_YOUR_API_KEY";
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
Quai / Berth: Mineral Bulk Terminal Berth 3 | Date: 2027-01-18
Consignataire: Meridian Maritime & Logistics SA
Lot #1: 42x Vérins Hydrauliques Komatsu HD785 | Code SH: 8412.21.00 | Poids: 18,450 kg | Valeur CIF: 214,800 USD
Lot #2: 12x Capteurs Vibration Rail-S1 (标准件) | Code SH: 9031.80.90 | Poids: 420 kg
Visa Douane: VERIFIE - BRIGADE PORTUAIRE #MP-TRM-09`,
    extractedJson: {
      document_type: "maritime_customs_manifest",
      terminal: "Deepwater Bulk Terminal",
      vessel: { name: "MV NIMBA HORIZON", imo: "9842110", berth: "Berth 3" },
      consignee: "Meridian Maritime & Logistics SA",
      clearance_date: "2027-01-18",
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
Patient ID: RT-2027-4418 | Âge: 34 ans | Poids: 68 kg | T°: 38.9°C
Motif: Fièvre intermittente 48h, céphalées. TDR Paludisme: POSITIF (+)
Ordonnance:
1. Artéméther / Luméfantrine 20/120 mg — 4 comp. x 2/j pendant 3 jours (avec repas)
2. Paracétamol 1000 mg — 1 comp. si T° > 38.5°C (max 3/j)
Contrôle clinique J+3 si persistance fièvre.`,
    extractedJson: {
      document_type: "clinical_prescription",
      facility: "Centre de Santé Communautaire — Unité Triage",
      patient: { id: "RT-2027-4418", age_years: 34, weight_kg: 68 },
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
