import crypto from "node:crypto";
import { and, desc, eq, inArray, ne, notExists, sql } from "drizzle-orm";
import { db } from "./index.ts";
import {
  languageContributions,
  localTruthEntries,
  proEscalations,
  truthProposalReviews,
  truthUpdateProposals,
  users,
  vettedProfessionals,
} from "./schema.ts";

export const SUPPORTED_COUNTRIES = [
  "All",
  "Guinea",
  "Senegal",
  "Mali",
  "Ivory Coast",
  "Burkina Faso",
  "Nigeria",
  "Cameroon",
] as const;

export const TRUTH_CATEGORIES = [
  "customs",
  "law",
  "tax",
  "market_price",
  "health",
] as const;

export const PRO_SPECIALTIES = [
  "Customs & Trade",
  "Legal",
  "Accounting & Tax",
  "Clinical",
  "Translation",
  "Engineering",
] as const;

export interface TruthMetricItem {
  label: string;
  value: string;
}

export interface LocalTruthEntryDTO {
  id: string;
  country: string;
  category: string;
  title: string;
  summary: string;
  metrics: TruthMetricItem[];
  sourceName: string;
  sourceUrl: string;
  effectiveDate: string;
  verificationTier: string;
  status: string;
  updatedAt: string;
}

export interface TruthProposalDTO {
  id: string;
  entryId: string | null;
  country: string;
  category: string;
  title: string;
  proposedSummary: string;
  proposedMetrics: TruthMetricItem[];
  sourceName: string;
  sourceUrl: string;
  upvotesCount: number;
  flagsCount: number;
  expertApprovedBy: string | null;
  status: string;
  createdAt: string;
}

export interface VettedProfessionalDTO {
  id: string;
  userUid: string | null;
  fullName: string;
  headline: string;
  specialty: string;
  country: string;
  city: string;
  languages: string[];
  licenseRef: string;
  consultationModel: string;
  bio: string;
  verificationStatus: string;
  completedReferrals: number;
  createdAt: string;
}

export interface ProEscalationDTO {
  id: string;
  requesterUid: string;
  professionalId: string | null;
  professionalName: string | null;
  professionalSpecialty: string | null;
  sessionId: string;
  country: string;
  specialty: string;
  language: string;
  threadSummary: string;
  extractedContextJson: Record<string, unknown> | null;
  contactChannel: string;
  contactInfo: string;
  status: string;
  proNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferencesDTO {
  uiLanguage: "en" | "fr";
  defaultCountry: string;
  defaultChatLanguage: string;
  defaultScript: "Latin" | "Adlam" | "N'Ko";
  voiceRepliesEnabled: boolean;
  isDialectExpert: boolean;
  displayName: string | null;
  email: string;
  plan: string;
  role: string;
}

let seededTruthAndPros = false;

export async function ensureInitialTruthAndProsSeeded(): Promise<void> {
  if (seededTruthAndPros) return;
  try {
    const [existingTruth, existingPros] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(localTruthEntries),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(vettedProfessionals),
    ]);

