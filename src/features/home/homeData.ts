export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export type HeroPreviewMode = "work" | "chat";
export type WorkbenchTab = "speech" | "scripts" | "documents";

export interface HeroQuickTask {
  label: string;
  labelFr: string;
  prompt: string;
  mode: "work" | "chat";
}

export const HERO_QUICK_TASKS: HeroQuickTask[] = [
  {
    label: "Audit 14 invoices",
    labelFr: "Vérifier 14 factures",
    prompt:
      "Check these 14 supplier receipts against our February sheet, list any price changes, and draft a short note to the vendor.",
    mode: "work",
  },
  {
    label: "Check Guinea customs rules",
    labelFr: "Douanes Guinée 2026",
    prompt:
      "Explain Conakry Port rice & essential goods import clearance and required GUCEG steps clearly.",
    mode: "work",
  },
  {
    label: "Draft in Standard Fula",
    labelFr: "Rédiger en Fula standard",
    prompt:
      "Write a short, warm community meeting update in Standard Fula using Adlam and French.",
    mode: "chat",
  },
];

export interface VoicePreview {
  id: string;
  title: string;
  titleFr: string;
  language: string;
  spokenText: string;
  duration: string;
  durationSeconds: number;
  context: string;
  contextFr: string;
}

export const VOICE_PREVIEWS: VoicePreview[] = [
  {
    id: "project-handoff",
    title: "Supplier Audit Summary",
    titleFr: "Résumé d'audit fournisseur",
    language: "English",
    spokenText:
      "I checked all fourteen supplier invoices against the February budget. Two shipping fees changed by sixty-five dollars, so I updated the JSON totals and drafted the vendor reply.",
    duration: "13s",
    durationSeconds: 13,
    context: "Work mode handoff",
    contextFr: "Mode Travail",
  },
  {
    id: "clinic-triage",
    title: "Multilingual Clinic Note",
    titleFr: "Note clinique multilingue",
    language: "Standard Fula · French",
    spokenText:
      "Record axillary temperature first, run the rapid screening test, and start oral rehydration immediately if the patient shows lethargy. Escalate readings above thirty-nine degrees.",
    duration: "14s",
    durationSeconds: 14,
    context: "Offline field capture",
    contextFr: "Capture hors ligne",
  },
  {
    id: "ops-handover",
    title: "Evening Shift Checklist",
    titleFr: "Contrôle de quart",
    language: "French · Susu",
    spokenText:
      "Isolate main breaker B4, attach personal lock tags at the drive cabinet, and confirm zero pressure on line two before starting evening belt inspection.",
    duration: "12s",
    durationSeconds: 12,
    context: "Hands-free voice loop",
    contextFr: "Boucle vocale mains libres",
  },
];

export interface ScriptSample {
  id: string;
  language: string;
  scriptLabel: string;
  useLabel: string;
  nativeText: string;
  scriptClass?: "font-adlam" | "font-nko";
  latinText: string;
}

export const SCRIPT_SAMPLES: ScriptSample[] = [
  {
    id: "standard-fula-adlam",
    language: "Standard Fula",
    scriptLabel: "Adlam · 𞤀𞤣𞤤𞤢𞤥",
    useLabel: "Harmonized Pan-Fula · ɓ ɗ ƴ ŋ",
    nativeText:
      "𞤖𞤮𞥅𞤪𞤫 𞤲'𞤣𞤢𞤥 𞤯𞤢𞤥 𞤴𞤢𞤸𞤭 𞤳𞤢 𞤣𞤢𞤲𞤣𞤢 𞤥𞤢𞥅𞤴𞤮⹁ 𞤩𞤫 𞤳𞤫𞤩𞤮𞤪𞤭 𞤳𞤢𞤴𞤣𞤭 𞤳𞤮 𞤴𞤢𞥅𞤱𞤭.",
    scriptClass: "font-adlam",
    latinText:
      "Hoore ndam ɗam yahi ka danda maayo, ɓe keɓori kaydi ko yaawi.",
  },
  {
    id: "standard-fula-latin",
    language: "Standard Fula",
    scriptLabel: "Latin Orthography",
    useLabel: "Trade & Civic Terms",
    nativeText:
      "Kaɓirɗe ɗee njottii to porto, ɗum ɗoo ko kaydi keɓtinaandi hannde.",
    latinText: "Shipments arrived at port; signed receipt confirmed today.",
  },
  {
    id: "maninka-nko",
    language: "Maninka",
    scriptLabel: "N'Ko · ߒߞߏ",
    useLabel: "Native RTL script",
    nativeText: "ߞߎ߲߬ߘߐ߬ߖߊ߲ ߣߌ߫ ߞߍ߲ߘߍߦߊ ߘߊߕߍ߮ ߟߎ߬ ߓߍ߯ ߛߓߍߣߍ߲߫ ߒߞߏ ߘߐ߫.",
    scriptClass: "font-nko",
    latinText: "Kunndɔjan ni kɛndɛya datɛɛ lu bɛɛ sɛbɛnɛn N'Ko dɔ.",
  },
  {
    id: "susu",
    language: "Susu",
    scriptLabel: "Spoken & Latin",
    useLabel: "Mixed voice notes",
    nativeText:
      "Kɔntɛnɛr na bɛrɛ 4 ma, a xa tɔnɲɛ sɛbɛli mu na a ra, wo xa sɛbɛli xɛɛ.",
    latinText: "Container staged at Bay 4; send missing weight slip.",
  },
];

