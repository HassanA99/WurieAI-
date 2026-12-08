import crypto from "node:crypto";

export interface GuineaPhoneValidation {
  valid: boolean;
  normalized: string;
  masked: string;
  error?: string;
}

export type CheckoutChannelPreference =
  | "auto"
  | "ussd_direct"
  | "cinetpay"
  | "paycard"
  | "orange_webpay";

export type PaymentOrderProvider =
  | "orange_money_guinea"
  | "cinetpay_gnf"
  | "paycard_gnf";

export type PaymentOrderMode =
  | "ussd_manual"
  | "orange_webpay"
  | "cinetpay"
  | "paycard";

/**
 * Validates and masks Guinea (+224) mobile numbers.
 * Guinea mobile numbers are 9 digits starting with 6 (e.g. 620 12 34 56).
 */
export function validateGuineaOrangePhone(raw: unknown): GuineaPhoneValidation {
  if (typeof raw !== "string") {
    return {
      valid: false,
      normalized: "",
      masked: "",
      error: "Please enter your Guinea mobile number (e.g. 620 12 34 56).",
    };
  }

  let digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("00224")) {
    digits = digits.slice(5);
  } else if (digits.startsWith("224") && digits.length >= 11) {
    digits = digits.slice(3);
  }

  if (!/^6[0-9]{8}$/.test(digits)) {
    return {
      valid: false,
      normalized: "",
      masked: "",
      error:
        "Enter a valid 9-digit Guinea mobile number starting with 6 (e.g. +224 620 12 34 56).",
    };
  }

  const normalized = `224${digits}`;
  const masked = `+224 ${digits.slice(0, 3)} ••• •${digits.slice(7, 9)}`;
  return { valid: true, normalized, masked };
}

export function isOrangeWebPayConfigured(): boolean {
  return Boolean(
    process.env.ORANGE_MONEY_CLIENT_ID?.trim() &&
      process.env.ORANGE_MONEY_CLIENT_SECRET?.trim() &&
      process.env.ORANGE_MONEY_MERCHANT_KEY?.trim()
  );
}

export function isCinetPayConfigured(): boolean {
  return Boolean(
    process.env.CINETPAY_API_KEY?.trim() &&
      process.env.CINETPAY_SITE_ID?.trim()
  );
}

export function isPayCardConfigured(): boolean {
  return Boolean(process.env.PAYCARD_MERCHANT_CODE?.trim());
}

export function getPaymentProvidersStatus() {
  return {
    ussdDirect: true,
    cinetpay: isCinetPayConfigured(),
    paycard: isPayCardConfigured(),
    orangeWebpay: isOrangeWebPayConfigured(),
  };
}

export interface GatewayInitResult {
  provider: PaymentOrderProvider;
  mode: PaymentOrderMode;
  paymentUrl?: string;
  payToken?: string;
  notifToken?: string;
}

export async function initiateOrangeWebPayIfConfigured(input: {
  orderRef: string;
  amountGnf: number;
  appBaseUrl: string;
}): Promise<GatewayInitResult> {
  const clientId = process.env.ORANGE_MONEY_CLIENT_ID?.trim();
  const clientSecret = process.env.ORANGE_MONEY_CLIENT_SECRET?.trim();
  const merchantKey = process.env.ORANGE_MONEY_MERCHANT_KEY?.trim();

  if (!clientId || !clientSecret || !merchantKey) {
    return { provider: "orange_money_guinea", mode: "ussd_manual" };
  }

  try {
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
      "base64"
    );
    const tokenRes = await fetch("https://api.orange.com/oauth/v3/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: "grant_type=client_credentials",
    });

    if (!tokenRes.ok) {
      return { provider: "orange_money_guinea", mode: "ussd_manual" };
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return { provider: "orange_money_guinea", mode: "ussd_manual" };
    }

    const cleanBase = input.appBaseUrl.replace(/\/+$/, "");
    const payRes = await fetch(
      "https://api.orange.com/orange-money-webpay/gn/v1/webpayment",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          merchant_key: merchantKey,
          currency: "GNF",
          order_id: input.orderRef,
          amount: input.amountGnf,
          return_url: `${cleanBase}/platform?tab=pricing&om_order=${encodeURIComponent(
            input.orderRef
          )}#orange-money`,
          cancel_url: `${cleanBase}/platform?tab=pricing&om_cancelled=1#orange-money`,
          notif_url: `${cleanBase}/api/payments/orange-money/webhook`,
          lang: "fr",
          reference: `WurieAI-${input.orderRef}`,
        }),
      }
    );

    if (!payRes.ok) {
      return { provider: "orange_money_guinea", mode: "ussd_manual" };
    }

    const payData = (await payRes.json()) as {
      payment_url?: string;
      pay_token?: string;
      notif_token?: string;
    };

    if (!payData.payment_url || !payData.notif_token) {
      return { provider: "orange_money_guinea", mode: "ussd_manual" };
    }

    const parsedUrl = new URL(payData.payment_url);
    if (parsedUrl.protocol !== "https:") {
      return { provider: "orange_money_guinea", mode: "ussd_manual" };
    }

    return {
      provider: "orange_money_guinea",
      mode: "orange_webpay",
      paymentUrl: parsedUrl.toString(),
      payToken: payData.pay_token || crypto.randomBytes(12).toString("hex"),
      notifToken: payData.notif_token,
    };
  } catch (err) {
    console.error("Orange WebPay init fallback to USSD:", err);
    return { provider: "orange_money_guinea", mode: "ussd_manual" };
  }
}

