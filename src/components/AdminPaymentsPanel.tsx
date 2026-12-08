import * as React from "react";
import {
  CheckCircle2,
  RefreshCw,
  Smartphone,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface AdminPaymentOrderDTO {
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
  userEmail?: string;
}

interface ProvidersStatus {
  ussdDirect: boolean;
  cinetpay: boolean;
  paycard: boolean;
  orangeWebpay: boolean;
}

const ORDER_FILTERS = ["all", "submitted", "pending", "paid", "failed"] as const;

export function AdminPaymentsPanel() {
  const { getFreshToken } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [orders, setOrders] = React.useState<AdminPaymentOrderDTO[]>([]);
  const [merchantCode, setMerchantCode] = React.useState("");
  const [merchantName, setMerchantName] = React.useState("WurieGroup SAS");
  const [providers, setProviders] = React.useState<ProvidersStatus>({
    ussdDirect: true,
    cinetpay: false,
    paycard: false,
    orangeWebpay: false,
  });
  const [savingMerchant, setSavingMerchant] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] =
    React.useState<(typeof ORDER_FILTERS)[number]>("all");

  const loadPayments = React.useCallback(async () => {
    setLoading(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/admin/payments", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.orders)) setOrders(data.orders);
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
    } catch {
      // fail quietly on transient fetch errors
    } finally {
      setLoading(false);
    }
  }, [getFreshToken]);

  React.useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const handleSaveMerchant = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMerchant(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/admin/payments/merchant", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ merchantCode, merchantName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to save merchant settings.");
      }
      setMerchantCode(data.merchantCode || "");
      setMerchantName(data.merchantName || "WurieGroup SAS");
      toast.success("Guinea payment merchant details updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save merchant details."
      );
    } finally {
      setSavingMerchant(false);
    }
  };

  const handleApproveOrder = async (orderId: string) => {
    setBusyId(orderId);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/admin/payments/${orderId}/approve`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to approve order.");
      }
      const settled = data.order as AdminPaymentOrderDTO;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === settled.id ? { ...settled, userEmail: o.userEmail } : o
        )
      );
      toast.success(
        data.alreadyPaid
          ? "Order already settled."
          : `Order ${settled.orderRef} verified & tokens credited atomically`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to verify payment order."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    setBusyId(orderId);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/admin/payments/${orderId}/reject`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reject order.");
      }
      const rejected = data.order as AdminPaymentOrderDTO;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === rejected.id ? { ...rejected, userEmail: o.userEmail } : o
        )
      );
      toast.success(`Order ${rejected.orderRef} marked failed`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to reject order."
      );
    } finally {
      setBusyId(null);
    }
  };

  const filteredOrders =
    statusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const totalSettledGnf = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.amountGnf, 0);

  return (
    <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8 space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FF6600] dark:text-[#FF8533]">
            <Smartphone className="h-3.5 w-3.5" />
            <span>Guinea Mobile Money · Reconciliation Desk</span>
          </div>
          <h2 className="mt-1.5 font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
            Merchant Configuration &amp; Atomic Token Settlement
          </h2>
          <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            Manage *144#/*146# merchant numbers and automated gateway webhooks
            (CinetPay, PayCard, Orange WebPay). Settling an order atomically
            credits paid tokens and removes ads once.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] px-3 py-1.5 font-mono text-xs tabular-nums">
            <span className="text-[#6B7280] dark:text-[#7B8498]">Settled: </span>
            <strong className="text-[#0F1420] dark:text-[#F4F6FA]">
              {totalSettledGnf.toLocaleString()} GNF
            </strong>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadPayments()}
            disabled={loading}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Gateway Readiness & Merchant Settings Form */}
      <form
        onSubmit={handleSaveMerchant}
        className="rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
            *144# / *146# Merchant Receiver &amp; Automated Gateways
          </h3>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <span className="text-emerald-700 dark:text-emerald-400">
              *144#/*146# Direct: Active
            </span>
            <span
              className={
                providers.cinetpay
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-[#6B7280] dark:text-[#7B8498]"
              }
            >
              CinetPay: {providers.cinetpay ? "Ready" : "Keys needed"}
            </span>
            <span
              className={
                providers.paycard
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-[#6B7280] dark:text-[#7B8498]"
              }
            >
              PayCard: {providers.paycard ? "Ready" : "Keys needed"}
            </span>
            <span
              className={
                providers.orangeWebpay
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-[#6B7280] dark:text-[#7B8498]"
              }
            >
              Orange WebPay: {providers.orangeWebpay ? "Ready" : "Keys needed"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-om-code"
              className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
            >
              Orange Money Merchant Code or Receiver Number
            </label>
            <input
              id="admin-om-code"
              type="text"
              maxLength={32}
              value={merchantCode}
              onChange={(e) => setMerchantCode(e.target.value)}
              placeholder="e.g. 620000000 or 123456"
              className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="admin-om-name"
              className="block text-[11px] font-medium text-[#4E5668] dark:text-[#9CA5B8]"
            >
              Merchant Display Name (shown at *146# checkout)
            </label>
            <input
              id="admin-om-name"
              type="text"
              maxLength={60}
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="WurieGroup SAS"
              className="mt-1 w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
            />
          </div>
        </div>

        <Button type="submit" size="sm" disabled={savingMerchant}>
          {savingMerchant ? "Saving..." : "Save Merchant Settings"}
        </Button>
      </form>

      {/* Incoming Orders Queue */}
      <div>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="font-display text-base font-medium text-[#0F1420] dark:text-[#F4F6FA]">
            Incoming Orange Money Orders ({filteredOrders.length})
          </h3>
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#090A0E] p-1">
            {ORDER_FILTERS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer",
                  statusFilter === tab
                    ? "bg-[#0F1420] text-white dark:bg-[#F4F6FA] dark:text-[#0F1420]"
                    : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-white"
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#6B7280] dark:text-[#7B8498]">
            No Orange Money orders match the selected filter.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#E3E6EE] dark:divide-white/10">
            {filteredOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 py-4 lg:flex-row lg:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                      {order.orderRef}
                    </span>
                    <span className="text-[#7B8498]">·</span>
                    <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                      {order.packName}
                    </span>
                    <span className="text-[#7B8498]">·</span>
                    <span className="font-mono font-semibold text-[#0F1420] dark:text-[#F4F6FA] tabular-nums">
                      {order.amountGnf.toLocaleString()} GNF
                    </span>
                    <span className="text-[#7B8498]">·</span>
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

                  <p className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498] tabular-nums">
                    {order.userEmail || "Account"} · {order.phoneMasked} · +
                    {order.tokensCredit.toLocaleString()} tok
                    {order.grantsGrowthPlan ? " + Growth Tier" : ""} ·{" "}
                    {new Date(order.createdAt).toLocaleString()}
                  </p>

                  {order.ussdReceiptRef && (
                    <p className="text-xs text-[#0F1420] dark:text-[#F4F6FA]">
                      *146# SMS Receipt:{" "}
                      <span className="rounded bg-[#FAFAFB] dark:bg-[#090A0E] border border-[#E3E6EE] dark:border-white/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold">
                        {order.ussdReceiptRef}
                      </span>
                    </p>
                  )}
                </div>

                {order.status !== "paid" && (
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="accent"
                      disabled={busyId === order.id}
                      onClick={() => void handleApproveOrder(order.id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Verify &amp; Credit Tokens</span>
                    </Button>
                    {order.status !== "failed" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === order.id}
                        onClick={() => void handleRejectOrder(order.id)}
                        className="text-rose-600 dark:text-rose-400 hover:border-rose-500/40"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
