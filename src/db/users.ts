import { and, eq, sql } from "drizzle-orm";
import { db } from "./index.ts";
import { orgMembers, users } from "./schema.ts";

export type PlanTier = "developer" | "growth" | "enterprise";

export const PLAN_QUOTAS: Record<PlanTier, number> = {
  developer: 250_000,
  growth: 5_000_000,
  enterprise: 50_000_000,
};

const FOUNDER_ADMIN_EMAIL = "hassana.diallo.wuuri@gmail.com";

function getAdminEmailSet(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || "";
  const set = new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  set.add(FOUNDER_ADMIN_EMAIL);
  return set;
}

export function isLabOperatorEmail(
  email?: string | null,
  emailVerified = false
): boolean {
  if (!email || !emailVerified) return false;
  const clean = email.trim().toLowerCase();
  if (clean.endsWith("@wurieai.com")) return true;
  return getAdminEmailSet().has(clean);
}

const USER_SYNC_TTL_MS = 5 * 60 * 1000;
const USER_SYNC_MAX_CACHE = 5_000;
const userSyncCache = new Map<
  string,
  { fingerprint: string; expiresAt: number; user: typeof users.$inferSelect }
>();

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  emailVerified?: boolean;
  displayName?: string | null;
  photoUrl?: string | null;
}) {
  const emailVerified = params.emailVerified === true;
  const fingerprint = `${params.email}|${emailVerified}|${params.displayName ?? ""}|${params.photoUrl ?? ""}`;
  const cached = userSyncCache.get(params.uid);
  const now = Date.now();
  if (cached && cached.expiresAt > now && cached.fingerprint === fingerprint) {
    return cached.user;
  }

  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, params.uid))
      .limit(1);

    const emailOperator = isLabOperatorEmail(params.email, emailVerified);
    const resolvedRole =
      existing[0]?.role === "admin" || emailOperator ? "admin" : "member";

    const result = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: params.email,
        displayName: params.displayName ?? null,
        photoUrl: params.photoUrl ?? null,
        role: resolvedRole,
        plan: "developer",
        monthlyQuotaTokens: PLAN_QUOTAS.developer,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: params.email,
          displayName: params.displayName ?? null,
          photoUrl: params.photoUrl ?? null,
          role: resolvedRole,
          updatedAt: new Date(),
        },
      })
      .returning();

    const savedUser = result[0];

    if (emailVerified && params.email) {
      await db
        .update(orgMembers)
        .set({
          userUid: params.uid,
          status: "active",
          updatedAt: new Date(),
        })
        .where(
          and(
            sql`lower(${orgMembers.email}) = ${params.email.trim().toLowerCase()}`,
            eq(orgMembers.status, "invited")
          )
        );
    }

    if (userSyncCache.size >= USER_SYNC_MAX_CACHE) {
      const oldestKey = userSyncCache.keys().next().value;
      if (oldestKey) userSyncCache.delete(oldestKey);
    }
    userSyncCache.set(params.uid, {
      fingerprint,
      expiresAt: now + USER_SYNC_TTL_MS,
      user: savedUser,
    });

    return savedUser;
  } catch (error) {
    console.error("Failed to upsert user:", error);
    throw new Error("Unable to synchronize user account.", { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Failed to load user:", error);
    throw new Error("Unable to fetch user profile.", { cause: error });
  }
}

export async function updateUserPlanTier(uid: string, plan: PlanTier) {
  try {
    const monthlyQuotaTokens = PLAN_QUOTAS[plan];
    const updated = await db
      .update(users)
      .set({
        plan,
        monthlyQuotaTokens,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();

    return updated[0] ?? null;
  } catch (error) {
    console.error("Failed to update user plan:", error);
    throw new Error("Unable to update workspace plan.", { cause: error });
  }
}
