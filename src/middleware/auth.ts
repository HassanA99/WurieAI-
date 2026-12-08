import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { DecodedIdToken } from "firebase-admin/auth";
import { adminAuth } from "../lib/firebase-admin.ts";
import { getOrCreateUser, getUserByUid, isLabOperatorEmail } from "../db/users.ts";
import {
  checkSharedRateLimit,
  getUserMonthlyQuotaStatus,
  verifyBearerApiKey,
} from "../db/repository.ts";

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  apiKeyRecord?: {
    id: string;
    userUid: string;
    label: string;
    prefix: string;
    scope: string;
  };
  authMode?: "firebase_session" | "api_key" | "web_sandbox";
  callerPlan?: string;
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

// Bounded in-memory sliding-window rate limiter (per-instance; swap for Redis store when scaling horizontally)
const MAX_RATE_KEYS = 20_000;
const rateBuckets = new Map<string, number[]>();
let lastRateSweep = Date.now();

function sweepStaleRateBuckets(now: number) {
  if (now - lastRateSweep < 60_000 && rateBuckets.size < MAX_RATE_KEYS) return;
  lastRateSweep = now;
  const maxAgeMs = 60 * 60 * 1000;
  for (const [key, timestamps] of rateBuckets.entries()) {
    const fresh = timestamps.filter((t) => now - t < maxAgeMs);
    if (fresh.length === 0) {
      rateBuckets.delete(key);
    } else if (fresh.length !== timestamps.length) {
      rateBuckets.set(key, fresh);
    }
  }
  if (rateBuckets.size >= MAX_RATE_KEYS) {
    const excess = rateBuckets.size - Math.floor(MAX_RATE_KEYS * 0.8);
    let removed = 0;
    for (const key of rateBuckets.keys()) {
      rateBuckets.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function checkSlidingWindowLimit(
  bucketKey: string,
  windowMs: number,
  maxRequests: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  sweepStaleRateBuckets(now);

  const windowStart = now - windowMs;
  const timestamps = (rateBuckets.get(bucketKey) ?? []).filter(
    (ts) => ts > windowStart
  );

  if (timestamps.length >= maxRequests) {
    const oldestInWindow = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldestInWindow + windowMs - now) / 1000)
    );
    rateBuckets.set(bucketKey, timestamps);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  timestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(req: Request): string {
  return (req.ip || req.socket?.remoteAddress || "unknown").replace(/^::ffff:/, "");
}

async function checkDistributedRateLimit(
  bucketKey: string,
  windowMs: number,
  maxRequests: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  try {
    return await checkSharedRateLimit(bucketKey, windowMs, maxRequests);
  } catch (err) {
    console.warn(
      "[RateLimit] Cloud SQL bucket check unavailable, using instance fallback:",
      err instanceof Error ? err.message : String(err)
    );
    return checkSlidingWindowLimit(bucketKey, windowMs, maxRequests);
  }
}

export const pilotWriteRateLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const ip = getClientIp(req);
  const result = await checkDistributedRateLimit(
    `pilot:write:${ip}`,
    15 * 60 * 1000,
    5
  );
  res.setHeader("X-RateLimit-Limit", "5");
  res.setHeader("X-RateLimit-Remaining", String(result.remaining));
  if (!result.allowed) {
    res.setHeader("Retry-After", String(result.retryAfterSeconds));
    res.status(429).json({
      error:
        "Too many pilot requests submitted from this network. Please try again in a few minutes.",
    });
    return;
  }
  next();
};

async function verifyAndSyncFirebaseUser(token: string): Promise<DecodedIdToken> {
  const decoded = await adminAuth.verifyIdToken(token);
  await getOrCreateUser({
    uid: decoded.uid,
    email: decoded.email || `${decoded.uid}@users.wurieai.com`,
    emailVerified: decoded.email_verified === true,
    displayName: decoded.name || null,
    photoUrl: decoded.picture || null,
  });
  return decoded;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required. Please sign in." });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Missing authentication token." });
    return;
  }

  try {
    const decoded = await verifyAndSyncFirebaseUser(token);
    req.user = decoded;
    req.authMode = "firebase_session";
    next();
  } catch (error) {
    console.error("Error verifying Firebase ID token:", error);
    res.status(401).json({ error: "Invalid or expired session token." });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required. Please sign in." });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Missing authentication token." });
    return;
  }

  try {
    const decoded = await verifyAndSyncFirebaseUser(token);
    req.user = decoded;
    req.authMode = "firebase_session";

    const userRow = await getUserByUid(decoded.uid);
    const emailVerified = decoded.email_verified === true;
    const isAllowed =
      userRow?.role === "admin" ||
      (emailVerified &&
        isLabOperatorEmail(decoded.email || userRow?.email, true));

    if (!isAllowed) {
      res.status(403).json({
        error:
          "Lab operator privileges required. Configure ADMIN_EMAILS or operator role with a verified email.",
      });
      return;
    }
    next();
  } catch (error) {
    console.error("Admin verification failed:", error);
    res.status(401).json({ error: "Invalid or expired session token." });
  }
};

