import * as React from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface OrangeMoneyPackDTO {
  id: "starter_gnf" | "pro_gnf" | "growth_gnf";
  name: string;
  amountGnf: number;
  usdApprox: string;
  tokensCredit: number;
  grantsGrowthPlan: boolean;
  summary: string;
}

interface PaymentOrderDTO {
  id: string;
  orderRef: string;
  provider?: string;
  packId: string;
  packName: string;
  amountGnf: number;
  tokensCredit: number;
  grantsGrowthPlan: boolean;
  phoneMasked: string;
  mode: string;
  ussdReceiptRef: string | null;
  status: string;
  reviewedByEmail: string | null;
  paidAt: string | null;
  createdAt: string;
}

interface ProvidersStatus {
  ussdDirect: boolean;
  cinetpay: boolean;
  paycard: boolean;
  orangeWebpay: boolean;
}

type ChannelPreference =
  | "auto"
  | "ussd_direct"
  | "cinetpay"
  | "paycard"
  | "orange_webpay";

interface ActiveCheckoutState {
  order: PaymentOrderDTO;
  paymentUrl: string | null;
  merchantCode: string;
  merchantName: string;
  ussdMenuCode: string;
  ussdConfirmCode: string;
}

interface OrangeMoneyCheckoutPanelProps {
  paidTokensBalance?: number;
  onCredited?: () => void;
}

function safeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function OrangeMoneyCheckoutPanel({
  paidTokensBalance = 0,
  onCredited,
}: OrangeMoneyCheckoutPanelProps) {
  const { search } = useLocation();
  const { user, signingIn, signInWithGoogle, getFreshToken } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [packSalesEnabled, setPackSalesEnabled] = React.useState<boolean | null>(
    null
  );
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [packs, setPacks] = React.useState<OrangeMoneyPackDTO[]>([]);
  const [merchantCode, setMerchantCode] = React.useState("");
  const [merchantName, setMerchantName] = React.useState("WurieGroup SAS");
  const [providers, setProviders] = React.useState<ProvidersStatus>({
    ussdDirect: true,
    cinetpay: false,
    paycard: false,
    orangeWebpay: false,
  });
  const [orders, setOrders] = React.useState<PaymentOrderDTO[]>([]);

  const [selectedPackId, setSelectedPackId] =
    React.useState<OrangeMoneyPackDTO["id"]>("starter_gnf");
  const [preferredMethod, setPreferredMethod] =
    React.useState<ChannelPreference>("auto");
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [initiating, setInitiating] = React.useState(false);

  const [activeCheckout, setActiveCheckout] =
    React.useState<ActiveCheckoutState | null>(null);
  const [receiptInputs, setReceiptInputs] = React.useState<
    Record<string, string>
  >({});
  const [submittingOrderId, setSubmittingOrderId] = React.useState<
    string | null
  >(null);
  const [verifyingOrderId, setVerifyingOrderId] = React.useState<string | null>(
    null
  );
  const [copiedRef, setCopiedRef] = React.useState<string | null>(null);
  const checkedReturnRef = React.useRef<string>("");

  const loadConfigAndOrders = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const headers: Record<string, string> = {};
      if (user) {
        const token = await getFreshToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch("/api/payments/orange-money/config", { headers });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to load payment and order status."
        );
      }
      if (typeof data?.packSalesEnabled !== "boolean") {
        throw new Error("Token pack availability is unavailable.");
      }
      setPackSalesEnabled(data.packSalesEnabled);
      if (Array.isArray(data.packs)) setPacks(data.packs);
      setMerchantCode(
        typeof data.merchantCode === "string" ? data.merchantCode : ""
      );
      setMerchantName(
        typeof data.merchantName === "string" && data.merchantName
          ? data.merchantName
          : "WurieGroup SAS"
      );
      if (data.providers) {
        setProviders({
          ussdDirect: true,
          cinetpay: Boolean(data.providers.cinetpay),
          paycard: Boolean(data.providers.paycard),
          orangeWebpay: Boolean(data.providers.orangeWebpay),
        });
      } else {
        setProviders((prev) => ({
          ...prev,
          orangeWebpay: Boolean(data.webpayConfigured),
        }));
      }
      if (Array.isArray(data.orders)) {
        setOrders(data.orders);
      } else {
        setOrders([]);
      }
    } catch (error) {
      setPackSalesEnabled(null);
      setLoadError(
        error instanceof Error
          ? error.message
          : "Unable to load payment and order status. Please retry."
      );
    } finally {
      setLoading(false);
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    void loadConfigAndOrders();
  }, [loadConfigAndOrders]);

  const verifyGatewayStatus = React.useCallback(
    async (orderRefOrId: string, silent = false) => {
      if (!user) return;
      setVerifyingOrderId(orderRefOrId);
      try {
        const token = await getFreshToken();
        if (!token) return;
        const res = await fetch("/api/payments/verify-status", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ orderRef: orderRefOrId }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (!silent) {
            toast.error(data.error || "Unable to verify gateway status.");
          }
          return;
        }
        if (data.verified && data.order) {
          const settled = data.order as PaymentOrderDTO;
          setOrders((prev) =>
            prev.map((o) => (o.id === settled.id ? settled : o))
          );
          setActiveCheckout((prev) =>
            prev && prev.order.id === settled.id
              ? { ...prev, order: settled }
              : prev
          );
          toast.success(
            `Order ${settled.orderRef} verified — tokens added`
          );
          onCredited?.();
        } else if (!silent) {
          toast.info(
            `Gateway status: ${data.gatewayStatus || "pending confirmation"}`
          );
        }
      } catch {
        if (!silent) {
          toast.error("Failed to check gateway payment status.");
        }
      } finally {
        setVerifyingOrderId(null);
      }
    },
    [user, getFreshToken, onCredited]
  );

  // Auto-verify returning CinetPay or PayCard redirect references server-side
  React.useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(search);
    const returnRef =
      params.get("cinetpay_order") ||
      params.get("paycard_order") ||
      params.get("om_order") ||
      "";
    if (!returnRef || checkedReturnRef.current === returnRef) return;
    checkedReturnRef.current = returnRef;
    void verifyGatewayStatus(returnRef, true);
  }, [search, user, verifyGatewayStatus]);

  const selectedPack =
    packs.find((p) => p.id === selectedPackId) ?? packs[0] ?? null;

  const hasAutomatedGateway =
    providers.cinetpay || providers.paycard || providers.orangeWebpay;

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!selectedPack) return;

    setInitiating(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");

      const res = await fetch("/api/payments/orange-money/initiate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          packId: selectedPack.id,
          phoneNumber,
          preferredMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to initiate Guinea checkout.");
      }

      const createdOrder = data.order as PaymentOrderDTO;
      setActiveCheckout({
        order: createdOrder,
        paymentUrl: typeof data.paymentUrl === "string" ? data.paymentUrl : null,
        merchantCode:
          typeof data.merchantCode === "string"
            ? data.merchantCode
            : merchantCode,
        merchantName:
          typeof data.merchantName === "string" && data.merchantName
            ? data.merchantName
            : merchantName,
        ussdMenuCode:
          typeof data.ussdMenuCode === "string" ? data.ussdMenuCode : "*144#",
        ussdConfirmCode:
          typeof data.ussdConfirmCode === "string"
            ? data.ussdConfirmCode
            : "*146#",
      });
      setOrders((prev) => [
        createdOrder,
        ...prev.filter((o) => o.id !== createdOrder.id),
      ]);
      setPhoneNumber("");
      toast.success(
        data.paymentUrl
          ? `Order ${createdOrder.orderRef} ready — complete checkout with gateway`
          : `Order ${createdOrder.orderRef} created — pay via *144# or confirm with *146#`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to create Guinea Mobile Money checkout."
      );
    } finally {
      setInitiating(false);
    }
  };

  const handleConfirmUssd = async (orderId: string, e: React.FormEvent) => {
    e.preventDefault();
    const receipt = (receiptInputs[orderId] || "").trim();
    if (!receipt) {
      toast.error("Enter the transaction ID from your Orange Money SMS.");
      return;
    }

    setSubmittingOrderId(orderId);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");

      const res = await fetch("/api/payments/orange-money/confirm-ussd", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId,
          ussdReceiptRef: receipt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Unable to submit USSD transaction receipt."
        );
      }

      const updatedOrder = data.order as PaymentOrderDTO;
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
      setActiveCheckout((prev) =>
        prev && prev.order.id === updatedOrder.id
          ? { ...prev, order: updatedOrder }
          : prev
      );
      setReceiptInputs((prev) => ({ ...prev, [orderId]: "" }));
      toast.success(
        "SMS reference submitted — tokens will be added after verification."
      );
      onCredited?.();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to submit USSD receipt reference."
      );
    } finally {
      setSubmittingOrderId(null);
    }
  };

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedRef(label);
    toast.success(`${label} copied`);
    window.setTimeout(() => {
      setCopiedRef((curr) => (curr === label ? null : curr));
    }, 1800);
  };

  const validGatewayUrl = safeHttpsUrl(activeCheckout?.paymentUrl);

  return (
    <div
      id="orange-money"
      className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-6 sm:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF6600] dark:text-[#FF8533]">
            <Smartphone className="h-3.5 w-3.5" />
            <span>
              {packSalesEnabled === false
                ? "Token pack purchases paused"
                : packSalesEnabled === true
                  ? "Guinea Payments · Orange Money (*144# / *146#), CinetPay & PayCard"
                  : "Payment availability"}
            </span>
          </div>
          <h3 className="mt-2 font-display text-2xl font-medium tracking-tight text-[#0F1420] dark:text-[#F4F6FA]">
            {packSalesEnabled === false
              ? "New token pack orders are paused"
              : packSalesEnabled === true
                ? "Token Packs in Guinean Francs (GNF)"
                : "Token pack status"}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
            {packSalesEnabled === false
              ? "New orders are paused while we separate Wuuri's free usage from developer API usage. Sign in to review or complete pending orders; previously credited balances are unchanged."
              : loadError ||
                (packSalesEnabled === null
                  ? "Checking token pack availability..."
                  : "Pay in GNF using Orange Money, CinetPay, PayCard, or WebPay when available.")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {paidTokensBalance > 0 && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-700/25 bg-emerald-500/10 px-3.5 py-2 text-xs">
              <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                +{paidTokensBalance.toLocaleString()} tokens added to your monthly allowance
              </span>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadConfigAndOrders()}
            disabled={loading}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {packSalesEnabled ? (
        <>
      {/* 3 GNF Pack Selector */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {packs.map((pack) => {
          const isSelected = selectedPack?.id === pack.id;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => setSelectedPackId(pack.id)}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-5 text-left transition-all cursor-pointer",
                isSelected
                  ? "border-[#2836D8] dark:border-[#5B76FF] bg-[#FAFAFB] dark:bg-[#090A0E]"
                  : "border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] hover:border-[#2836D8]/45 dark:hover:border-[#5B76FF]/45"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    {pack.name}
                  </span>
                  {pack.grantsGrowthPlan && (
                    <span className="font-mono text-[11px] font-medium text-[#2836D8] dark:text-[#5B76FF]">
                      Growth Tier
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-bold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                    {pack.amountGnf.toLocaleString()} GNF
                  </span>
                  <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    ({pack.usdApprox})
                  </span>
                </div>

                <p className="mt-2 font-mono text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  +
                  {(pack.tokensCredit / 1_000_000)
                    .toFixed(1)
                    .replace(/\.0$/, "")}
                  M additional tokens
                </p>
                <p className="mt-2 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                  {pack.summary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E3E6EE] dark:border-white/10 pt-3 text-[11px] font-mono">
                <span
                  className={cn(
                    "font-semibold",
                    isSelected
                      ? "text-[#2836D8] dark:text-[#5B76FF]"
                      : "text-[#6B7280] dark:text-[#7B8498]"
                  )}
                >
                  {isSelected ? "Selected pack" : "Select pack"}
                </span>
                <span className="text-[#6B7280] dark:text-[#7B8498]">
                  *144# / *146#
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Checkout Form + Active USSD / Gateway Confirmation Card */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleInitiate}
          className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-5 space-y-4 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              1. Enter Guinea Mobile Number
            </h4>
            <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
              {hasAutomatedGateway ? "Gateway + USSD" : "*144# / *146#"}
            </span>
          </div>

          {hasAutomatedGateway && (
            <div>
              <label
                htmlFor="om-channel"
                className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
              >
                Payment Channel
              </label>
              <select
                id="om-channel"
                value={preferredMethod}
                onChange={(e) =>
                  setPreferredMethod(e.target.value as ChannelPreference)
                }
                className="mt-1.5 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
              >
                <option value="auto">
                  Best Available Automatic Gateway
                </option>
                {providers.cinetpay && (
                  <option value="cinetpay">
                    CinetPay (Orange Money + MTN MoMo + Card)
                  </option>
                )}
                {providers.paycard && (
                  <option value="paycard">
                    PayCard Guinea (Orange + MTN + Local Card)
                  </option>
                )}
                {providers.orangeWebpay && (
                  <option value="orange_webpay">
                    Orange Money Guinée WebPay
                  </option>
                )}
                <option value="ussd_direct">
                  Direct Orange Money (*144# / *146# USSD)
                </option>
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="om-phone"
              className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
            >
              Guinea Mobile Number (+224)
            </label>
            <input
              id="om-phone"
              type="tel"
              inputMode="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+224 620 00 00 00"
              className="mt-1.5 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3.5 py-2.5 font-mono text-sm text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
              Accepts 9-digit Guinea mobile numbers starting with{" "}
              <span className="font-mono">6</span>. Numbers are hashed and masked
              in storage.
            </p>
          </div>

          {selectedPack && (
            <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] px-3.5 py-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#4E5668] dark:text-[#9CA5B8]">
                  Total due
                </span>
                <span className="font-mono font-semibold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                  {selectedPack.amountGnf.toLocaleString()} GNF
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                <span>{selectedPack.name}</span>
                <span className="font-mono tabular-nums">
                  +{selectedPack.tokensCredit.toLocaleString()} tok
                </span>
              </div>
            </div>
          )}

          {!user ? (
            <Button
              type="button"
              variant="accent"
              className="w-full"
              onClick={signInWithGoogle}
              disabled={signingIn}
            >
              <LogIn className="h-4 w-4" />
              <span>
                {signingIn
                  ? "Signing in..."
                  : "Sign in with Google to Pay in GNF"}
              </span>
            </Button>
          ) : (
            <Button
              type="submit"
              variant="accent"
              className="w-full"
              disabled={initiating || !selectedPack}
            >
              <Smartphone className="h-4 w-4" />
              <span>
                {initiating
                  ? "Creating Payment Order..."
                  : "Create Guinea Payment Order"}
              </span>
            </Button>
          )}
        </form>

        {/* Active Confirmation Step */}
        <div className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-5 lg:col-span-7 flex flex-col justify-between">
          {!activeCheckout ? (
            <div className="flex h-full flex-col justify-center space-y-3 py-4">
              <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                2. Confirm via *144# / *146# or Gateway
              </p>
              <h4 className="font-display text-lg font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                Direct Orange Money &amp; Gateway Verification
              </h4>
              <ol className="space-y-2 text-xs leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
                <li>
                  <strong className="text-[#0F1420] dark:text-[#F4F6FA]">
                    Pay via *144# (Paiement Marchand):
                  </strong>{" "}
                  Dial <span className="font-mono font-semibold">*144#</span> on
                  your Orange SIM, choose{" "}
                  <span className="italic">Paiement Marchand</span>, send the
                  exact GNF amount to{" "}
                  <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    {merchantName}
                  </span>
                  , and authorize with your secret PIN.
                </li>
                <li>
                  <strong className="text-[#0F1420] dark:text-[#F4F6FA]">
                    Confirm via *146# (Pushed Request):
                  </strong>{" "}
                  If a merchant payment request was sent to your phone (Orange
                  Money Pro or gateway push), dial{" "}
                  <span className="font-mono font-semibold">*146#</span> and
                  enter your PIN to confirm.
                </li>
                <li>
                  <strong className="text-[#0F1420] dark:text-[#F4F6FA]">
                    Automatic Gateway or SMS Verification:
                  </strong>{" "}
                  Automated CinetPay, PayCard, and Orange WebPay checkouts
                  unlock tokens via webhook; direct USSD transfers unlock once
                  you submit your SMS transaction ID.
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#FF6600] dark:text-[#FF8533]">
                    2. Complete Payment ({activeCheckout.order.mode})
                  </p>
                  <h4 className="mt-0.5 font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    Order {activeCheckout.order.orderRef} ·{" "}
                    <span className="font-mono tabular-nums">
                      {activeCheckout.order.amountGnf.toLocaleString()} GNF
                    </span>
                  </h4>
                </div>
                <span
                  className={cn(
                    "font-mono text-xs font-semibold",
                    activeCheckout.order.status === "paid"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : activeCheckout.order.status === "submitted"
                      ? "text-[#2836D8] dark:text-[#5B76FF]"
                      : "text-[#6B7280] dark:text-[#7B8498]"
                  )}
                >
                  {activeCheckout.order.status}
                </span>
              </div>

              {validGatewayUrl && (
                <div className="rounded-xl border border-[#2836D8]/30 bg-[#2836D8]/5 p-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs">
                    <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                      Instant Gateway Checkout Ready
                    </p>
                    <p className="text-[#4E5668] dark:text-[#9CA5B8]">
                      Complete payment with Orange Money, MTN MoMo, or card—then
                      tokens credit automatically.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={validGatewayUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6600] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e55c00] transition-colors"
                    >
                      <span>Open Payment Gateway</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    {(activeCheckout.order.mode === "cinetpay" ||
                      activeCheckout.order.mode === "paycard") &&
                      activeCheckout.order.status !== "paid" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={
                            verifyingOrderId === activeCheckout.order.orderRef
                          }
                          onClick={() =>
                            void verifyGatewayStatus(
                              activeCheckout.order.orderRef
                            )
                          }
                        >
                          {verifyingOrderId === activeCheckout.order.orderRef
                            ? "Checking..."
                            : "Verify Status"}
                        </Button>
                      )}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#E3E6EE] dark:border-white/10 bg-white dark:bg-[#11131A] p-4 space-y-2.5 text-xs">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      Dial on Phone
                    </p>
                    <p className="font-mono text-sm font-bold text-[#0F1420] dark:text-[#F4F6FA]">
                      {activeCheckout.ussdMenuCode} /{" "}
                      {activeCheckout.ussdConfirmCode}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      Merchant Code ({activeCheckout.merchantName})
                    </p>
                    <div className="flex items-center gap-1.5">
                      <p className="font-mono text-sm font-bold text-[#0F1420] dark:text-[#F4F6FA]">
                        {activeCheckout.merchantCode || "Pending Merchant Code"}
                      </p>
                      {activeCheckout.merchantCode && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              "Merchant code",
                              activeCheckout.merchantCode
                            )
                          }
                          aria-label="Copy merchant code"
                          className="text-[#6B7280] hover:text-[#2836D8] cursor-pointer"
                        >
                          {copiedRef === "Merchant code" ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                      Order Reference
                    </p>
                    <div className="flex items-center gap-1.5">
                      <p className="font-mono text-sm font-bold text-[#2836D8] dark:text-[#5B76FF]">
                        {activeCheckout.order.orderRef}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            "Order reference",
                            activeCheckout.order.orderRef
                          )
                        }
                        aria-label="Copy order reference"
                        className="text-[#6B7280] hover:text-[#2836D8] cursor-pointer"
                      >
                        {copiedRef === "Order reference" ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <p className="border-t border-[#E3E6EE] dark:border-white/10 pt-2.5 text-[11px] text-[#4E5668] dark:text-[#9CA5B8]">
                  Dial{" "}
                  <span className="font-mono font-semibold">
                    {activeCheckout.ussdMenuCode}
                  </span>{" "}
                  (Paiement Marchand) to send{" "}
                  <span className="font-mono font-semibold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                    {activeCheckout.order.amountGnf.toLocaleString()} GNF
                  </span>{" "}
                  from{" "}
                  <span className="font-mono">
                    {activeCheckout.order.phoneMasked}
                  </span>
                  , or confirm a pending merchant push via{" "}
                  <span className="font-mono font-semibold">
                    {activeCheckout.ussdConfirmCode}
                  </span>
                  .
                </p>
              </div>

              {activeCheckout.order.status !== "paid" &&
                activeCheckout.order.mode === "ussd_manual" && (
                  <form
                    onSubmit={(e) =>
                      handleConfirmUssd(activeCheckout.order.id, e)
                    }
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="text"
                      required
                      minLength={4}
                      maxLength={48}
                      value={receiptInputs[activeCheckout.order.id] ?? ""}
                      onChange={(e) =>
                        setReceiptInputs((prev) => ({
                          ...prev,
                          [activeCheckout.order.id]: e.target.value,
                        }))
                      }
                      placeholder="Paste Orange Money SMS Transaction ID (e.g. MP261204.1422.A8812)"
                      className="flex-1 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={submittingOrderId === activeCheckout.order.id}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {submittingOrderId === activeCheckout.order.id
                          ? "Submitting..."
                          : "Submit SMS Receipt"}
                      </span>
                    </Button>
                  </form>
                )}
            </div>
          )}
        </div>
      </div>
        </>
      ) : (
        <div
          className="mt-6 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-5 text-sm text-[#4E5668] dark:text-[#9CA5B8]"
          role={loadError ? "alert" : "status"}
          aria-live="polite"
        >
          {loadError ??
            (packSalesEnabled === false
              ? "New token pack orders are paused while we separate Wuuri's free usage from developer API usage. Sign in to review or complete pending orders; previously credited balances are unchanged."
              : "Checking token pack availability...")}
        </div>
      )}

      {/* User Order History */}
      {user && orders.length > 0 && (
        <div className="mt-6 border-t border-[#E3E6EE] dark:border-white/10 pt-5">
          <h4 className="font-display text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
            Recent Guinea Payment Orders ({orders.length})
          </h4>
          <div className="mt-3 divide-y divide-[#E3E6EE] dark:divide-white/10">
            {orders.map((order) => {
              const canSubmitReceipt =
                order.mode === "ussd_manual" &&
                (order.status === "pending" || order.status === "submitted");
              const canCheckGateway =
                (order.mode === "cinetpay" || order.mode === "paycard") &&
                order.status !== "paid" &&
                order.status !== "failed";
              return (
                <div
                  key={order.id}
                  className="flex flex-col justify-between gap-3 py-3 text-xs lg:flex-row lg:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                        {order.orderRef}
                      </span>
                      <span className="text-[#6B7280] dark:text-[#7B8498]">
                        ·
                      </span>
                      <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                        {order.packName}
                      </span>
                      <span className="text-[#6B7280] dark:text-[#7B8498]">
                        ·
                      </span>
                      <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                        {order.mode}
                      </span>
                      <span className="text-[#6B7280] dark:text-[#7B8498]">
                        ·
                      </span>
                      <span
                        className={cn(
                          "font-mono font-semibold",
                          order.status === "paid"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : order.status === "failed"
                            ? "text-rose-600 dark:text-rose-400"
                            : order.status === "submitted"
                            ? "text-[#2836D8] dark:text-[#5B76FF]"
                            : "text-[#6B7280] dark:text-[#7B8498]"
                        )}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                      {order.amountGnf.toLocaleString()} GNF · +
                      {order.tokensCredit.toLocaleString()} tok ·{" "}
                      {order.phoneMasked}
                      {order.ussdReceiptRef
                        ? ` · SMS ID: ${order.ussdReceiptRef}`
                        : ""}
                    </p>
                  </div>

                  {canCheckGateway && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={verifyingOrderId === order.orderRef}
                      onClick={() => void verifyGatewayStatus(order.orderRef)}
                    >
                      {verifyingOrderId === order.orderRef
                        ? "Checking..."
                        : "Verify Gateway Status"}
                    </Button>
                  )}

                  {canSubmitReceipt && (
                    <form
                      onSubmit={(e) => handleConfirmUssd(order.id, e)}
                      className="flex items-center gap-2 shrink-0"
                    >
                      <input
                        type="text"
                        minLength={4}
                        maxLength={48}
                        value={receiptInputs[order.id] ?? ""}
                        onChange={(e) =>
                          setReceiptInputs((prev) => ({
                            ...prev,
                            [order.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          order.ussdReceiptRef
                            ? "Update SMS Transaction ID"
                            : "Enter SMS ID"
                        }
                        className="w-44 rounded-lg border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] px-2.5 py-1.5 font-mono text-[11px] text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        variant="outline"
                        disabled={submittingOrderId === order.id}
                      >
                        {submittingOrderId === order.id ? "Saving..." : "Submit"}
                      </Button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