    if (Number(existingTruth[0]?.count ?? 0) === 0) {
      await db.insert(localTruthEntries).values([
        {
          id: "truth-gn-customs-rice",
          country: "Guinea",
          category: "customs",
          title: "Conakry Port Import Clearance & Certificate of Origin (2026)",
          summary:
            "Commercial containers arriving at Port Autonome de Conakry require a Bill of Lading, commercial invoice, ECOWAS/certificate of origin, and DDI/BSC prior declaration via GUCEG before customs release.",
          metricsJson: [
            { label: "Essential Food Tariff", value: "5% – 10% CET" },
            { label: "VAT (TVA Guinea)", value: "18%" },
            { label: "Standard Hold Resolution", value: "24 – 72 hrs via GUCEG" },
          ],
          sourceName: "Douanes Guinéennes / GUCEG",
          sourceUrl: "https://guceg.gov.gn",
          effectiveDate: "2026-01",
          verificationTier: "curated",
          status: "published",
          createdByEmail: "hassana.diallo.wuuri@gmail.com",
        },
        {
          id: "truth-gn-apip-sarl",
          country: "Guinea",
          category: "law",
          title: "Company Registration (SARL / Entreprise Individuelle) at APIP-Guinée",
          summary:
            "Single-window business creation through APIP-Guinée covers RCCM trade registry, NIF tax number, and CNSS social security registration under OHADA uniform commercial law.",
          metricsJson: [
            { label: "Typical Processing Time", value: "48 – 72 hours" },
            { label: "OHADA SARL Min Capital", value: "Flexible by statutes" },
            { label: "Corporate Income Tax (IS)", value: "25% – 35% standard" },
          ],
          sourceName: "APIP-Guinée / OHADA",
          sourceUrl: "https://apip.gov.gn",
          effectiveDate: "2026-01",
          verificationTier: "curated",
          status: "published",
          createdByEmail: "hassana.diallo.wuuri@gmail.com",
        },
        {
          id: "truth-gn-madina-prices",
          country: "Guinea",
          category: "market_price",
          title: "Conakry & Labé Staple Commodity Reference Prices",
          summary:
            "Wholesale reference bands across Madina Market (Conakry) and Labé central market for imported parboiled rice, local fonio, and Grade-A cashew farm-gate lots.",
          metricsJson: [
            { label: "Imported Rice (50 kg)", value: "365,000 – 410,000 GNF" },
            { label: "Local Fonio (1 kg)", value: "18,000 – 24,000 GNF" },
            { label: "Cashew Raw (kg Farm-Gate)", value: "8,500 – 11,500 GNF" },
          ],
          sourceName: "Observatoire des Marchés Guinée",
          sourceUrl: "https://commerce.gov.gn",
          effectiveDate: "2026-11",
          verificationTier: "expert_verified",
          status: "published",
          createdByEmail: "hassana.diallo.wuuri@gmail.com",
        },
        {
          id: "truth-sn-customs-dakar",
          country: "Senegal",
          category: "customs",
          title: "Dakar Port ORBUS Customs & ECOWAS Trade Liberalization Scheme",
          summary:
            "Originating ECOWAS agricultural and manufactured goods with valid ETLS certificates qualify for 0% customs duty upon ORBUS electronic clearance at Port Autonome de Dakar.",
          metricsJson: [
            { label: "ECOWAS ETLS Duty", value: "0% (Origin Certified)" },
            { label: "Senegal Standard TVA", value: "18%" },
            { label: "Clearance Portal", value: "GAINDE / ORBUS" },
          ],
          sourceName: "Douanes du Sénégal / GAINDE 2000",
          sourceUrl: "https://douanes.sn",
          effectiveDate: "2026-02",
          verificationTier: "curated",
          status: "published",
          createdByEmail: "hassana.diallo.wuuri@gmail.com",
        },
        {
          id: "truth-ml-ohada-tax",
          country: "Mali",
          category: "tax",
          title: "Bamako SME Synthetic Tax (Impôt Synthétique) & VAT Thresholds",
          summary:
            "Micro and small businesses in Mali under 50M XOF annual turnover qualify for simplified Impôt Synthétique regimes administered through API-Mali and Direction Générale des Impôts.",
          metricsJson: [
            { label: "SME Simplified Threshold", value: "< 50,000,000 XOF/yr" },
            { label: "Standard VAT (TVA)", value: "18%" },
            { label: "Business Registry", value: "API-Mali Guichet Unique" },
          ],
          sourceName: "Direction Générale des Impôts Mali",
          sourceUrl: "https://dgi.gouv.ml",
          effectiveDate: "2026-01",
          verificationTier: "curated",
          status: "published",
          createdByEmail: "hassana.diallo.wuuri@gmail.com",
        },
        {
          id: "truth-ci-abidjan-cashew",
          country: "Ivory Coast",
          category: "market_price",
          title: "Côte d'Ivoire Regulated Cashew & Cocoa Export Guidelines",
          summary:
            "Exports through Abidjan and San-Pédro require Conseil du Coton et de l'Anacarde (CCA) exporter authorization, phytosanitary clearance, and adherence to official seasonal minimum farm-gate prices.",
          metricsJson: [
            { label: "Regulator", value: "Conseil Coton-Anacarde" },
            { label: "Standard VAT", value: "18%" },
            { label: "Export Port", value: "Abidjan / San-Pédro" },
          ],
          sourceName: "Conseil du Coton et de l'Anacarde",
          sourceUrl: "https://conseilcotonanacarde.ci",
          effectiveDate: "2026-03",
          verificationTier: "curated",
          status: "published",
          createdByEmail: "hassana.diallo.wuuri@gmail.com",
        },
      ]);
    }