export async function initiateCinetPayCheckout(input: {
  orderRef: string;
  amountGnf: number;
  packName: string;
  phoneNormalized: string;
  userEmail?: string | null;
  appBaseUrl: string;
}): Promise<GatewayInitResult | null> {
  const apiKey = process.env.CINETPAY_API_KEY?.trim();
  const siteId = process.env.CINETPAY_SITE_ID?.trim();
  if (!apiKey || !siteId) return null;

  try {
    const cleanBase = input.appBaseUrl.replace(/\/+$/, "");
    const safeDesc = input.packName.replace(/[^A-Za-z0-9 .()-]/g, "").slice(0, 64) || "WurieAI Prepaid Tokens";
    const payRes = await fetch("https://api-checkout.cinetpay.com/v2/payment", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        apikey: apiKey,
        site_id: siteId,
        transaction_id: input.orderRef,
        amount: Math.round(input.amountGnf),
        currency: "GNF",
        description: safeDesc,
        notify_url: `${cleanBase}/api/payments/cinetpay/webhook`,
        return_url: `${cleanBase}/platform?tab=pricing&cinetpay_order=${encodeURIComponent(
          input.orderRef
        )}#orange-money`,
        channels: "ALL",
        lang: "fr",
        customer_phone_number: input.phoneNormalized,
        customer_email: input.userEmail || undefined,
      }),
    });

    if (!payRes.ok) return null;

    const json = (await payRes.json()) as {
      code?: string | number;
      data?: { payment_url?: string; payment_token?: string };
    };
    const paymentUrl = json?.data?.payment_url;
    if (!paymentUrl) return null;

    const parsed = new URL(paymentUrl);
    if (parsed.protocol !== "https:") return null;

    return {
      provider: "cinetpay_gnf",
      mode: "cinetpay",
      paymentUrl: parsed.toString(),
      payToken: json?.data?.payment_token || input.orderRef,
    };
  } catch (err) {
    console.error("CinetPay checkout init failed:", err);
    return null;
  }
}

export function verifyCinetPayHmacSignature(
  body: Record<string, unknown>,
  headerToken: string | undefined
): boolean {
  const secretKey = process.env.CINETPAY_SECRET_KEY?.trim();
  if (!secretKey) {
    // Secret key not configured — caller must still verify via server-to-server check API
    return true;
  }
  if (!headerToken) return false;

  const fields = [
    body.cpm_site_id,
    body.cpm_trans_id,
    body.cpm_trans_date,
    body.cpm_amount,
    body.cpm_currency,
    body.signature,
    body.payment_method,
    body.cel_phone_num,
    body.cpm_phone_prefixe,
    body.cpm_language,
    body.cpm_version,
    body.cpm_payment_config,
    body.cpm_page_action,
    body.cpm_custom,
    body.cpm_designation,
    body.cpm_error_message,
  ]
    .map((v) => (v === undefined || v === null ? "" : String(v)))
    .join("");

  const expectedHex = crypto
    .createHmac("sha256", secretKey)
    .update(fields)
    .digest("hex");

  const a = Buffer.from(expectedHex.toLowerCase(), "utf8");
  const b = Buffer.from(headerToken.trim().toLowerCase(), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function verifyCinetPayTransaction(input: {
  orderRef: string;
  expectedAmountGnf: number;
}): Promise<{ verified: boolean; status: string }> {
  const apiKey = process.env.CINETPAY_API_KEY?.trim();
  const siteId = process.env.CINETPAY_SITE_ID?.trim();
  if (!apiKey || !siteId) {
    return { verified: false, status: "NOT_CONFIGURED" };
  }

  try {
    const res = await fetch("https://api-checkout.cinetpay.com/v2/payment/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        apikey: apiKey,
        site_id: siteId,
        transaction_id: input.orderRef,
      }),
    });
    if (!res.ok) {
      return { verified: false, status: `HTTP_${res.status}` };
    }
    const json = (await res.json()) as {
      code?: string;
      data?: {
        status?: string;
        amount?: string | number;
        currency?: string;
      };
    };

    const status = String(json?.data?.status || "").toUpperCase();
    const currency = String(json?.data?.currency || "").toUpperCase();
    const paidAmount = Number(json?.data?.amount ?? 0);

    const verified =
      (status === "ACCEPTED" || status === "VALIDATED") &&
      currency === "GNF" &&
      Number.isFinite(paidAmount) &&
      paidAmount >= input.expectedAmountGnf;

    return { verified, status: status || "UNKNOWN" };
  } catch {
    return { verified: false, status: "NETWORK_ERROR" };
  }
}

