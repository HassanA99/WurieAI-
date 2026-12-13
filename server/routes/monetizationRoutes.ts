import crypto from "node:crypto";
import express from "express";
import { isAdFreeEntitlementActive } from "../monetization.ts";
import {
  type CheckoutChannelPreference,
  getPaymentProvidersStatus,
  initiateGuineaCheckout,
  validateGuineaOrangePhone,
  verifyCinetPayHmacSignature,
  verifyCinetPayTransaction,
  verifyPayCardTransaction,
} from "../payments.ts";
import {
  ALLOWED_SPONSOR_CATEGORIES,
  sanitizeSponsorTargetUrl,
} from "../utils/validation.ts";
import {
  checkSharedRateLimit,
  createAdminSponsorCampaign,
  createOrangeMoneyOrder,
  deleteAdminSponsorCampaign,
  getMonetizationConfig,
  getPaymentOrderRowByRef,
  getPaymentOrderRowForUser,
  listAdminPaymentOrders,
  listAdminSponsorCampaigns,
  listUserPaymentOrders,
  matchActiveSponsor,
  ORANGE_MONEY_PACKS,
  type OrangeMoneyPack,
  recordSponsorEvent,
  rejectPaymentOrderAdmin,
  settlePaymentOrderAtomically,
  submitUssdReceiptForOrder,
  updateAdminSponsorCampaign,
  updateMonetizationConfig,
} from "../../src/db/repository.ts";
import { getUserByUid } from "../../src/db/users.ts";
import {
  type AuthRequest,
  getClientIp,
  optionalFirebaseUser,
  requireAdmin,
  requireAuth,
} from "../../src/middleware/auth.ts";

const TOKEN_PACK_SALES_ENABLED = true;