    if (Number(existingPros[0]?.count ?? 0) === 0) {
      await db.insert(vettedProfessionals).values([
        {
          id: "pro-mamadou-barry",
          fullName: "Me Mamadou Saliou Barry",
          headline: "OHADA Corporate & Commercial Lawyer",
          specialty: "Legal",
          country: "Guinea",
          city: "Conakry",
          languagesJson: ["Standard Fula", "French", "English"],
          licenseRef: "Barreau de Guinée · Reg #GN-418",
          consultationModel: "450,000 GNF / 45 min brief",
          contactEmail: "cabinet.barry@wuuri-network.example",
          bio: "Advises SMEs, cross-border importers, and startups on OHADA SARL formation, labor contracts, and commercial dispute resolution.",
          verificationStatus: "verified",
          verifiedByEmail: "hassana.diallo.wuuri@gmail.com",
          verifiedAt: new Date(),
          completedReferrals: 14,
        },
        {
          id: "pro-aissatou-sow",
          fullName: "Aïssatou Diallo Sow",
          headline: "Licensed Customs & Port Transit Broker",
          specialty: "Customs & Trade",
          country: "Guinea",
          city: "Conakry (Kaloum)",
          languagesJson: ["Standard Fula", "French", "Susu", "English"],
          licenseRef: "Agrément Douane GN-209",
          consultationModel: "Free triage · Fixed clearance quote",
          contactEmail: "aissatou.transit@wuuri-network.example",
          bio: "Specializes in GUCEG import declarations, missing certificates of origin, agricultural exports, and port demurrage mitigation.",
          verificationStatus: "verified",
          verifiedByEmail: "hassana.diallo.wuuri@gmail.com",
          verifiedAt: new Date(),
          completedReferrals: 22,
        },
        {
          id: "pro-cheikh-tall",
          fullName: "Cheikh Tidiane Tall",
          headline: "Chartered Tax & Accounting Advisor (ONECCA)",
          specialty: "Accounting & Tax",
          country: "Senegal",
          city: "Dakar",
          languagesJson: ["Standard Fula", "French", "English"],
          licenseRef: "ONECCA Sénégal · #SN-882",
          consultationModel: "35,000 XOF / consultation",
          contactEmail: "ct.tall@wuuri-network.example",
          bio: "Guides cross-border Senegal–Guinea businesses on TVA filings, payroll compliance, and ECOWAS trade invoicing.",
          verificationStatus: "verified",
          verifiedByEmail: "hassana.diallo.wuuri@gmail.com",
          verifiedAt: new Date(),
          completedReferrals: 9,
        },
        {
          id: "pro-dr-mariama-kaba",
          fullName: "Dr. Mariama Ciré Kaba",
          headline: "Community Health & Triage Physician",
          specialty: "Clinical",
          country: "Guinea",
          city: "Labé",
          languagesJson: ["Standard Fula", "Maninka", "French"],
          licenseRef: "Ordre des Médecins GN-1104",
          consultationModel: "120,000 GNF / tele-triage",
          contactEmail: "dr.kaba@wuuri-network.example",
          bio: "Supports bilingual Fula–French patient intake review, pediatric fever triage guidance, and clinic referrals across Fuuta Jallon.",
          verificationStatus: "verified",
          verifiedByEmail: "hassana.diallo.wuuri@gmail.com",
          verifiedAt: new Date(),
          completedReferrals: 18,
        },
        {
          id: "pro-ibrahima-bah",
          fullName: "Ibrahima Kalil Bah",
          headline: "Certified Adlam, Fula & Legal Translator",
          specialty: "Translation",
          country: "Mali",
          city: "Bamako",
          languagesJson: ["Standard Fula", "French", "English", "Maninka"],
          licenseRef: "Certified Sworn Translator · ML-305",
          consultationModel: "25,000 XOF / document batch",
          contactEmail: "ik.bah@wuuri-network.example",
          bio: "Sworn document translation and Adlam/Latin localization for official contracts, agricultural co-ops, and NGO briefs.",
          verificationStatus: "verified",
          verifiedByEmail: "hassana.diallo.wuuri@gmail.com",
          verifiedAt: new Date(),
          completedReferrals: 11,
        },
      ]);
    }
    seededTruthAndPros = true;
  } catch (err) {
    console.warn("[GroundedRepo] Initial seed skipped:", err);
  }
}