const PLAN_RPM_LIMITS: Record<string, number> = {
  developer: 20,
  growth: 120,
  enterprise: 300,
};

export const resolveApiCaller = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    req.authMode = "web_sandbox";
    req.callerPlan = "sandbox";

    const ip = getClientIp(req);
    const [minCheck, hrCheck] = await Promise.all([
      checkDistributedRateLimit(`sandbox:min:${ip}`, 60_000, 12),
      checkDistributedRateLimit(`sandbox:hr:${ip}`, 60 * 60 * 1000, 45),
    ]);
    res.setHeader("X-RateLimit-Limit", "12");
    res.setHeader("X-RateLimit-Remaining", String(minCheck.remaining));

    if (!minCheck.allowed || !hrCheck.allowed) {
      const retryAfter = Math.max(
        minCheck.retryAfterSeconds,
        hrCheck.retryAfterSeconds
      );
      res.setHeader("Retry-After", String(retryAfter));
      res.status(429).json({
        error: {
          message:
            "Public sandbox rate limit reached. Sign in with Google or pass a WurieAI API key for dedicated quota.",
          type: "rate_limit_exceeded",
          code: "sandbox_rate_limit",
        },
      });
      return;
    }

    next();
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Malformed Authorization Bearer header." });
    return;
  }

  let ownerUid: string | null = null;

  if (token.startsWith("wurie_sk_live_")) {
    try {
      const keyRecord = await verifyBearerApiKey(token);
      if (!keyRecord) {
        res
          .status(401)
          .json({ error: "Invalid or revoked WurieAI API key." });
        return;
      }
      req.apiKeyRecord = keyRecord;
      req.authMode = "api_key";
      ownerUid = keyRecord.userUid;
    } catch (error) {
      console.error("Failed to verify API key:", error);
      res.status(500).json({ error: "API gateway authentication failed." });
      return;
    }
  } else {
    try {
      const decoded = await verifyAndSyncFirebaseUser(token);
      req.user = decoded;
      req.authMode = "firebase_session";
      ownerUid = decoded.uid;
    } catch (error) {
      console.error("Error verifying caller token:", error);
      res.status(401).json({ error: "Unauthorized: Invalid Bearer token." });
      return;
    }
  }

  if (ownerUid) {
    const quota = await getUserMonthlyQuotaStatus(ownerUid);
    req.callerPlan = quota.plan;

    const rpmLimit = PLAN_RPM_LIMITS[quota.plan] ?? PLAN_RPM_LIMITS.developer;
    const rpmCheck = await checkDistributedRateLimit(
      `caller:min:${ownerUid}`,
      60_000,
      rpmLimit
    );
    res.setHeader("X-RateLimit-Limit", String(rpmLimit));
    res.setHeader("X-RateLimit-Remaining", String(rpmCheck.remaining));

    if (!rpmCheck.allowed) {
      res.setHeader("Retry-After", String(rpmCheck.retryAfterSeconds));
      res.status(429).json({
        error: {
          message:
            req.authMode === "api_key"
              ? `Per-minute rate limit (${rpmLimit} req/min) exceeded for your ${quota.plan} API plan.`
              : `Wuuri's fair-use rate limit was reached. Please retry in ${rpmCheck.retryAfterSeconds} seconds.`,
          type: "rate_limit_exceeded",
          code: "rpm_limit_exceeded",
        },
      });
      return;
    }

    if (quota.monthlyTokensUsed >= quota.monthlyQuotaTokens) {
      const resetAt = Date.parse(`${quota.resetDate}T00:00:00.000Z`);
      const retryAfterSeconds = Number.isFinite(resetAt)
        ? Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))
        : 86_400;
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.status(429).json({
        error: {
          message:
            req.authMode === "api_key"
              ? `Monthly token quota (${quota.monthlyQuotaTokens.toLocaleString()} tokens) reached for your ${quota.plan} API plan. Contact lab@wurieai.com for API options.`
              : `You've reached Wuuri's free monthly fair-use allowance of ${quota.monthlyQuotaTokens.toLocaleString()} tokens. It resets on ${quota.resetDate}; Wuuri has no paid upgrade.`,
          type: "rate_limit_exceeded",
          code: "monthly_quota_exceeded",
        },
        quota,
      });
      return;
    }
  }

  next();
};

export function requireApiScope(needed: "chat" | "audio" | "documents") {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.authMode !== "api_key") {
      next();
      return;
    }
    const rawScope = (req.apiKeyRecord?.scope || "").toLowerCase();
    const allowed = rawScope === "all" || rawScope.includes(needed);
    if (!allowed) {
      res.status(403).json({
        error: {
          message: `This API key lacks the '${needed}' scope (granted: '${req.apiKeyRecord?.scope || "none"}'). Mint a new key with '${needed}' access on the Platform page.`,
          type: "permission_error",
          code: "insufficient_api_key_scope",
        },
      });
      return;
    }
    next();
  };
}

export const optionalFirebaseUser = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length).trim();
    if (token && !token.startsWith("wurie_sk_live_")) {
      try {
        req.user = await verifyAndSyncFirebaseUser(token);
      } catch {
        // Proceed anonymously for public pilot request submissions
      }
    }
  }
  next();
};