export function registerMonetizationRoutes(app: express.Express): void {
  // Free Public Wuuri Tier: Privacy-Safe Direct Sponsor Match
  app.get(
    "/api/sponsors/match",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        let userPlan = "guest";
        let isPaidAdFree = false;
        if (req.user?.uid) {
          const profile = await getUserByUid(req.user.uid);
          if (profile?.plan) userPlan = profile.plan;
          if (profile) {
            isPaidAdFree = isAdFreeEntitlementActive(profile);
          }
        }
        if (isPaidAdFree) {
          res.json({
            isPaidAdFree: true,
            plan: userPlan,
            config: {
              directSponsorsEnabled: false,
              adsenseEnabled: false,
              adsenseClientId: "",
              adsenseSlotId: "",
            },
            sponsor: null,
          });
          return;
        }

        const rawCat = String(req.query.category || "general")
          .trim()
          .toLowerCase();
        const category = ALLOWED_SPONSOR_CATEGORIES.has(rawCat)
          ? rawCat
          : "general";
        const language = String(req.query.language || "all")
          .trim()
          .slice(0, 32);

        const config = await getMonetizationConfig();
        const sponsor = config.directSponsorsEnabled
          ? await matchActiveSponsor({ category, language })
          : null;

        res.json({
          isPaidAdFree: false,
          plan: userPlan,
          config: {
            directSponsorsEnabled: config.directSponsorsEnabled,
            adsenseEnabled: false,
            adsenseClientId: "",
            adsenseSlotId: "",
          },
          sponsor,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load sponsor placement";
        res.status(500).json({ error: message });
      }
    }
  );

  // Rate-Limited Aggregate Impression / Click Counter (zero PII logged)
  app.post("/api/sponsors/track", async (req, res) => {
    try {
      const campaignId =
        typeof req.body?.campaignId === "string"
          ? req.body.campaignId.trim().slice(0, 80)
          : "";
      const event = req.body?.event;
      if (!campaignId || (event !== "impression" && event !== "click")) {
        res.status(400).json({
          error:
            "Valid campaignId and event ('impression' | 'click') required.",
        });
        return;
      }
      const ip = getClientIp(req);
      const allowed = await checkSharedRateLimit(
        `sponsor:${event}:${ip}:${campaignId}`,
        25,
        60_000
      );
      if (!allowed.allowed) {
        res.status(429).json({ error: "Rate limit exceeded." });
        return;
      }
      const ok = await recordSponsorEvent(campaignId, event);
      res.json({ tracked: ok });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to track sponsor event";
      res.status(500).json({ error: message });
    }
  });

  // Founder-Only Direct Sponsor Campaign Manager
  app.get(
    "/api/admin/sponsors",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const [config, campaigns] = await Promise.all([
          getMonetizationConfig(),
          listAdminSponsorCampaigns(),
        ]);
        res.json({ config, campaigns });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load sponsor console";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/sponsors/config",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const directSponsorsEnabled = req.body?.directSponsorsEnabled;
        if (typeof directSponsorsEnabled !== "boolean") {
          res.status(400).json({
            error: "directSponsorsEnabled must be a boolean.",
          });
          return;
        }
        const config = await updateMonetizationConfig({
          directSponsorsEnabled,
          adsenseEnabled: false,
          adsenseClientId: "",
          adsenseSlotId: "",
          updatedByEmail: req.user?.email || "founder@wurieai.com",
        });
        res.json({ config });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to save ad settings";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/admin/sponsors",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const sponsorName = String(req.body?.sponsorName || "").trim();
        const headline = String(req.body?.headline || "").trim();
        const bodyText = String(req.body?.bodyText || "").trim();
        const ctaLabel =
          String(req.body?.ctaLabel || "Learn more")
            .trim()
            .slice(0, 32) || "Learn more";
        const targetUrl = sanitizeSponsorTargetUrl(req.body?.targetUrl);
        const rawCat = String(req.body?.categoryTag || "general")
          .trim()
          .toLowerCase();
        const categoryTag = ALLOWED_SPONSOR_CATEGORIES.has(rawCat)
          ? rawCat
          : "general";
        const languageTag =
          String(req.body?.languageTag || "all")
            .trim()
            .slice(0, 32) || "all";
        const priority = Math.min(
          1000,
          Math.max(1, Number(req.body?.priority) || 10)
        );
        const active = req.body?.active !== false;

        if (sponsorName.length < 2 || sponsorName.length > 60) {
          res
            .status(400)
            .json({ error: "Sponsor name must be 2–60 characters." });
          return;
        }
        if (headline.length < 5 || headline.length > 120) {
          res.status(400).json({ error: "Headline must be 5–120 characters." });
          return;
        }
        if (bodyText.length < 10 || bodyText.length > 280) {
          res
            .status(400)
            .json({ error: "Description must be 10–280 characters." });
          return;
        }
        if (!targetUrl) {
          res.status(400).json({
            error: "Target URL must be a valid http:// or https:// URL.",
          });
          return;
        }

        const campaign = await createAdminSponsorCampaign({
          sponsorName,
          headline,
          bodyText,
          ctaLabel,
          targetUrl,
          categoryTag,
          languageTag,
          priority,
          active,
        });
        res.status(201).json({ campaign });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to create sponsor";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/sponsors/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const id = String(req.params.id);
        const patch: Parameters<typeof updateAdminSponsorCampaign>[1] = {};

        if (typeof req.body?.active === "boolean") {
          patch.active = req.body.active;
        }
        if (typeof req.body?.sponsorName === "string") {
          const val = req.body.sponsorName.trim();
          if (val.length < 2 || val.length > 60) {
            res
              .status(400)
              .json({ error: "Sponsor name must be 2–60 characters." });
            return;
          }
          patch.sponsorName = val;
        }
        if (typeof req.body?.headline === "string") {
          const val = req.body.headline.trim();
          if (val.length < 5 || val.length > 120) {
            res
              .status(400)
              .json({ error: "Headline must be 5–120 characters." });
            return;
          }
          patch.headline = val;
        }
        if (typeof req.body?.bodyText === "string") {
          const val = req.body.bodyText.trim();
          if (val.length < 10 || val.length > 280) {
            res
              .status(400)
              .json({ error: "Description must be 10–280 characters." });
            return;
          }
          patch.bodyText = val;
        }
        if (typeof req.body?.targetUrl === "string") {
          const url = sanitizeSponsorTargetUrl(req.body.targetUrl);
          if (!url) {
            res.status(400).json({ error: "Invalid target URL." });
            return;
          }
          patch.targetUrl = url;
        }

        const updated = await updateAdminSponsorCampaign(id, patch);
        if (!updated) {
          res.status(404).json({ error: "Sponsor campaign not found." });
          return;
        }
        res.json({ campaign: updated });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to update sponsor";
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    "/api/admin/sponsors/:id",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const ok = await deleteAdminSponsorCampaign(String(req.params.id));
        if (!ok) {
          res.status(404).json({ error: "Sponsor campaign not found." });
          return;
        }
        res.json({ deleted: true });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to delete sponsor";
        res.status(500).json({ error: message });
      }
    }
  );

  // Guinea Mobile Money (*144# / *146# USSD, CinetPay, PayCard & Orange Money WebPay)
  app.get(
    "/api/payments/orange-money/config",
    optionalFirebaseUser,
    async (req: AuthRequest, res) => {
      try {
        const [config, orders] = await Promise.all([
          getMonetizationConfig(),
          req.user?.uid
            ? listUserPaymentOrders(req.user.uid)
            : Promise.resolve([]),
        ]);
        const providers = getPaymentProvidersStatus();
        res.json({
          packSalesEnabled: TOKEN_PACK_SALES_ENABLED,
          packs: TOKEN_PACK_SALES_ENABLED
            ? Object.values(ORANGE_MONEY_PACKS)
            : [],
          merchantCode: config.orangeMerchantCode,
          merchantName: config.orangeMerchantName,
          webpayConfigured: providers.orangeWebpay,
          providers,
          orders,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load Guinea payment options";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/payments/orange-money/initiate",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        if (!TOKEN_PACK_SALES_ENABLED) {
          res.status(503).json({
            error:
              "New token pack orders are paused while Wuuri and API usage are separated. Existing payment orders remain available for verification and settlement.",
            code: "token_pack_sales_paused",
          });
          return;
        }

        const uid = req.user!.uid;
        const limit = await checkSharedRateLimit(
          `om-init:${uid}`,
          12,
          10 * 60_000
        );
        if (!limit.allowed) {
          res.status(429).json({
            error: "Too many payment attempts. Please wait a few minutes.",
          });
          return;
        }

        const rawPackId = String(req.body?.packId || "").trim();
        if (!(rawPackId in ORANGE_MONEY_PACKS)) {
          res.status(400).json({ error: "Invalid token pack." });
          return;
        }
        const packId = rawPackId as OrangeMoneyPack["id"];
        const pack = ORANGE_MONEY_PACKS[packId];

        const phoneCheck = validateGuineaOrangePhone(req.body?.phoneNumber);
        if (!phoneCheck.valid) {
          res.status(400).json({ error: phoneCheck.error });
          return;
        }

        const rawMethod = String(req.body?.preferredMethod || "auto").trim();
        const ALLOWED_METHODS = new Set<CheckoutChannelPreference>([
          "auto",
          "ussd_direct",
          "cinetpay",
          "paycard",
          "orange_webpay",
        ]);
        const preferredMethod: CheckoutChannelPreference = ALLOWED_METHODS.has(
          rawMethod as CheckoutChannelPreference
        )
          ? (rawMethod as CheckoutChannelPreference)
          : "auto";

        const orderRef = `WR-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
        const rawHost = String(req.get("host") || "wurieai.com").trim();
        const safeHost = /^[a-zA-Z0-9.-]+(:[0-9]{1,5})?$/.test(rawHost)
          ? rawHost
          : "wurieai.com";
        const appBaseUrl =
          process.env.APP_URL?.trim() || `${req.protocol}://${safeHost}`;

        const checkout = await initiateGuineaCheckout({
          preferredMethod,
          orderRef,
          amountGnf: pack.amountGnf,
          packName: pack.name,
          phoneNormalized: phoneCheck.normalized,
          userEmail: req.user?.email || null,
          appBaseUrl,
        });

        const order = await createOrangeMoneyOrder({
          userUid: uid,
          packId,
          phoneNormalized: phoneCheck.normalized,
          phoneMasked: phoneCheck.masked,
          provider: checkout.provider,
          mode: checkout.mode,
          orderRef,
          payToken: checkout.payToken ?? null,
          notifToken: checkout.notifToken ?? null,
        });

        const config = await getMonetizationConfig();
        res.status(201).json({
          order,
          paymentUrl: checkout.paymentUrl ?? null,
          merchantCode: config.orangeMerchantCode,
          merchantName: config.orangeMerchantName,
          ussdMenuCode: "*144#",
          ussdConfirmCode: "*146#",
          ussdCode: "*146#",
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to initiate Guinea Mobile Money order";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/payments/orange-money/confirm-ussd",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orderId = String(req.body?.orderId || "").trim();
        const ussdReceiptRef = String(req.body?.ussdReceiptRef || "").trim();
        if (!orderId) {
          res.status(400).json({ error: "Order ID is required." });
          return;
        }
        if (!/^[A-Za-z0-9._-]{4,48}$/.test(ussdReceiptRef)) {
          res.status(400).json({
            error:
              "Enter the 4–48 character transaction ID from your Orange Money SMS receipt.",
          });
          return;
        }

        const updated = await submitUssdReceiptForOrder({
          orderId,
          userUid: req.user!.uid,
          ussdReceiptRef,
        });
        if (!updated) {
          res.status(404).json({
            error: "Pending payment order not found for your account.",
          });
          return;
        }
        res.json({ order: updated });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to submit USSD transaction reference";
        res.status(500).json({ error: message });
      }
    }
  );

  // Authenticated Server-to-Server Gateway Status Verification (CinetPay / PayCard)
  app.post(
    "/api/payments/verify-status",
    requireAuth,
    async (req: AuthRequest, res) => {
      try {
        const orderRefOrId = String(
          req.body?.orderRef || req.body?.orderId || ""
        ).trim();
        if (!orderRefOrId) {
          res.status(400).json({ error: "orderRef or orderId is required." });
          return;
        }
        const row = await getPaymentOrderRowForUser(
          orderRefOrId,
          req.user!.uid
        );
        if (!row) {
          res.status(404).json({ error: "Order not found for your account." });
          return;
        }
        if (row.status === "paid") {
          const orders = await listUserPaymentOrders(req.user!.uid);
          const match = orders.find((o) => o.id === row.id);
          res.json({ verified: true, alreadyPaid: true, order: match ?? null });
          return;
        }

        if (row.provider === "cinetpay_gnf" || row.mode === "cinetpay") {
          const check = await verifyCinetPayTransaction({
            orderRef: row.orderRef,
            expectedAmountGnf: row.amountGnf,
          });
          if (!check.verified) {
            res.json({ verified: false, gatewayStatus: check.status });
            return;
          }
          const settled = await settlePaymentOrderAtomically({
            orderId: row.id,
            reviewedByEmail: "cinetpay-verified-api",
          });
          res.json({
            verified: true,
            alreadyPaid: settled?.alreadyPaid ?? false,
            order: settled?.order ?? null,
          });
          return;
        }

        if (row.provider === "paycard_gnf" || row.mode === "paycard") {
          const check = await verifyPayCardTransaction({
            operationRef: row.payToken || row.orderRef,
            expectedAmountGnf: row.amountGnf,
          });
          if (!check.verified) {
            res.json({ verified: false, gatewayStatus: check.status });
            return;
          }
          const settled = await settlePaymentOrderAtomically({
            orderId: row.id,
            reviewedByEmail: "paycard-verified-api",
          });
          res.json({
            verified: true,
            alreadyPaid: settled?.alreadyPaid ?? false,
            order: settled?.order ?? null,
          });
          return;
        }

        res.json({
          verified: false,
          gatewayStatus: row.status,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Status verification failed";
        res.status(500).json({ error: message });
      }
    }
  );

  // Cryptographically Authenticated Orange Money WebPay Webhook (Atomic Settlement)
  app.post("/api/payments/orange-money/webhook", async (req, res) => {
    try {
      const status = String(req.body?.status || "")
        .trim()
        .toUpperCase();
      const orderRef = String(req.body?.order_id || "").trim();
      const notifToken =
        typeof req.body?.notif_token === "string"
          ? req.body.notif_token.trim()
          : "";

      if (!orderRef || !notifToken) {
        res.status(400).json({ error: "order_id and notif_token required." });
        return;
      }

      if (status !== "SUCCESS") {
        res.status(200).json({ received: true, settled: false, status });
        return;
      }

      const settled = await settlePaymentOrderAtomically({
        orderRef,
        notifToken,
        reviewedByEmail: "orange-webpay-webhook",
      });
      if (!settled) {
        res.status(404).json({ error: "Order not found." });
        return;
      }
      res.json({
        received: true,
        settled: true,
        alreadyPaid: settled.alreadyPaid,
        orderRef: settled.order.orderRef,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg === "INVALID_WEBHOOK_TOKEN" || msg === "WEBHOOK_TOKEN_MISSING") {
        res.status(401).json({ error: "Invalid Orange Money webhook token." });
        return;
      }
      res.status(500).json({ error: "Failed to process payment webhook." });
    }
  });

  // CinetPay Guinea Webhook (HMAC X-TOKEN check + Authoritative Server-to-Server v2/payment/check)
  app.post(
    "/api/payments/cinetpay/webhook",
    express.urlencoded({ extended: false, limit: "64kb" }),
    async (req, res) => {
      try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const orderRef = String(
          body.cpm_trans_id || body.transaction_id || ""
        ).trim();
        if (!orderRef) {
          res.status(400).json({ error: "cpm_trans_id required." });
          return;
        }

        const headerToken = req.header("x-token") || req.header("X-TOKEN");
        if (!verifyCinetPayHmacSignature(body, headerToken)) {
          res.status(401).json({ error: "Invalid CinetPay HMAC signature." });
          return;
        }

        const existing = await getPaymentOrderRowByRef(orderRef);
        if (!existing) {
          res.status(404).json({ error: "Order not found." });
          return;
        }

        const check = await verifyCinetPayTransaction({
          orderRef: existing.orderRef,
          expectedAmountGnf: existing.amountGnf,
        });
        if (!check.verified) {
          res.status(200).json({
            received: true,
            settled: false,
            gatewayStatus: check.status,
          });
          return;
        }

        const settled = await settlePaymentOrderAtomically({
          orderId: existing.id,
          reviewedByEmail: "cinetpay-webhook-verified",
        });
        res.json({
          received: true,
          settled: true,
          alreadyPaid: settled?.alreadyPaid ?? false,
          orderRef: existing.orderRef,
        });
      } catch {
        res.status(500).json({ error: "Failed to process CinetPay webhook." });
      }
    }
  );

  // PayCard Guinea Webhook & Callback
  app.post(
    "/api/payments/paycard/webhook",
    express.urlencoded({ extended: false, limit: "64kb" }),
    async (req, res) => {
      try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const orderRef = String(
          body.reference || body.order_ref || req.query.order_ref || ""
        ).trim();
        if (!orderRef) {
          res.status(400).json({ error: "reference required." });
          return;
        }

        const existing = await getPaymentOrderRowByRef(orderRef);
        if (!existing) {
          res.status(404).json({ error: "Order not found." });
          return;
        }

        const check = await verifyPayCardTransaction({
          operationRef: existing.payToken || existing.orderRef,
          expectedAmountGnf: existing.amountGnf,
        });
        if (!check.verified) {
          res.status(200).json({
            received: true,
            settled: false,
            gatewayStatus: check.status,
          });
          return;
        }

        const settled = await settlePaymentOrderAtomically({
          orderId: existing.id,
          reviewedByEmail: "paycard-webhook-verified",
        });
        res.json({
          received: true,
          settled: true,
          alreadyPaid: settled?.alreadyPaid ?? false,
          orderRef: existing.orderRef,
        });
      } catch {
        res.status(500).json({ error: "Failed to process PayCard webhook." });
      }
    }
  );

  app.get("/api/payments/paycard/callback", async (req, res) => {
    const orderRef = String(
      req.query.order_ref || req.query.reference || ""
    ).trim();
    if (orderRef) {
      try {
        const existing = await getPaymentOrderRowByRef(orderRef);
        if (existing && existing.status !== "paid") {
          const check = await verifyPayCardTransaction({
            operationRef: existing.payToken || existing.orderRef,
            expectedAmountGnf: existing.amountGnf,
          });
          if (check.verified) {
            await settlePaymentOrderAtomically({
              orderId: existing.id,
              reviewedByEmail: "paycard-callback-verified",
            });
          }
        }
      } catch {
        // redirect back safely even if gateway status check is transient
      }
    }
    const safeRef = encodeURIComponent(orderRef.slice(0, 32));
    res.redirect(
      `/upgrade${safeRef ? `?paycard_order=${safeRef}` : ""}#orange-money`
    );
  });

  // Founder-Only Guinea Payment Reconciliation & Merchant Settings
  app.get(
    "/api/admin/payments",
    requireAdmin,
    async (_req: AuthRequest, res) => {
      try {
        const [config, orders] = await Promise.all([
          getMonetizationConfig(),
          listAdminPaymentOrders(),
        ]);
        const providers = getPaymentProvidersStatus();
        res.json({
          orders,
          merchantCode: config.orangeMerchantCode,
          merchantName: config.orangeMerchantName,
          webpayConfigured: providers.orangeWebpay,
          providers,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load Guinea payment orders";
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    "/api/admin/payments/merchant",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const merchantCode = String(req.body?.merchantCode || "")
          .trim()
          .replace(/[^0-9+*#A-Za-z -]/g, "")
          .slice(0, 32);
        const merchantName =
          String(req.body?.merchantName || "WurieGroup SAS")
            .trim()
            .slice(0, 60) || "WurieGroup SAS";

        const current = await getMonetizationConfig();
        const updated = await updateMonetizationConfig({
          directSponsorsEnabled: current.directSponsorsEnabled,
          adsenseEnabled: current.adsenseEnabled,
          adsenseClientId: current.adsenseClientId,
          adsenseSlotId: current.adsenseSlotId,
          orangeMerchantCode: merchantCode,
          orangeMerchantName: merchantName,
          updatedByEmail: req.user?.email || "founder@wurieai.com",
        });
        res.json({
          merchantCode: updated.orangeMerchantCode,
          merchantName: updated.orangeMerchantName,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to save Orange Money merchant settings";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/admin/payments/:id/approve",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const result = await settlePaymentOrderAtomically({
          orderId: String(req.params.id),
          reviewedByEmail: req.user?.email || "founder@wurieai.com",
        });
        if (!result) {
          res.status(404).json({ error: "Payment order not found." });
          return;
        }
        res.json({
          order: result.order,
          alreadyPaid: result.alreadyPaid,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to settle Orange Money order";
        res.status(500).json({ error: message });
      }
    }
  );

  app.post(
    "/api/admin/payments/:id/reject",
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const order = await rejectPaymentOrderAdmin({
          orderId: String(req.params.id),
          reviewedByEmail: req.user?.email || "founder@wurieai.com",
        });
        if (!order) {
          res.status(404).json({
            error: "Unpaid payment order not found.",
          });
          return;
        }
        res.json({ order });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to reject Orange Money order";
        res.status(500).json({ error: message });
      }
    }
  );
}