function mapTruthEntry(row: typeof localTruthEntries.$inferSelect): LocalTruthEntryDTO {
  return {
    id: row.id,
    country: row.country,
    category: row.category,
    title: row.title,
    summary: row.summary,
    metrics: Array.isArray(row.metricsJson) ? row.metricsJson : [],
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    effectiveDate: row.effectiveDate,
    verificationTier: row.verificationTier,
    status: row.status,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapTruthProposal(
  row: typeof truthUpdateProposals.$inferSelect
): TruthProposalDTO {
  return {
    id: row.id,
    entryId: row.entryId ?? null,
    country: row.country,
    category: row.category,
    title: row.title,
    proposedSummary: row.proposedSummary,
    proposedMetrics: Array.isArray(row.proposedMetricsJson)
      ? row.proposedMetricsJson
      : [],
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    upvotesCount: row.upvotesCount,
    flagsCount: row.flagsCount,
    expertApprovedBy: row.expertApprovedBy ?? null,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapProfessional(
  row: typeof vettedProfessionals.$inferSelect,
  includePrivate = false
): VettedProfessionalDTO & {
  contactEmail?: string;
  whatsappNumber?: string;
} {
  return {
    id: row.id,
    userUid: row.userUid ?? null,
    fullName: row.fullName,
    headline: row.headline,
    specialty: row.specialty,
    country: row.country,
    city: row.city,
    languages: Array.isArray(row.languagesJson) ? row.languagesJson : [],
    licenseRef: row.licenseRef,
    consultationModel: row.consultationModel,
    bio: row.bio,
    verificationStatus: row.verificationStatus,
    completedReferrals: row.completedReferrals,
    createdAt: row.createdAt.toISOString(),
    ...(includePrivate
      ? {
          contactEmail: row.contactEmail,
          whatsappNumber: row.whatsappNumber,
        }
      : {}),
  };
}

export async function getUserPreferences(
  uid: string
): Promise<UserPreferencesDTO | null> {
  const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  const u = rows[0];
  if (!u) return null;
  return {
    uiLanguage: u.uiLanguage === "fr" ? "fr" : "en",
    defaultCountry: u.defaultCountry || "All",
    defaultChatLanguage: u.defaultChatLanguage || "Auto",
    defaultScript:
      u.defaultScript === "Adlam"
        ? "Adlam"
        : u.defaultScript === "N'Ko"
        ? "N'Ko"
        : "Latin",
    voiceRepliesEnabled: Boolean(u.voiceRepliesEnabled),
    isDialectExpert: Boolean(u.isDialectExpert),
    displayName: u.displayName ?? null,
    email: u.email,
    plan: u.plan,
    role: u.role,
  };
}

export async function updateUserPreferences(
  uid: string,
  patch: {
    displayName?: string;
    uiLanguage?: "en" | "fr";
    defaultCountry?: string;
    defaultChatLanguage?: string;
    defaultScript?: "Latin" | "Adlam" | "N'Ko";
    voiceRepliesEnabled?: boolean;
  }
): Promise<UserPreferencesDTO | null> {
  const updates: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (typeof patch.displayName === "string") {
    updates.displayName = patch.displayName.trim().slice(0, 80) || null;
  }
  if (patch.uiLanguage === "en" || patch.uiLanguage === "fr") {
    updates.uiLanguage = patch.uiLanguage;
  }
  if (typeof patch.defaultCountry === "string" && patch.defaultCountry.trim()) {
    updates.defaultCountry = patch.defaultCountry.trim().slice(0, 40);
  }
  if (
    typeof patch.defaultChatLanguage === "string" &&
    patch.defaultChatLanguage.trim()
  ) {
    updates.defaultChatLanguage = patch.defaultChatLanguage.trim().slice(0, 48);
  }
  if (
    patch.defaultScript === "Latin" ||
    patch.defaultScript === "Adlam" ||
    patch.defaultScript === "N'Ko"
  ) {
    updates.defaultScript = patch.defaultScript;
  }
  if (typeof patch.voiceRepliesEnabled === "boolean") {
    updates.voiceRepliesEnabled = patch.voiceRepliesEnabled;
  }

  await db.update(users).set(updates).where(eq(users.uid, uid));
  return getUserPreferences(uid);
}

export async function listLocalTruthEntries(filters?: {
  country?: string;
  category?: string;
  search?: string;
  includeArchived?: boolean;
}): Promise<LocalTruthEntryDTO[]> {
  await ensureInitialTruthAndProsSeeded();
  const conditions = [];
  if (!filters?.includeArchived) {
    conditions.push(eq(localTruthEntries.status, "published"));
  }
  if (filters?.country && filters.country !== "All") {
    conditions.push(eq(localTruthEntries.country, filters.country));
  }
  if (filters?.category && filters.category !== "all") {
    conditions.push(eq(localTruthEntries.category, filters.category));
  }

  const rows = await db
    .select()
    .from(localTruthEntries)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(localTruthEntries.updatedAt))
    .limit(80);

  let mapped = rows.map(mapTruthEntry);
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    mapped = mapped.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q) ||
        item.sourceName.toLowerCase().includes(q)
    );
  }
  return mapped;
}

