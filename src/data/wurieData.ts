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
    title: "Fast Models for Everyday Tasks, Files, and Spoken Notes",
    summary:
      "Models trained to reason through multi-step tasks, read messy documents, handle multiple scripts, and run locally when connectivity drops.",
    items: [
      {
        name: "WurieLLM & Agent Core",
        code: "wurie-llm-70b",
        detail:
          "General-purpose planning, coding, writing, and multi-script output across English, French, Pular, Susu, Maninka, Krio, Adlam (𞤀𞤣𞤤𞤢𞤥), and N'Ko (ߒߞߏ).",
      },
      {
        name: "WurieSpeech ASR & TTS",
        code: "wurie-speech-v1",
        detail:
          "Sub-250ms streaming voice transcription and playback built for natural accents, noisy rooms, and mid-sentence language switching.",
      },
      {
        name: "WurieDoc Vision OCR",
        code: "wurie-doc-v1",
        detail:
          "Layout parser turning skewed PDFs, expense receipts, supplier invoices, and handwritten forms into clean JSON.",
      },
      {
        name: "WurieEdge Quantized",
        code: "wurie-edge-3b-q4",
        detail:
          "Compact 2B to 4B models that run right on ordinary laptops and Android phones with zero internet connection.",
      },
    ],
    route: "/models",
    ctaLabel: "Inspect Model Specs",
  },
  {
    id: "factory",
    index: "02",
    tabLabel: "02. Team Workflows & API",
    title: "OpenAI-Compatible Endpoints & Zero-Retention Hosting",
    summary:
      "Drop-in SDK routing paired with optional zero-retention headers, scheduled team workflows, WhatsApp sync, and private site containers.",
    items: [
      {
        name: "OpenAI-Compatible Gateway",
        code: "api.wurieai.com/v1",
        detail:
          "Point existing Python or TypeScript SDKs to Wurie endpoints for chat, multi-step agents, speech, script conversion, and document JSON.",
      },
      {
        name: "Wurie Work Agents",
        code: "agents.wurieai.com",
        detail:
          "Turn recurring reports, WhatsApp voice messages, and PDF queues into clean briefs and structured tickets.",
      },
      {
        name: "Private Server Containers",
        code: "wurie-onprem-oci",
        detail:
          "Signed OCI bundles running inside hospital networks, studios, or company servers with no outbound calls.",
      },
      {
        name: "Terminology & Style Adapters",
        code: "lora-domain-kit",
        detail:
          "Adapt voice transcription and extraction to your internal catalog, technical terms, and formatting rules in hours.",
      },
    ],
    route: "/platform",
    ctaLabel: "Explore API & Workflows",
  },
  {
    id: "apps",
    index: "03",
    tabLabel: "03. WurieApps",
    title: "Everyday Assistance Plus Focused Tools for Real Work",
    summary:
      "Start with Wuuri for free daily work, or open focused tools built for clinic notes, logistics, land monitoring, and training.",
    items: [
      {
        name: "Wuuri & WurieStudio",
        code: "Free Agent · Dubbing",
        detail:
          "Free multi-step assistant for code, writing, receipts, and voice notes, alongside time-aligned audio translation and dubbing.",
      },
      {
        name: "WurieOps",
        code: "Operations · Logistics",
        detail:
          "Equipment fault alerts, hands-free safety logs, and multilingual shipment manifest checks.",
      },
      {
        name: "WurieMed",
        code: "Clinical Intake",
        detail:
          "Spoken consultation notes turned into SOAP charts, offline triage checklists, and local-first patient records.",
      },
      {
        name: "WurieTerra",
        code: "Satellite · ESG",
        detail:
          "Satellite and drone imagery tracking watershed buffers, land recovery, and deforestation-free farm plots.",
      },
    ],
    route: "/apps",
    ctaLabel: "Browse App Suite",
  },
];