export interface DocumentSample {
  id: string;
  name: string;
  nameFr: string;
  category: string;
  sourcePreview: string;
  summary: string;
  summaryFr: string;
  actionItems: string[];
  actionItemsFr: string[];
  keyDetails: { label: string; value: string }[];
}

export const DOCUMENT_SAMPLES: DocumentSample[] = [
  {
    id: "invoice",
    name: "Atlas Hardware Invoice #0842",
    nameFr: "Facture Atlas #0842",
    category: "Receipts & Accounting",
    sourcePreview:
      "ATLAS HARDWARE & CLOUD SUPPLY | #INV-2027-0842 | 12x Rackmount UPS Kits ($2,220.00) + 4x Patch Panels ($560.00) + Freight ($95.00) + Tax ($236.30) = $3,111.30 USD. Note: Split cost center IT-04.",
    summary:
      "Extracted supplier invoice #INV-2027-0842 for Atlas Hardware & Cloud Supply totaling $3,111.30 USD under Net 15 terms, including handwritten cost-center split IT-04.",
    summaryFr:
      "Facture #INV-2027-0842 d'Atlas Hardware extraite pour un total de 3 111,30 $ sous conditions Net 15, incluant la note manuscrite du centre de coûts IT-04.",
    actionItems: [
      "Reconcile 12 UPS kits ($2,220) and 4 patch panels ($560)",
      "Assign total $3,111.30 to cost center IT-04 per margin note",
      "Schedule Net 15 payment reminder before 2027-03-01",
    ],
    actionItemsFr: [
      "Rapprocher 12 onduleurs (2 220 $) et 4 baies de brassage (560 $)",
      "Affecter 3 111,30 $ au centre de coûts IT-04 selon la note",
      "Planifier le rappel de paiement Net 15 avant le 01/03/2027",
    ],
    keyDetails: [
      { label: "Total Due", value: "$3,111.30" },
      { label: "Cost Center", value: "IT-04" },
      { label: "Terms", value: "Net 15" },
    ],
  },
  {
    id: "manifest",
    name: "Shipping Packing List (FR / EN / ZH)",
    nameFr: "Bordereau Maritime (FR / EN / ZH)",
    category: "Logistics & Paperwork",
    sourcePreview:
      "MV HORIZON STAR (IMO 9842110) | Berth 3. Lot 1: 42x Hydraulic Cylinders HD785 | HS 8412.21.00 | 18,450 kg | CIF 214,800 USD. Stamp #MP-TRM-09.",
    summary:
      "Parsed trilingual vessel manifest for MV Horizon Star at Berth 3 covering 42 hydraulic cylinders (18,450 kg, HS 8412.21.00) verified under stamp #MP-TRM-09.",
    summaryFr:
      "Manifeste trilingue du navire MV Horizon Star analysé au quai 3 pour 42 vérins hydrauliques (18 450 kg, code SH 8412.21.00) validé sous le cachet #MP-TRM-09.",
    actionItems: [
      "Release Lot 1 (42 hydraulic units) to staging lane B",
      "Cross-check serial seals against HS 8412.21.00",
      "Archive verification stamp #MP-TRM-09",
    ],
    actionItemsFr: [
      "Libérer le Lot 1 (42 unités hydrauliques) vers la zone B",
      "Vérifier les scellés face au code SH 8412.21.00",
      "Archiver le visa de contrôle #MP-TRM-09",
    ],
    keyDetails: [
      { label: "Vessel", value: "IMO 9842110" },
      { label: "Gross Weight", value: "18,450 kg" },
      { label: "Status", value: "Verified" },
    ],
  },
  {
    id: "medical",
    name: "Primary Clinic Consultation Slip",
    nameFr: "Fiche Clinique Primaire",
    category: "Healthcare Notes",
    sourcePreview:
      "Patient RT-2026-4418 (34y, 68 kg). Temp: 38.9C. RDT: POSITIVE. Artemether/Lumefantrine 20/120 mg 4 tabs 2x/day for 3 days. Follow-up Day +3.",
    summary:
      "Structured handwritten clinic intake slip noting 38.9C fever, positive rapid screen, 3-day Artemether/Lumefantrine schedule, and Day +3 checkup.",
    summaryFr:
      "Fiche manuscrite structurée indiquant une fièvre à 38,9 °C, un TDR positif, le protocole Artéméther/Luméfantrine sur 3 jours et le suivi à J+3.",
    actionItems: [
      "Dispense 24-tablet blister pack with meal instructions",
      "Confirm Day +3 clinic temperature re-check",
      "Log weight-adjusted antipyretic threshold (>38.5C)",
    ],
    actionItemsFr: [
      "Délivrer la plaquette de 24 comprimés avec prise alimentaire",
      "Confirmer le contrôle thermique clinique à J+3",
      "Consigner le seuil antipyrétique (>38,5 °C)",
    ],
    keyDetails: [
      { label: "Screen", value: "Positive" },
      { label: "Temperature", value: "38.9C" },
      { label: "Follow-Up", value: "Day +3" },
    ],
  },
];