export async function searchLocalTruthForPrompt(params: {
  country?: string;
  queryText: string;
  limit?: number;
}): Promise<LocalTruthEntryDTO[]> {
  await ensureInitialTruthAndProsSeeded();
  const countryFilter =
    params.country && params.country !== "All" ? params.country.trim() : null;

  const rows = await db
    .select()
    .from(localTruthEntries)
    .where(
      countryFilter
        ? and(
            eq(localTruthEntries.status, "published"),
            eq(localTruthEntries.country, countryFilter)
          )
        : eq(localTruthEntries.status, "published")
    )
    .orderBy(desc(localTruthEntries.updatedAt))
    .limit(40);

  if (rows.length === 0) return [];

  const terms = Array.from(
    new Set(
      (params.queryText || "")
        .toLowerCase()
        .replace(/[^a-z0-9àâäçéèêëîïôöùûüÿñ\s-]/gi, " ")
        .split(/\s+/)
        .filter((t) => t.length >= 3)
    )
  ).slice(0, 14);

  const scored = rows.map((row) => {
    const hay = `${row.country} ${row.category} ${row.title} ${row.summary} ${row.sourceName}`.toLowerCase();
    let score = countryFilter && row.country === countryFilter ? 3 : 0;
    for (const term of terms) {
      if (hay.includes(term)) score += 3;
    }
    return { row, score };
  });

  const relevant = scored
    .filter((s) => (countryFilter ? s.score >= 3 : s.score >= 3))
    .sort((a, b) => b.score - a.score)
    .slice(0, params.limit ?? 4)
    .map((s) => mapTruthEntry(s.row));

  return relevant;
}

export async function createOrUpdateLocalTruthEntry(input: {
  id?: string;
  country: string;
  category: string;
  title: string;
  summary: string;
  metrics: TruthMetricItem[];
  sourceName: string;
  sourceUrl: string;
  effectiveDate: string;
  verificationTier: string;
  status: string;
  adminEmail: string;
}): Promise<LocalTruthEntryDTO> {
  const id = input.id?.trim() || `truth-${crypto.randomUUID().slice(0, 12)}`;
  const existing = await db
    .select({ id: localTruthEntries.id })
    .from(localTruthEntries)
    .where(eq(localTruthEntries.id, id))
    .limit(1);

  if (existing[0]) {
    const updated = await db
      .update(localTruthEntries)
      .set({
        country: input.country,
        category: input.category,
        title: input.title,
        summary: input.summary,
        metricsJson: input.metrics,
        sourceName: input.sourceName,
        sourceUrl: input.sourceUrl,
        effectiveDate: input.effectiveDate,
        verificationTier: input.verificationTier,
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(localTruthEntries.id, id))
      .returning();
    return mapTruthEntry(updated[0]);
  }

  const inserted = await db
    .insert(localTruthEntries)
    .values({
      id,
      country: input.country,
      category: input.category,
      title: input.title,
      summary: input.summary,
      metricsJson: input.metrics,
      sourceName: input.sourceName,
      sourceUrl: input.sourceUrl,
      effectiveDate: input.effectiveDate,
      verificationTier: input.verificationTier,
      status: input.status,
      createdByEmail: input.adminEmail,
    })
    .returning();
  return mapTruthEntry(inserted[0]);
}

export async function listTruthUpdateProposals(
  statusFilter = "pending"
): Promise<TruthProposalDTO[]> {
  const rows = await db
    .select()
    .from(truthUpdateProposals)
    .where(
      statusFilter === "all"
        ? undefined
        : eq(truthUpdateProposals.status, statusFilter)
    )
    .orderBy(desc(truthUpdateProposals.createdAt))
    .limit(40);
  return rows.map(mapTruthProposal);
}

export async function createTruthUpdateProposal(input: {
  entryId?: string | null;
  country: string;
  category: string;
  title: string;
  proposedSummary: string;
  proposedMetrics: TruthMetricItem[];
  sourceName: string;
  sourceUrl: string;
  proposerUid: string;
}): Promise<TruthProposalDTO> {
  const inserted = await db
    .insert(truthUpdateProposals)
    .values({
      id: `tprop-${crypto.randomUUID().slice(0, 12)}`,
      entryId: input.entryId || null,
      country: input.country,
      category: input.category,
      title: input.title,
      proposedSummary: input.proposedSummary,
      proposedMetricsJson: input.proposedMetrics,
      sourceName: input.sourceName,
      sourceUrl: input.sourceUrl,
      proposerUid: input.proposerUid,
    })
    .returning();
  return mapTruthProposal(inserted[0]);
}

export async function voteTruthUpdateProposal(input: {
  proposalId: string;
  reviewerUid: string;
  reviewerEmail?: string | null;
  isAdminOrExpert: boolean;
  vote: "accurate" | "needs_fix";
  note?: string;
}): Promise<TruthProposalDTO> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(truthUpdateProposals)
      .where(eq(truthUpdateProposals.id, input.proposalId))
      .limit(1);
    const prop = rows[0];
    if (!prop) throw new Error("PROPOSAL_NOT_FOUND");
    if (prop.proposerUid === input.reviewerUid && !input.isAdminOrExpert) {
      throw new Error("SELF_VOTE_FORBIDDEN");
    }

    const existing = await tx
      .select({ id: truthProposalReviews.id })
      .from(truthProposalReviews)
      .where(
        and(
          eq(truthProposalReviews.proposalId, input.proposalId),
          eq(truthProposalReviews.reviewerUid, input.reviewerUid)
        )
      )
      .limit(1);
    if (existing[0]) throw new Error("ALREADY_REVIEWED");

    await tx.insert(truthProposalReviews).values({
      id: `trev-${crypto.randomUUID().slice(0, 12)}`,
      proposalId: input.proposalId,
      reviewerUid: input.reviewerUid,
      vote: input.vote,
      note: (input.note || "").slice(0, 300),
    });

    const newUp = prop.upvotesCount + (input.vote === "accurate" ? 1 : 0);
    const newFlags = prop.flagsCount + (input.vote === "needs_fix" ? 1 : 0);
    let nextStatus = prop.status;
    let expertBy = prop.expertApprovedBy;

    if (input.isAdminOrExpert && input.vote === "accurate") {
      nextStatus = "approved";
      expertBy = input.reviewerEmail || "verified-expert";
    } else if (newUp >= 3 && newFlags === 0) {
      nextStatus = "approved";
    } else if (newFlags >= 3 && newFlags > newUp) {
      nextStatus = "rejected";
    }

    const updated = await tx
      .update(truthUpdateProposals)
      .set({
        upvotesCount: newUp,
        flagsCount: newFlags,
        status: nextStatus,
        expertApprovedBy: expertBy,
        updatedAt: new Date(),
      })
      .where(eq(truthUpdateProposals.id, input.proposalId))
      .returning();

    if (nextStatus === "approved" && prop.status !== "approved") {
      if (prop.entryId) {
        await tx
          .update(localTruthEntries)
          .set({
            summary: prop.proposedSummary,
            metricsJson: prop.proposedMetricsJson,
            sourceName: prop.sourceName,
            sourceUrl: prop.sourceUrl,
            effectiveDate: new Date().toISOString().slice(0, 7),
            verificationTier: expertBy ? "expert_verified" : "community_verified",
            updatedAt: new Date(),
          })
          .where(eq(localTruthEntries.id, prop.entryId));
      } else {
        await tx.insert(localTruthEntries).values({
          id: `truth-${crypto.randomUUID().slice(0, 12)}`,
          country: prop.country,
          category: prop.category,
          title: prop.title,
          summary: prop.proposedSummary,
          metricsJson: prop.proposedMetricsJson,
          sourceName: prop.sourceName,
          sourceUrl: prop.sourceUrl,
          effectiveDate: new Date().toISOString().slice(0, 7),
          verificationTier: expertBy ? "expert_verified" : "community_verified",
          status: "published",
          createdByEmail: expertBy || "community",
        });
      }
    }

    return mapTruthProposal(updated[0]);
  });
}

