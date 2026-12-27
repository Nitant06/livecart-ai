"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { useState } from "react";

export type OrderItem = {
  id: number;
  buyerName: string;
  buyerPhone: string;
  rawMessage: string;
  selectedSize: string | null;
  quantity: number;
  expectedAmount: number;
  extractedAmount: number | null;
  utrNumber: string | null;
  screenshotUrl: string;
  status: string;
  createdAt: string;
  productCode: string;
  productTitle: string;
};

type OrdersTabProps = {
  orders: OrderItem[];
  onOrderUpdated: () => Promise<void>;
};

// Helper Component: StatusBadge

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "VERIFIED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          VERIFIED
        </span>
      );
    case "FLAGGED_DUPLICATE":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700">
          <ShieldAlert className="h-3.5 w-3.5" />
          DUPLICATE UTR
        </span>
      );
    case "AMOUNT_MISMATCH":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <AlertTriangle className="h-3.5 w-3.5" />
          AMOUNT MISMATCH
        </span>
      );
    case "REJECTED":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600">
          <XCircle className="h-3.5 w-3.5" />
          REJECTED
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-700">
          <Clock className="h-3.5 w-3.5" />
          PENDING REVIEW
        </span>
      );
  }
}

// 4. Main Component: OrdersTab

export default function OrdersTab({ orders, onOrderUpdated }: OrdersTabProps) {
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleStatusChange(
    orderId: number,
    newStatus: "VERIFIED" | "REJECTED",
  ) {
    setUpdatingId(orderId);
    setActionError(null);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();

      if (!res.ok) {
        setActionError(data.error || "Could not update order status");
        return;
      }

      await onOrderUpdated();
    } catch {
      setActionError("Network error while updating order.");
    } finally {
      setUpdatingId(null);
    }
  }

  if (orders.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
        <p className="text-slate-700 font-medium">No orders received yet</p>
        <p className="text-sm text-slate-500 mt-1">
          Share your live shop link on YouTube or WhatsApp to start receiving
          AI-verified orders.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {actionError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {orders.map((order) => {
        const isBusy = updatingId === order.id;

        return (
          <div
            key={order.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:border-slate-300 transition"
          >
            {/* Top Row: Order ID, Product, and AI Status Badge */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                    #{order.id}
                  </span>
                  <span className="text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                    {order.productCode}
                  </span>
                  <h3 className="font-semibold text-slate-900">
                    {order.productTitle}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Buyer:{" "}
                  <strong className="text-slate-700">{order.buyerName}</strong>{" "}
                  • {order.buyerPhone} • Size:{" "}
                  <strong className="text-slate-700">
                    {order.selectedSize || "N/A"}
                  </strong>{" "}
                  • Qty:{" "}
                  <strong className="text-slate-700">{order.quantity}</strong>
                </p>
              </div>
              <StatusBadge status={order.status} />
            </div>

            {/* Middle Row: WhatsApp Message + AI Extracted Payment Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4 text-sm">
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  WhatsApp Message
                </p>
                <p className="text-slate-800 italic">
                  &ldquo;{order.rawMessage}&rdquo;
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  Amount Check
                </p>
                <p className="text-slate-900 font-semibold">
                  Paid:{" "}
                  <span
                    className={
                      order.extractedAmount === order.expectedAmount
                        ? "text-emerald-700"
                        : "text-amber-700"
                    }
                  >
                    {order.extractedAmount !== null
                      ? `₹${order.extractedAmount.toLocaleString("en-IN")}`
                      : "Unreadable"}
                  </span>
                </p>
                <p className="text-xs text-slate-500">
                  Expected: ₹{order.expectedAmount.toLocaleString("en-IN")}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-xs font-medium text-slate-500 mb-1">
                  Extracted UTR Number
                </p>
                <p className="font-mono font-semibold text-slate-900 break-all">
                  {order.utrNumber || "Not found"}
                </p>
                <a
                  href={order.screenshotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline mt-1"
                >
                  View UPI Screenshot
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* Bottom Row: Timestamp + Human-in-the-Loop Override Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <span className="text-xs text-slate-400">
                {new Date(order.createdAt).toLocaleString("en-IN")}
              </span>

              <div className="flex items-center gap-2">
                {order.status !== "VERIFIED" && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(order.id, "VERIFIED")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white transition cursor-pointer"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    Approve &amp; Deduct Stock
                  </button>
                )}

                {order.status !== "REJECTED" && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(order.id, "REJECTED")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5 text-red-500" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