export const WURIE_MODELS: WurieModelFamily[] = [
  {
    id: "wuriellm",
    name: "WurieLLM",
    subtitle: "General Agent Reasoning, Coding & Writing",
    modelId: "wurie-llm-70b",
    summary:
      "Handles multi-step planning, debugging code, clear everyday writing, bilingual tenders, and Latin, Adlam, or N'Ko scripts.",
    latencyLabel: "240 ms TTFT",
    footprintLabel: "14B & 70B Dense",
    languages: ["Auto-Detect", "Global & Regional Languages", "Tool Calling"],
    specs: [
      { parameter: "Model Identifiers", value: "wurie-llm-14b / wurie-llm-70b" },
      { parameter: "Time to First Token", value: "240 ms (managed cluster)" },
      { parameter: "Context Length", value: "128,000 tokens" },
      { parameter: "Tool Calling", value: "Strict JSON function calling" },
      { parameter: "Core Strengths", value: "Planning, Code, Writing, Multilingual" },
      { parameter: "Data Retention", value: "Zero-Retention & On-Prem eligible" },
    ],
    playgroundTab: "chat",
    useCases: [
      "Multi-step coding, bug triage, and pull request reviews",
      "Research briefs, proposals, and client email drafting",
      "Structured summaries across long documents and tables",
    ],
  },
  {
    id: "wuriespeech",
    name: "WurieSpeech v1",
    subtitle: "Multilingual Speech Recognition & Natural Voice",
    modelId: "wurie-speech-v1",
    summary:
      "Built for natural accents, mid-sentence language switching, and noisy rooms where standard voice tools drop words.",
    latencyLabel: "210 ms TTFA",
    footprintLabel: "Streaming & Batch",
    languages: ["Auto-Detect", "Global Languages", "Code-Switching"],
    specs: [
      { parameter: "Model Identifier", value: "wurie-speech-v1" },
      { parameter: "First-Token Latency", value: "210 ms (streaming WebSocket)" },
      { parameter: "Code-Switching", value: "Seamless mid-sentence auto-detection" },
      { parameter: "Noise Floor Tolerance", value: "Up to 88 dB background SNR" },
      { parameter: "TTS Sample Rate", value: "24 kHz neural vocoder" },
      { parameter: "Deployment Footprint", value: "Cloud API · On-Prem GPU" },
    ],
    playgroundTab: "chat",
    useCases: [
      "Voice notes turned directly into clean action lists",
      "Hands-free safety and inspection reporting",
      "Multilingual voice dubbing and support lines",
    ],
  },
  {
    id: "wuriedoc",
    name: "WurieDoc v1",
    subtitle: "Document, Invoice & Receipt Vision",
    modelId: "wurie-doc-v1",
    summary:
      "Reads skewed PDFs, expense receipts, supplier invoices, and handwritten forms directly into clean, typed JSON.",
    latencyLabel: "640 ms / page",
    footprintLabel: "Vision-Language 7B",
    languages: ["Auto-Detect", "Latin, CJK & Arabic Scripts", "Handwriting"],
    specs: [
      { parameter: "Model Identifier", value: "wurie-doc-v1" },
      { parameter: "Throughput", value: "640 ms per A4 page (300 DPI)" },
      { parameter: "Schema Enforcement", value: "Strict JSON Schema + bounding boxes" },
      { parameter: "Multilingual Tables", value: "English / French / Mandarin invoices" },
      { parameter: "Handwriting Support", value: "Cursive notes & receipt totals" },
      { parameter: "Max Resolution", value: "4096 x 4096 tiled patches" },
    ],
    playgroundTab: "doc",
    useCases: [
      "Invoice, purchase order, and expense receipt extraction",
      "Equipment inspection log digitization",
      "Contract clause and deadline extraction",
    ],
  },
  {
    id: "wurieedge",
    name: "WurieEdge",
    subtitle: "Compact Offline Field Weights",
    modelId: "wurie-edge-3b-q4",
    summary:
      "Compact 2B to 4B quantized weights so laptops and Android phones can run dictation, checklists, and writing help with zero internet.",
    latencyLabel: "38 tok/s on Android",
    footprintLabel: "1.9 GB to 2.4 GB RAM",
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
      "Offline clinical triage when Wi-Fi or cell service drops",
      "Local inspection checklists on tablets",
      "Private writing and translation directly on your device",
    ],
  },
];