export async function listVerifiedProfessionals(filters?: {
  country?: string;
  specialty?: string;
  search?: string;
  includePendingForAdmin?: boolean;
}): Promise<VettedProfessionalDTO[]> {
  await ensureInitialTruthAndProsSeeded();
  const conditions = [];
  if (!filters?.includePendingForAdmin) {
    conditions.push(eq(vettedProfessionals.verificationStatus, "verified"));
  }
  if (filters?.country && filters.country !== "All") {
    conditions.push(eq(vettedProfessionals.country, filters.country));
  }
  if (filters?.specialty && filters.specialty !== "All") {
    conditions.push(eq(vettedProfessionals.specialty, filters.specialty));
  }

  const rows = await db
    .select()
    .from(vettedProfessionals)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(vettedProfessionals.completedReferrals), desc(vettedProfessionals.createdAt))
    .limit(60);

  let mapped = rows.map((r) =>
    mapProfessional(r, Boolean(filters?.includePendingForAdmin))
  );
  if (filters?.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    mapped = mapped.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.headline.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.specialty.toLowerCase().includes(q) ||
        p.languages.some((l) => l.toLowerCase().includes(q))
    );
  }
  return mapped;
}

export async function getUserProfessionalApplication(
  userUid: string
): Promise<VettedProfessionalDTO | null> {
  const rows = await db
    .select()
    .from(vettedProfessionals)
    .where(eq(vettedProfessionals.userUid, userUid))
    .orderBy(desc(vettedProfessionals.createdAt))
    .limit(1);
  return rows[0] ? mapProfessional(rows[0], true) : null;
}