export async function initiatePayCardCheckout(input: {
  orderRef: string;
  amountGnf: number;
  packName: string;
  appBaseUrl: string;
}): Promise<GatewayInitResult | null> {
  const merchantCode = process.env.PAYCARD_MERCHANT_CODE?.trim();
  if (!merchantCode) return null;

  try {
    const cleanBase = input.appBaseUrl.replace(/\/+$/, "");
    const safeDesc =
      input.packName.replace(/[^A-Za-z0-9 .()-]/g, "").slice(0, 64) ||
      "WurieAI Prepaid Tokens";

    const res = await fetch("https://mapaycard.com/epay/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        c: merchantCode,
        amount: Math.round(input.amountGnf),
        description: safeDesc,
        reference: input.orderRef,
        callback_url: `${cleanBase}/api/payments/paycard/callback?order_ref=${encodeURIComponent(
          input.orderRef
        )}`,
        redirect_with_get: "on",
      }),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as {
      code?: number | string;
      payment_url?: string;
      url?: string;
      operation_reference?: string;
    };

    const rawUrl = json.payment_url || json.url;
    if (!rawUrl) return null;
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return null;

    return {
      provider: "paycard_gnf",
      mode: "paycard",
      paymentUrl: parsed.toString(),
      payToken: json.operation_reference || input.orderRef,
    };
  } catch (err) {
    console.error("PayCard checkout init failed:", err);
    return null;
  }
}

export async function verifyPayCardTransaction(input: {
  operationRef: string;
  expectedAmountGnf: number;
}): Promise<{ verified: boolean; status: string }> {
  const merchantCode = process.env.PAYCARD_MERCHANT_CODE?.trim();
  if (!merchantCode) {
    return { verified: false, status: "NOT_CONFIGURED" };
  }

  try {
    const url = `https://mapaycard.com/epay/${encodeURIComponent(
      merchantCode
    )}/${encodeURIComponent(input.operationRef)}/status`;
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      return { verified: false, status: `HTTP_${res.status}` };
    }
    const json = (await res.json()) as {
      status?: string;
      amount?: string | number;
    };
    const status = String(json.status || "").toLowerCase();
    const amount = Number(json.amount ?? 0);
    // PayCard requires checking explicit 'success' status string (plus matching amount when returned)
    const amountOk =
      json.amount === undefined ||
      (Number.isFinite(amount) && amount >= input.expectedAmountGnf);

    return {
      verified: status === "success" && amountOk,
      status: status || "unknown",
    };
  } catch {
    return { verified: false, status: "network_error" };
  }
}

export async function initiateGuineaCheckout(input: {
  preferredMethod?: CheckoutChannelPreference;
  orderRef: string;
  amountGnf: number;
  packName: string;
  phoneNormalized: string;
  userEmail?: string | null;
  appBaseUrl: string;
}): Promise<GatewayInitResult> {
  const pref = input.preferredMethod || "auto";

  if (pref === "ussd_direct") {
    return { provider: "orange_money_guinea", mode: "ussd_manual" };
  }

  if (pref === "cinetpay" || (pref === "auto" && isCinetPayConfigured())) {
    const res = await initiateCinetPayCheckout(input);
    if (res) return res;
  }

  if (pref === "paycard" || (pref === "auto" && isPayCardConfigured())) {
    const res = await initiatePayCardCheckout(input);
    if (res) return res;
  }

  if (
    pref === "orange_webpay" ||
    (pref === "auto" && isOrangeWebPayConfigured())
  ) {
    return initiateOrangeWebPayIfConfigured(input);
  }

  return { provider: "orange_money_guinea", mode: "ussd_manual" };
}