export const WURIE_APPS: WurieAppItem[] = [
  {
    id: "wuriechat",
    name: "Wuuri",
    category: "Assistant",
    status: "Live Beta",
    tagline: "Free multi-step AI agent for everyday writing, coding, files, and voice notes.",
    summary:
      "Open Wuuri in your browser with no credit card or API key. Plan tasks step by step, debug code, parse receipts, or speak across English, French, Pular, Susu, Maninka, Krio, Adlam, and N'Ko.",
    problemSolved:
      "Good everyday AI agents lock useful work behind monthly paywalls, setup keys, or drop support when users mix languages or lose fast Wi-Fi.",
    capabilities: [
      "Multi-step Agent mode that gathers context, plans, checks its work, and builds reports",
      "Reads messy PDFs, invoices, codebases, and handwritten notes into clean structure",
      "Voice dictation plus Latin, Adlam (𞤀𞤣𞤤𞤢𞤥), and N'Ko (ߒߞߏ) writing",
      "Free browser access funded quietly by clearly labeled text sponsors",
    ],
    modelsUsed: ["wurie-llm-70b", "wurie-speech-v1"],
    languages: ["English", "French", "Pular", "Susu", "Maninka", "Krio"],
    deploymentMode: "Web & Mobile (Free, sponsor-supported)",
    metricsLabel: "Free multi-step agent",
    featuredOnHome: true,
  },
  {
    id: "wurieops",
    name: "WurieOps",
    category: "Industry",
    status: "Enterprise Pilot",
    tagline: "Spoken fleet safety checks, equipment alerts, and shipment document checks.",
    summary:
      "Built for logistics hubs, rail lines, and terminals. Connects equipment telemetry, spoken shift notes, and multilingual shipping manifests.",
    problemSolved:
      "Operations teams lose hours to unscheduled truck downtime, paper safety logs stuck in binders, and slow multi-language customs checks.",
    capabilities: [
      "Hands-free voice safety capture tuned for loud industrial floors",
      "Multilingual technical tender and HS-code extraction",
      "Fault alerts tying vibration spikes and pressure telemetry to operator notes",
      "Local site server containers for facilities without external connectivity",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-doc-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "English / French / Mandarin", "Pular / Susu"],
    deploymentMode: "Local Site Server or Private VPC",
    metricsLabel: "Shipment & safety workflows",
    featuredOnHome: true,
  },
  {
    id: "wuriemed",
    name: "WurieMed",
    category: "Healthcare",
    status: "Pilot Ready",
    tagline: "Spoken patient notes, offline triage guides, and handwritten chart capture.",
    summary:
      "Helps doctors, nurses, and midwives write consultation charts in everyday speech and review triage checklists even when clinic internet drops.",
    problemSolved:
      "Busy clinics lose hours copying paper registers by hand and run without reference decision support when mobile networks drop.",
    capabilities: [
      "Consultation scribe turning spoken triage notes into clean SOAP charts",
      "Offline symptom triage and dosage checklists on standard clinic laptops",
      "Reads handwritten prescriptions and lab slips into clinic registers",
      "Local-first patient storage with zero outside data retention",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-edge-3b-q4", "wurie-doc-v1"],
    languages: ["English", "French", "Pular", "Susu", "Maninka"],
    deploymentMode: "Offline Laptop & Clinic Server",
    metricsLabel: "100% offline triage ready",
    featuredOnHome: true,
  },
  {
    id: "wurieterra",
    name: "WurieTerra",
    category: "Climate",
    status: "In Research",
    tagline: "Satellite and drone checks for river buffers, land recovery, and farm plots.",
    summary:
      "Uses satellite imagery and drone surveys to check site rehabilitation, water runoff, and deforestation-free farm boundaries.",
    problemSolved:
      "Manual environmental audits across wide watersheds and cooperatives take months and cost too much to repeat regularly.",
    capabilities: [
      "Tailings, sediment plume, and riverbank canopy change checks",
      "Polygon-level deforestation checks for commodity exports",
      "Drone orthomosaic ingestion for progressive reclamation scoring",
      "Clear ESG audit briefs generated from satellite change vectors",
    ],
    modelsUsed: ["wurie-doc-v1", "wurie-llm-70b"],
    languages: ["English", "French"],
    deploymentMode: "Private Cloud & Geospatial API",
    metricsLabel: "10m Sentinel + drone fusion",
    featuredOnHome: true,
  },
  {
    id: "wurietutor",
    name: "WurieTutor",
    category: "Education & Media",
    status: "Live Beta",
    tagline: "Step-by-step STEM, coding, and safety coaching for students and apprentices.",
    summary:
      "Interactive tutor and drill coach helping students and technical apprentices learn math, Python, and safety rules in the language they speak daily.",
    problemSolved:
      "Technical textbooks rarely connect formal terms with the everyday spoken explanations learners actually think in.",
    capabilities: [
      "Step-by-step math, physics, and Python tutoring with voice explanations",
      "Interactive lockout-tagout and workshop safety drills",
      "Offline tablet packs for technical institutes and campus labs",
      "Instructor cohort dashboards without invasive tracking",
    ],
    modelsUsed: ["wurie-edge-3b-q4", "wurie-speech-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "Multilingual STEM & Safety"],
    deploymentMode: "Web & Offline Campus Server",
    metricsLabel: "STEM & coding drills",
  },
  {
    id: "wuriestudio",
    name: "WurieStudio",
    category: "Education & Media",
    status: "Early Access",
    tagline: "Audio and video translation and natural dubbing across languages.",
    summary:
      "Helps podcasters, educators, and teams translate and dub audio or video clips into natural spoken voices while keeping speaker pacing.",
    problemSolved:
      "Useful instructional, health, and technical videos often stay locked in a single language because studio dubbing is too slow and expensive.",
    capabilities: [
      "Multi-speaker diarization and pacing-matched voice dubbing",
      "Time-aligned SRT and VTT subtitle generation across scripts",
      "Custom glossary lock for medical, technical, and brand terms",
      "Batch audio rendering for lessons and broadcasts",
    ],
    modelsUsed: ["wurie-speech-v1", "wurie-llm-70b"],
    languages: ["Auto-Detect", "Global & Regional Dubbing"],
    deploymentMode: "Managed Studio Cloud & Batch API",
    metricsLabel: "Time-aligned voice dubbing",
  },
];

export const DEPLOYMENT_MODES: DeploymentMode[] = [
  {
    id: "cloud",
    name: "Managed Cloud API",
    audience: "Builders, solo founders, & small teams",
    residency: "Managed Cloud Endpoints",
    latencyTarget: "210 to 250 ms TTFT",
    hardware: "Managed H100 / L40S inference clusters",
    retentionPolicy: "30-day opt-out or instant zero-retention header",
    compliance: "TLS 1.3 · SOC2-aligned controls",
  },
  {
    id: "zdr",
    name: "Zero-Data-Retention Private VPC",
    audience: "Clinics, logistics firms, & SaaS teams",
    residency: "Single-tenant private VPC",
    latencyTarget: "< 180 ms dedicated throughput",
    hardware: "Isolated GPU pool with customer KMS",
    retentionPolicy: "0 bytes stored; RAM-only request handling",
    compliance: "Private hosting + audit logs",
  },
  {
    id: "onprem",
    name: "Offline Site Server",
    audience: "Remote sites, clinics, & air-gapped teams",
    residency: "100% customer hardware / local bunker",
    latencyTarget: "Local LAN (< 45 ms)",
    hardware: "Signed OCI containers (2x L40S or 4x A100)",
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
      "Replace rigid keypad phone trees with spoken assistants that handle natural speech, bookings, and routing over standard phone calls.",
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
    name: "WhatsApp Thread Agents",
    channel: "WhatsApp Business Voice + Text",
    summary:
      "Ingest 60-second voice notes or receipts from teammates, update tickets or spreadsheets, and reply in clear voice or text synced to web.",
    steps: [
      "Voice Note Ingest",
      "Language Detection",
      "Ticket / Sheet Sync",
      "Voice or Text Reply",
    ],
    avgThroughput: "1.4s end-to-end",
  },
  {
    id: "docpipe",
    name: "Document Extraction Pipelines",
    channel: "S3 / Watch Folder / Email",
    summary:
      "Parse scanned invoices, packing lists, and intake forms into strict JSON validated against your team's schema.",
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
        {"role": "system", "content": "Be direct, concrete, and return clean markdown steps."},
        {"role": "user", "content": "Review this Express route for race conditions and write the fix."}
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
    { role: "system", content: "Summarize project risks concisely with owners and dates." },
    { role: "user", content: "Turn these meeting notes into an action checklist." },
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
      {"role": "user", "content": "Draft a concise weekly status update for engineering and ops."}
    ]
  }'`,
    },
    audio: {
      python: `from openai import OpenAI

client = OpenAI(
    base_url="https://api.wurieai.com/v1",
    api_key="${safeKey}"
)

with open("voice_note.ogg", "rb") as audio_file:
    transcript = client.audio.transcriptions.create(
        model="wurie-speech-v1",
        file=audio_file,
        language="auto",  # Auto-detects language and code-switching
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
  file: fs.createReadStream("./meeting_clip.wav"),
  response_format: "verbose_json",
});

console.log(transcript.text);`,
      curl: `curl https://api.wurieai.com/v1/audio/transcriptions \\
  -H "Authorization: Bearer ${safeKey}" \\
  -F file="@voice_note.ogg" \\
  -F model="wurie-speech-v1" \\
  -F response_format="verbose_json"`,
    },
  };
}