export async function applyAsVettedProfessional(input: {
  userUid: string;
  fullName: string;
  headline: string;
  specialty: string;
  country: string;
  city: string;
  languages: string[];
  licenseRef: string;
  consultationModel: string;
  contactEmail: string;
  whatsappNumber?: string;
  bio: string;
}): Promise<VettedProfessionalDTO> {
  const existing = await db
    .select()
    .from(vettedProfessionals)
    .where(eq(vettedProfessionals.userUid, input.userUid))
    .limit(1);

  if (existing[0]) {
    const updated = await db
      .update(vettedProfessionals)
      .set({
        fullName: input.fullName,
        headline: input.headline,
        specialty: input.specialty,
        country: input.country,
        city: input.city,
        languagesJson: input.languages,
        licenseRef: input.licenseRef,
        consultationModel: input.consultationModel,
        contactEmail: input.contactEmail,
        whatsappNumber: input.whatsappNumber || "",
        bio: input.bio,
        verificationStatus:
          existing[0].verificationStatus === "verified" ? "verified" : "pending",
        updatedAt: new Date(),
      })
      .where(eq(vettedProfessionals.id, existing[0].id))
      .returning();
    return mapProfessional(updated[0], true);
  }

  const inserted = await db
    .insert(vettedProfessionals)
    .values({
      id: `pro-${crypto.randomUUID().slice(0, 12)}`,
      userUid: input.userUid,
      fullName: input.fullName,
      headline: input.headline,
      specialty: input.specialty,
      country: input.country,
      city: input.city,
      languagesJson: input.languages,
      licenseRef: input.licenseRef,
      consultationModel: input.consultationModel,
      contactEmail: input.contactEmail,
      whatsappNumber: input.whatsappNumber || "",
      bio: input.bio,
      verificationStatus: "pending",
    })
    .returning();
  return mapProfessional(inserted[0], true);
}