export const FREE_PRINCIPLES = [
  {
    num: "01",
    title: "Work, Chat, and Files in one place",
    titleFr: "Travail, Discussion et Fichiers réunis",
    body: "Switch between multi-step Work pipelines and quick Chat without switching tabs. Drop scans right in the thread and inspect extracted JSON in the Workspace Drawer.",
    bodyFr:
      "Passez du mode Travail multi-étapes au mode Discussion sans changer d'onglet. Déposez vos scans et consultez le JSON extrait dans le tiroir latéral.",
  },
  {
    num: "02",
    title: "Grounded Local Truth & Vetted Pros",
    titleFr: "Références locales et experts vérifiés",
    body: "Ground answers in verified country customs, tax, legal, and market price packs, and escalate complex threads straight to vetted specialists.",
    bodyFr:
      "Appuyez vos réponses sur des fiches locales (douanes, fiscalité, droit, prix) et transférez vos dossiers vers des professionnels vérifiés.",
  },
  {
    num: "03",
    title: "Standard Fula, FR/EN & long-thread memory",
    titleFr: "Fula standard, FR/EN et mémoire longue",
    body: "Use harmonized Standard Fula in Latin (ɓ ɗ ƴ ŋ) and Adlam alongside French, English, Susu, and Maninka, with automatic thread compaction.",
    bodyFr:
      "Travaillez en Fula standard harmonisé (Latin ɓ ɗ ƴ ŋ et Adlam), français, anglais, soussou et maninka avec compaction automatique de l'historique.",
  },
];

export const FAQ_ITEMS = [
  {
    question: "How does Wuuri combine Work, Chat, and Document extraction?",
    questionFr: "Comment Wuuri réunit-il Travail, Discussion et extraction de documents ?",
    answer:
      "Use the [Work | Chat] switch at the top of the workspace to run multi-step workflows or fast conversations in the same thread. Any uploaded image, receipt, or PDF can be parsed into structured JSON inline and inspected in the right-hand Files & JSON drawer alongside Local Truth, Vetted Pros, Canvas, and Context.",
    answerFr:
      "Utilisez le sélecteur [Travail | Discussion] en haut de l'espace pour enchaîner des workflows complets ou des échanges rapides dans le même fil. Chaque image, reçu ou PDF est extrait en JSON structuré dans le tiroir latéral avec les Références locales, Experts vérifiés, Canvas et Contexte.",
  },
  {
    question: "What are Local Truth Packs and Vetted Professionals?",
    questionFr: "Que sont les Références locales et les Experts vérifiés ?",
    answer:
      "Select your target country in the composer or Settings so Wuuri grounds answers against verified customs tariffs, business law, tax rules, and commodity prices with citations. When a case requires human sign-off, click Escalate to Pro on any reply to draft a structured handoff brief to a verified specialist.",
    answerFr:
      "Sélectionnez votre pays dans l'éditeur ou les Paramètres pour appuyer Wuuri sur des tarifs douaniers, textes juridiques, seuils fiscaux et prix de marché vérifiés. Au besoin, cliquez sur Transférer à un expert pour générer une note de dossier destinée à un spécialiste vérifié.",
  },
  {
    question: "Why does Wuuri use Standard Fula?",
    questionFr: "Pourquoi Wuuri utilise-t-il le Fula standard ?",
    answer:
      "Instead of fragmenting features across separate regional menus, Wuuri unifies around harmonized Standard Fula using clean Pan-Fula Latin orthography (ɓ ɗ ƴ ŋ) and Adlam (𞤀𞤣𞤤𞤢𞤥), backed by the Standard Fula Studio for instant testing and community peer sign-off.",
    answerFr:
      "Au lieu de morceler l'interface, Wuuri s'appuie sur un Fula standard harmonisé en orthographe latine pan-peule (ɓ ɗ ƴ ŋ) et en Adlam (𞤀𞤣𞤤𞤢𞤥), accompagné du Studio Fula Standard pour tester et valider les traductions.",
  },
  {
    question: "Why is Wuuri free without a credit card or API key?",
    questionFr: "Pourquoi Wuuri est-il gratuit sans carte ni clé API ?",
    answer:
      "Wuuri covers inference costs on the free tier with quiet, clearly labeled text sponsor placements that never influence the assistant's answers. Users who prefer an ad-free workspace can upgrade anytime via Orange Money on the Upgrades page.",
    answerFr:
      "Wuuri finance le palier gratuit grâce à des mentions textuelles discrètes et clairement identifiées qui n'influencent jamais les réponses. Vous pouvez passer sans publicité à tout moment via Orange Money.",
  },
];