export interface PlaygroundChatSample {
  id: string;
  label: string;
  language: "English" | "French" | "Pular" | "Susu" | "Maninka";
  prompt: string;
  voiceTranscript: string;
  response: string;
  models: string;
  latencyMs: number;
}

export const PLAYGROUND_CHAT_SAMPLES: PlaygroundChatSample[] = [
  {
    id: "code-bug-triage",
    label: "Code Review & Bug Fix",
    language: "English",
    prompt:
      "My webhook handler processes duplicate Stripe/payment callbacks under concurrent retries. Give me a safe Postgres idempotency pattern with Drizzle.",
    voiceTranscript:
      "We are seeing duplicate webhook settlements when two retries hit at the same millisecond. How do we make it idempotent in Postgres?",
    response:
      "Use a conditional `UPDATE ... WHERE status != 'paid'` inside a database transaction:\n\n1. Wrap the settlement lookup and balance credit inside `db.transaction(async (tx) => ...)`.\n2. Gate the state flip with `and(eq(orders.id, id), ne(orders.status, 'paid'))` and `.returning()`.\n3. Only increment user credits if `updatedOrderRows.length === 1`; otherwise return `alreadyPaid: true` immediately.\n4. Enforce a unique constraint on `provider_event_id` so out-of-order replays fail fast at the row lock.",
    models: "wurie-llm-70b",
    latencyMs: 218,
  },
  {
    id: "research-brief",
    label: "Project Plan & Follow-Up",
    language: "English",
    prompt:
      "Turn these messy launch notes into a crisp 5-day release checklist: database migration tested on staging, landing copy rewrite pending review, mobile drawer overflow on 375px screens, and customer email draft.",
    voiceTranscript:
      "We need a realistic five day launch plan covering staging migration, UI cleanup on mobile, copy review, and customer announcement.",
    response:
      "5-Day Release Checklist:\n\n- Day 1 (Database & API): Verify `drizzle` schema push on staging and run integration tests against live pool.\n- Day 2 (Mobile UI): Fix 375px drawer overflow and verify tap targets across home, workspace, and docs tabs.\n- Day 3 (Copy & SEO): Finalize plain-language headline, FAQ JSON-LD sync, and OpenGraph tags.\n- Day 4 (Dry Run): Smoke test auth, voice capture, document JSON export, and sponsor matching.\n- Day 5 (Ship & Notify): Deploy build, confirm `/api/health`, and send concise release note to active users.",
    models: "wurie-llm-70b",
    latencyMs: 196,
  },
  {
    id: "client-french",
    label: "Client Proposal (French)",
    language: "French",
    prompt:
      "Rédige un court message clair pour un client qui demande pourquoi son extraction PDF a pris 3 minutes sur un lot de 40 factures, avec un plan simple pour accélérer.",
    voiceTranscript:
      "Un client demande pourquoi ses quarante factures scannées ont mis trois minutes. Explique simplement comment on passe en traitement parallèle.",
    response:
      "Objet : Accélération du traitement de vos lots PDF\n\nBonjour,\n\nVos 40 factures ont été analysées page par page en série pour préserver la validation stricte du schéma JSON. Nous pouvons diviser ce temps par quatre sans changer votre format de sortie :\n\n1. Envoi par lots parallèles de 8 fichiers sur `/v1/documents/extract`.\n2. Résolution recommandée à 200 DPI (suffisante pour les tampons et tableaux).\n3. Réception directe par webhook dès qu'une facture est validée.\n\nJe peux activer le mode parallèle sur votre clé dès aujourd'hui.",
    models: "wurie-llm-70b",
    latencyMs: 212,
  },
  {
    id: "rural-triage",
    label: "Multilingual Note (Pular)",
    language: "Pular",
    prompt:
      "Jom suudu ina jogii nguleeki 39.2°C balɗe tati, ina ɓeydoo ɓuuɓde e nder jemma. Hol ko haani ƴeewteede ko yaawi?",
    voiceTranscript:
      "Gorko oo ina jogii nguleeki mawki gila altine, omo welaa ko ñaami, omo ɗaanoo no feewi.",
    response:
      "Ciimtol ƴeewndo adanngo (WurieMed Triage · Offline Edge) :\n\n• Ƴeewndo jaawngo : Waɗ ƴeewndo ko yaawi (RDT) e ƴeewndo ƴiiƴam.\n• Maandeeji kulɓiniiɗi : Ƴeew so tawii ina woodi tuutde, ŋakkere ndiyam e ɓanndu, walla muusol daande.\n• Ballal adanngal : Njaram SRO (ORS) e ustaade nguleeki so tawii ko doktoor jaɓi.\n• Note clinique en français : Fièvre persistante 39.2°C (J3), asthénie. Consultation clinique prioritaire.",
    models: "wurie-speech-v1 + wurie-edge-3b-q4",
    latencyMs: 194,
  },
  {
    id: "voice-translation",
    label: "Voice Memo Translation (Susu / Maninka)",
    language: "Susu",
    prompt:
      "Translate and summarize this spoken warehouse note (Susu -> French & English): 'Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ.'",
    voiceTranscript:
      "Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ.",
    response:
      "Transcript Detected (Susu · 98.4% confidence):\n« Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ. »\n\n• French: « Le conteneur est au quai 4, mais son bordereau de tonnage manque ; merci d'envoyer le document. »\n• English: \"The container is at Bay 4, its weight slip is missing; please send the paperwork.\"",
    models: "wurie-speech-v1 + wurie-llm-14b",
    latencyMs: 245,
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
    id: "vendor-invoice",
    title: "Supplier Invoice & Tax Receipt",
    docType: "Accounting Invoice · Multi-Currency Line Items",
    sourceMeta: "PDF Scan 240 DPI · Clean Table + Stamp Extraction",
    rawText: `ATLAS HARDWARE & CLOUD SUPPLY | INVOICE #INV-2027-0842
Bill To: Northstar Studio Operations | Date: 2027-02-14 | Terms: Net 15
Line 1: 12x Rackmount UPS Battery Kits | Unit: $185.00 | Subtotal: $2,220.00
Line 2: 4x Managed Fiber Patch Panels (24-Port) | Unit: $140.00 | Subtotal: $560.00
Shipping & Freight: $95.00 | Tax (8.5%): $236.30
Total Due: $3,111.30 USD | Handwritten note: "Approved by M. Camara - split cost center IT-04"`,
    extractedJson: {
      document_type: "vendor_invoice",
      invoice_number: "INV-2027-0842",
      vendor: "Atlas Hardware & Cloud Supply",
      bill_to: "Northstar Studio Operations",
      issue_date: "2027-02-14",
      payment_terms: "Net 15",
      currency: "USD",
      line_items: [
        {
          description: "Rackmount UPS Battery Kits",
          quantity: 12,
          unit_price: 185.0,
          subtotal: 2220.0,
        },
        {
          description: "Managed Fiber Patch Panels (24-Port)",
          quantity: 4,
          unit_price: 140.0,
          subtotal: 560.0,
        },
      ],
      shipping: 95.0,
      tax_amount: 236.3,
      total_due: 3111.3,
      handwritten_note: "Approved by M. Camara - split cost center IT-04",
    },
    confidence: "99.2%",
    latencyMs: 540,
  },
  {
    id: "customs-manifest",
    title: "Shipping Packing List (FR / EN / ZH)",
    docType: "International Cargo Manifest · Trilingual Table",
    sourceMeta: "Scan 240 DPI · Maritime Terminal Berth 3 · Stamp Verified",
    rawText: `TERMINAL LOGISTICS AUTHORITY : MANIFESTE CARGO / 货物舱单
Navire / Vessel: MV HORIZON STAR (IMO 9842110)
Quai / Berth: Mineral Bulk Terminal Berth 3 | Date: 2027-01-18
Consignataire: Meridian Maritime & Logistics SA
Lot #1: 42x Hydraulic Cylinders HD785 | HS Code: 8412.21.00 | Weight: 18,450 kg | CIF: 214,800 USD
Lot #2: 12x Vibration Sensors Rail-S1 (标准件) | HS Code: 9031.80.90 | Weight: 420 kg
Customs Stamp: VERIFIE - OFFICE #MP-TRM-09`,
    extractedJson: {
      document_type: "maritime_customs_manifest",
      vessel: { name: "MV HORIZON STAR", imo: "9842110", berth: "Berth 3" },
      consignee: "Meridian Maritime & Logistics SA",
      clearance_date: "2027-01-18",
      languages_detected: ["fr", "en", "zh"],
      line_items: [
        {
          lot: 1,
          description: "Hydraulic Cylinders HD785",
          quantity: 42,
          hs_code: "8412.21.00",
          weight_kg: 18450,
          cif_usd: 214800,
        },
        {
          lot: 2,
          description: "Vibration Sensors Rail-S1",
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
    title: "Field Equipment Inspection Log",
    docType: "Safety & Maintenance Form · Handwritten + Printed",
    sourceMeta: "Mobile Camera Capture · Rail Corridor Sector 4",
    rawText: `DAILY HEAVY EQUIPMENT INSPECTION LOG
Site: Rail Corridor Km 142 | Shift: B-Morning
Unit: CAT 395 Excavator (#EXC-19) | Engine Hours: 14,822 h
[OK] Engine oil level: Nominal
[WARN] Auxiliary hydraulic pressure: 192 bar (min 210 bar) - weeping fitting B
[OK] Cab fire extinguisher: Seal valid 08/2027
Handwritten shift note: "Replace high-pressure hose before night shift (ɗaɗol nebam ina siimta)."
Status: MAINTENANCE_REQUIRED`,
    extractedJson: {
      document_type: "heavy_equipment_inspection",
      site: "Rail Corridor Km 142",
      shift: "B-Morning",
      asset: { type: "CAT 395 Excavator", id: "EXC-19", engine_hours: 14822 },
      checks: [
        { system: "engine_oil_level", status: "nominal" },
        {
          system: "auxiliary_hydraulic_pressure",
          status: "warning",
          measured_bar: 192,
          threshold_min_bar: 210,
          note: "weeping fitting B",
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
];