export async function updateProfessionalVerificationAdmin(input: {
  id: string;
  verificationStatus: "pending" | "verified" | "suspended";
  adminEmail: string;
}): Promise<VettedProfessionalDTO | null> {
  const updated = await db
    .update(vettedProfessionals)
    .set({
      verificationStatus: input.verificationStatus,
      verifiedByEmail:
        input.verificationStatus === "verified" ? input.adminEmail : null,
      verifiedAt: input.verificationStatus === "verified" ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(vettedProfessionals.id, input.id))
    .returning();
  return updated[0] ? mapProfessional(updated[0], true) : null;
}

export async function createProEscalation(input: {
  requesterUid: string;
  professionalId?: string | null;
  sessionId?: string;
  country: string;
  specialty: string;
  language: string;
  threadSummary: string;
  extractedContextJson?: Record<string, unknown> | null;
  contactChannel: string;
  contactInfo: string;
}): Promise<ProEscalationDTO> {
  const inserted = await db
    .insert(proEscalations)
    .values({
      id: `esc-${crypto.randomUUID().slice(0, 12)}`,
      requesterUid: input.requesterUid,
      professionalId: input.professionalId || null,
      sessionId: input.sessionId || "",
      country: input.country,
      specialty: input.specialty,
      language: input.language,
      threadSummary: input.threadSummary,
      extractedContextJson: input.extractedContextJson ?? null,
      contactChannel: input.contactChannel,
      contactInfo: input.contactInfo,
      status: input.professionalId ? "matched" : "submitted",
    })
    .returning();

  const row = inserted[0];
  let proName: string | null = null;
  let proSpec: string | null = null;
  if (row.professionalId) {
    const proRows = await db
      .select({
        fullName: vettedProfessionals.fullName,
        specialty: vettedProfessionals.specialty,
      })
      .from(vettedProfessionals)
      .where(eq(vettedProfessionals.id, row.professionalId))
      .limit(1);
    if (proRows[0]) {
      proName = proRows[0].fullName;
      proSpec = proRows[0].specialty;
    }
  }

  return {
    id: row.id,
    requesterUid: row.requesterUid,
    professionalId: row.professionalId ?? null,
    professionalName: proName,
    professionalSpecialty: proSpec,
    sessionId: row.sessionId,
    country: row.country,
    specialty: row.specialty,
    language: row.language,
    threadSummary: row.threadSummary,
    extractedContextJson: row.extractedContextJson ?? null,
    contactChannel: row.contactChannel,
    contactInfo: row.contactInfo,
    status: row.status,
    proNotes: row.proNotes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listProEscalations(params: {
  requesterUid?: string;
  forAdmin?: boolean;
}): Promise<ProEscalationDTO[]> {
  const rows = await db
    .select({
      esc: proEscalations,
      proName: vettedProfessionals.fullName,
      proSpec: vettedProfessionals.specialty,
    })
    .from(proEscalations)
    .leftJoin(
      vettedProfessionals,
      eq(proEscalations.professionalId, vettedProfessionals.id)
    )
    .where(
      !params.forAdmin && params.requesterUid
        ? eq(proEscalations.requesterUid, params.requesterUid)
        : undefined
    )
    .orderBy(desc(proEscalations.createdAt))
    .limit(40);

  return rows.map(({ esc, proName, proSpec }) => ({
    id: esc.id,
    requesterUid: esc.requesterUid,
    professionalId: esc.professionalId ?? null,
    professionalName: proName ?? null,
    professionalSpecialty: proSpec ?? null,
    sessionId: esc.sessionId,
    country: esc.country,
    specialty: esc.specialty,
    language: esc.language,
    threadSummary: esc.threadSummary,
    extractedContextJson: esc.extractedContextJson ?? null,
    contactChannel: esc.contactChannel,
    contactInfo: esc.contactInfo,
    status: esc.status,
    proNotes: esc.proNotes,
    createdAt: esc.createdAt.toISOString(),
    updatedAt: esc.updatedAt.toISOString(),
  }));
}

export async function updateProEscalationAdmin(input: {
  id: string;
  status?: string;
  professionalId?: string | null;
  proNotes?: string;
  adminEmail: string;
}): Promise<ProEscalationDTO | null> {
  const existing = await db
    .select()
    .from(proEscalations)
    .where(eq(proEscalations.id, input.id))
    .limit(1);
  if (!existing[0]) return null;

  const updates: Partial<typeof proEscalations.$inferInsert> = {
    updatedAt: new Date(),
    reviewedByEmail: input.adminEmail,
  };
  if (input.status) updates.status = input.status;
  if (input.professionalId !== undefined) {
    updates.professionalId = input.professionalId || null;
  }
  if (typeof input.proNotes === "string") {
    updates.proNotes = input.proNotes.trim().slice(0, 1200);
  }

  const updated = await db
    .update(proEscalations)
    .set(updates)
    .where(eq(proEscalations.id, input.id))
    .returning();

  if (
    input.status === "completed" &&
    existing[0].status !== "completed" &&
    updated[0].professionalId
  ) {
    await db
      .update(vettedProfessionals)
      .set({
        completedReferrals: sql`${vettedProfessionals.completedReferrals} + 1`,
      })
      .where(eq(vettedProfessionals.id, updated[0].professionalId));
  }

  const rows = await listProEscalations({ forAdmin: true });
  return rows.find((r) => r.id === updated[0].id) ?? null;
}

export async function listDialectExpertsForAdmin() {
  const rows = await db
    .select({
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      isDialectExpert: users.isDialectExpert,
      role: users.role,
    })
    .from(users)
    .orderBy(desc(users.isDialectExpert), desc(users.updatedAt))
    .limit(40);
  return rows;
}

export async function setUserDialectExpertStatus(input: {
  uid: string;
  isDialectExpert: boolean;
}) {
  const updated = await db
    .update(users)
    .set({
      isDialectExpert: input.isDialectExpert,
      updatedAt: new Date(),
    })
    .where(eq(users.uid, input.uid))
    .returning({
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      isDialectExpert: users.isDialectExpert,
    });
  return updated[0] ?? null;
}

export async function stampExpertSignOffOnContribution(input: {
  contributionId: string;
  expertEmail: string;
}) {
  const updated = await db
    .update(languageContributions)
    .set({
      status: "approved",
      expertSignedBy: input.expertEmail,
      reviewedBy: input.expertEmail,
      reviewedAt: new Date(),
    })
    .where(eq(languageContributions.id, input.contributionId))
    .returning({
      id: languageContributions.id,
      status: languageContributions.status,
      expertSignedBy: languageContributions.expertSignedBy,
    });
  return updated[0] ?? null;
}

export async function listPendingTruthProposalsForQueue(reviewerUid: string) {
  const rows = await db
    .select()
    .from(truthUpdateProposals)
    .where(
      and(
        eq(truthUpdateProposals.status, "pending"),
        ne(truthUpdateProposals.proposerUid, reviewerUid),
        notExists(
          db
            .select({ id: truthProposalReviews.id })
            .from(truthProposalReviews)
            .where(
              and(
                eq(truthProposalReviews.proposalId, truthUpdateProposals.id),
                eq(truthProposalReviews.reviewerUid, reviewerUid)
              )
            )
        )
      )
    )
    .orderBy(desc(truthUpdateProposals.createdAt))
    .limit(20);
  return rows.map(mapTruthProposal);
}

export async function isUserDialectExpert(uid: string): Promise<boolean> {
  const rows = await db
    .select({
      isDialectExpert: users.isDialectExpert,
      role: users.role,
    })
    .from(users)
    .where(eq(users.uid, uid))
    .limit(1);
  return Boolean(rows[0]?.isDialectExpert || rows[0]?.role === "admin");
}
