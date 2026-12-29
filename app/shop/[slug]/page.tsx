"use client";

import {
  Suspense,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  ImagePlus,
  Loader2,
  MessageCircle,
  Package,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Store,
  X,
  XCircle,
  Zap,
} from "lucide-react";

type PublicSeller = {
  id: number;
  shopName: string;
  slug: string;
  whatsappNumber: string;
  upiId: string;
};

type PublicProduct = {
  id: number;
  code: string;
  title: string;
  priceInr: number;
  sizes: string;
  stockQty: number;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: string;
};

type VerifiedOrder = {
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
};

type OrderVerifyResponse = {
  order: VerifiedOrder;
  aiAnalysis?: {
    isPaymentScreenshot?: boolean;
    utrNumber?: string | null;
    amountPaidInr?: number | null;
    paymentApp?: string | null;
    selectedSize?: string | null;
    quantity?: number | null;
    confidenceNote?: string;
  };
};

// Standalone fetch helper (keeps React 19 set-state-in-effect happy)
async function fetchShopCatalog(slug: string) {
  const res = await fetch(`/api/shop/${encodeURIComponent(slug)}`);

  if (res.status === 404) {
    return { status: "not_found" as const };
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    return {
      status: "error" as const,
      error: (data.error as string) || "Failed to load shop",
    };
  }

  return {
    status: "ok" as const,
    seller: data.seller as PublicSeller,
    products: (data.products || []) as PublicProduct[],
    cacheStatus: (data.cacheStatus || res.headers.get("X-Cache") || "MISS") as
      | "HIT"
      | "MISS",
  };
}

function parseSizes(sizes: string) {
  return sizes
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildWhatsappUrl(phone: string, text?: string) {
  const digits = phone.replace(/\D/g, "");
  const fullPhone = digits.length === 10 ? `91${digits}` : digits;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${fullPhone}${query}`;
}

function ReceiptStatusHeader({ status }: { status: string }) {
  switch (status) {
    case "VERIFIED":
      return (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-emerald-900">
            Payment Verified &amp; Order Confirmed!
          </h2>
          <p className="text-xs text-emerald-700 mt-1">
            Stock has been reserved for your order.
          </p>
        </div>
      );
    case "FLAGGED_DUPLICATE":
      return (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-center">
          <ShieldAlert className="h-10 w-10 text-red-600 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-red-900">
            Duplicate Payment Screenshot Flagged
          </h2>
          <p className="text-xs text-red-700 mt-1">
            This UTR number was already used in a previous order. The seller
            will review it manually.
          </p>
        </div>
      );
    case "AMOUNT_MISMATCH":
      return (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-center">
          <AlertTriangle className="h-10 w-10 text-amber-600 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-amber-900">
            Amount Mismatch — Held for Review
          </h2>
          <p className="text-xs text-amber-800 mt-1">
            The paid amount did not match the product price. The seller has been
            alerted to check and confirm.
          </p>
        </div>
      );
    case "REJECTED":
      return (
        <div className="bg-slate-100 border border-slate-200 rounded-2xl p-5 text-center">
          <XCircle className="h-10 w-10 text-slate-500 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-slate-900">Order Rejected</h2>
          <p className="text-xs text-slate-600 mt-1">
            Please contact the seller on WhatsApp for help.
          </p>
        </div>
      );
    default:
      return (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 text-center">
          <Clock className="h-10 w-10 text-blue-600 mx-auto mb-2" />
          <h2 className="text-lg font-bold text-blue-900">
            Submitted for Manual Review
          </h2>
          <p className="text-xs text-blue-700 mt-1">
            We saved your receipt safely. The seller will confirm shortly.
          </p>
        </div>
      );
  }
}

function PublicShopContent() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "";

  // Catalog state
  const [seller, setSeller] = useState<PublicSeller | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [cacheStatus, setCacheStatus] = useState<"HIT" | "MISS" | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Selected product & order form state
  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(
    null,
  );
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [rawMessage, setRawMessage] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Submission & result state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<OrderVerifyResponse | null>(
    null,
  );

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    async function init() {
      try {
        const result = await fetchShopCatalog(slug);
        if (cancelled) return;

        if (result.status === "not_found") {
          setNotFound(true);
          return;
        }
        if (result.status === "error") {
          setLoadError(result.error);
          return;
        }

        setSeller(result.seller);
        setProducts(result.products);
        setCacheStatus(result.cacheStatus);
      } catch {
        if (!cancelled) setLoadError("Network error while loading shop.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function refreshCatalog() {
    if (!slug) return;
    try {
      const result = await fetchShopCatalog(slug);
      if (result.status === "ok") {
        setSeller(result.seller);
        setProducts(result.products);
        setCacheStatus(result.cacheStatus);
      }
    } catch {
      // Keep current catalog if silent refresh fails
    }
  }

  function clearScreenshot() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setScreenshotFile(null);
    setPreviewUrl(null);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setSubmitError("Please upload an image file (.jpg, .png, or .webp).");
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSubmitError(null);
    setScreenshotFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleCopyUpi() {
    if (!seller) return;
    await navigator.clipboard.writeText(seller.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  }

  function handleSelectProduct(product: PublicProduct) {
    setSelectedProduct(product);
    setOrderResult(null);
    setSubmitError(null);

    const firstSize = parseSizes(product.sizes)[0];
    setRawMessage(
      firstSize
        ? `${product.title} ${firstSize} size 1 piece bhej do`
        : `${product.title} 1 piece bhej do`,
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleBackToCatalog() {
    clearScreenshot();
    setSelectedProduct(null);
    setOrderResult(null);
    setSubmitError(null);
    void refreshCatalog();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmitOrder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!seller || !selectedProduct) return;

    if (!screenshotFile) {
      setSubmitError("Please upload your UPI payment screenshot first.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      // Field names match POST /api/orders/verify exactly
      const formData = new FormData();
      formData.append("sellerSlug", seller.slug);
      formData.append("productId", String(selectedProduct.id));
      formData.append("buyerName", buyerName.trim());
      formData.append("buyerPhone", buyerPhone.trim());
      formData.append("rawMessage", rawMessage.trim());
      formData.append("screenshot", screenshotFile);

      // Do NOT set Content-Type header manually—browser sets multipart boundary
      const res = await fetch("/api/orders/verify", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 429) {
        setSubmitError(
          "Too many verification attempts. Please wait a minute and try again.",
        );
        return;
      }

      if (!res.ok) {
        setSubmitError(
          (data.error as string) ||
            "Could not verify your order. Please try again.",
        );
        return;
      }

      setOrderResult(data as OrderVerifyResponse);
      clearScreenshot();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError("Network error while uploading screenshot.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          Loading live catalog...
        </div>
      </main>
    );
  }

  if (notFound || !seller) {
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-xs">
          <Store className="h-10 w-10 text-slate-400 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-slate-900">Shop not found</h1>
          <p className="text-sm text-slate-500 mt-1">
            {loadError ||
              "Double-check the live link shared by the seller on WhatsApp or YouTube."}
          </p>
        </div>
      </main>
    );
  }

  const upiDeepLink = selectedProduct
    ? `upi://pay?pa=${encodeURIComponent(seller.upiId)}&pn=${encodeURIComponent(
        seller.shopName,
      )}&am=${selectedProduct.priceInr}&cu=INR&tn=${encodeURIComponent(
        `Order ${selectedProduct.code}`,
      )}`
    : "";

  return (
    <div className="min-h-screen bg-slate-50 pb-12 overflow-x-hidden">
      {/* Sticky Mobile-First Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-slate-900 leading-tight truncate">
                {seller.shopName}
              </h1>
              <p className="text-xs text-slate-500 truncate">
                UPI: {seller.upiId}
              </p>
            </div>
          </div>

          <a
            href={buildWhatsappUrl(seller.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-700 shrink-0 transition"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            WhatsApp
          </a>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {/* VIEW 3: AI Verification Receipt */}
        {orderResult && selectedProduct ? (
          <div className="space-y-4">
            <ReceiptStatusHeader status={orderResult.order.status} />

            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-sm">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-mono font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                  Order #{orderResult.order.id}
                </span>
                <span className="text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                  {selectedProduct.code}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Product</span>
                <span className="font-semibold text-slate-900 text-right">
                  {selectedProduct.title}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Detected Size / Qty</span>
                <span className="font-semibold text-slate-900">
                  {orderResult.order.selectedSize || "N/A"} • Qty{" "}
                  {orderResult.order.quantity}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Amount Paid</span>
                <span
                  className={`font-bold ${
                    orderResult.order.extractedAmount ===
                    orderResult.order.expectedAmount
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  {orderResult.order.extractedAmount !== null
                    ? `₹${orderResult.order.extractedAmount.toLocaleString("en-IN")}`
                    : "Unreadable"}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    / ₹
                    {orderResult.order.expectedAmount.toLocaleString("en-IN")}
                  </span>
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Extracted UTR</span>
                <span className="font-mono font-semibold text-slate-900 break-all text-right">
                  {orderResult.order.utrNumber || "Not found"}
                </span>
              </div>

              {orderResult.aiAnalysis?.confidenceNote && (
                <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 flex items-start gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{orderResult.aiAnalysis.confidenceNote}</span>
                </div>
              )}

              <div className="pt-2 flex flex-wrap gap-2">
                <a
                  href={orderResult.order.screenshotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                >
                  View uploaded screenshot
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <a
                href={buildWhatsappUrl(
                  seller.whatsappNumber,
                  `Hi ${seller.shopName}! I placed Order #${orderResult.order.id} (${selectedProduct.code} - ${selectedProduct.title}). UTR: ${orderResult.order.utrNumber || "attached"}. Status: ${orderResult.order.status}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition"
              >
                <MessageCircle className="h-4 w-4" />
                Send Confirmation on WhatsApp
              </a>

              <button
                type="button"
                onClick={handleBackToCatalog}
                className="w-full rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition cursor-pointer"
              >
                Back to Catalog
              </button>
            </div>
          </div>
        ) : selectedProduct ? (
          /* VIEW 2: Checkout & UPI Screenshot Upload */
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleBackToCatalog}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to products
            </button>

            {/* Selected Product Summary */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3.5">
              {selectedProduct.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selectedProduct.imageUrl}
                  alt={selectedProduct.title}
                  className="h-16 w-16 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="h-16 w-16 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                  <Package className="h-6 w-6" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                  {selectedProduct.code}
                </span>
                <h2 className="font-semibold text-slate-900 mt-1 truncate">
                  {selectedProduct.title}
                </h2>
                <p className="text-sm font-bold text-emerald-700">
                  ₹{selectedProduct.priceInr.toLocaleString("en-IN")}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    • {selectedProduct.stockQty} left
                  </span>
                </p>
              </div>
            </div>

            {/* Step 1: Pay via UPI */}
            <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h3 className="text-sm font-semibold text-slate-900">
                  Pay ₹{selectedProduct.priceInr.toLocaleString("en-IN")} via
                  UPI
                </h3>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900 break-all">
                  {seller.upiId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 shrink-0 cursor-pointer"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <a
                href={upiDeepLink}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 py-2.5 text-xs font-semibold text-emerald-800 transition"
              >
                <Smartphone className="h-4 w-4" />
                Open UPI App (Mobile)
              </a>
            </section>

            {/* Step 2 & 3: Form + Screenshot Upload */}
            <form
              onSubmit={handleSubmitOrder}
              className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4"
            >
              <div className="flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h3 className="text-sm font-semibold text-slate-900">
                  Order Details &amp; Payment Proof
                </h3>
              </div>

              {submitError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
                  {submitError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Meera Sharma"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="9876543211"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Size &amp; Order Message (Hinglish works!)
                </label>

                <div className="flex flex-wrap gap-1.5 mb-2">
                  {parseSizes(selectedProduct.sizes).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() =>
                        setRawMessage(
                          `${selectedProduct.title} ${size} size 1 piece bhej do`,
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 px-2.5 py-1 text-xs font-medium text-slate-700 cursor-pointer transition"
                    >
                      Size {size}
                    </button>
                  ))}
                </div>

                <textarea
                  required
                  rows={2}
                  value={rawMessage}
                  onChange={(e) => setRawMessage(e.target.value)}
                  placeholder="Red anarkali M size 1 piece bhej do"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Screenshot Upload Box */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Upload UPI Payment Screenshot
                </label>

                {previewUrl ? (
                  <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="UPI payment screenshot preview"
                      className="max-h-56 w-full object-contain bg-slate-900/5"
                    />
                    <button
                      type="button"
                      onClick={clearScreenshot}
                      className="absolute top-2 right-2 h-8 w-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900 cursor-pointer"
                      aria-label="Remove screenshot"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <p className="text-xs text-slate-600 px-3 py-2 truncate border-t border-slate-200 bg-white">
                      {screenshotFile?.name}
                    </p>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-7 text-center cursor-pointer transition">
                    <ImagePlus className="h-7 w-7 text-emerald-600 mb-2" />
                    <span className="text-sm font-medium text-slate-800">
                      Tap to upload GPay / PhonePe / Paytm receipt
                    </span>
                    <span className="text-xs text-slate-500 mt-0.5">
                      JPG, PNG, or WebP screenshot
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-3 px-4 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    AI is verifying your UPI receipt...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Verify Payment &amp; Place Order
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-slate-400">
                Verification usually takes a few seconds using Gemini AI OCR +
                duplicate UTR detection.
              </p>
            </form>
          </div>
        ) : (
          /* VIEW 1: Public Live Catalog */
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Live Drops ({products.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Select an item, pay via UPI, and upload your receipt for
                  instant verification.
                </p>
              </div>

              {cacheStatus && (
                <span
                  title={`Redis X-Cache: ${cacheStatus}`}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shrink-0 border ${
                    cacheStatus === "HIT"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : "bg-slate-100 border-slate-200 text-slate-600"
                  }`}
                >
                  <Zap className="h-3 w-3" />
                  {cacheStatus === "HIT" ? "Cached" : "Live DB"}
                </span>
              )}
            </div>

            {products.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <Package className="h-9 w-9 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">
                  No live items right now
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Check back during the seller&apos;s next live session!
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {products.map((product) => {
                  const outOfStock = product.stockQty <= 0;
                  const sizeList = parseSizes(product.sizes);

                  return (
                    <div
                      key={product.id}
                      className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs"
                    >
                      <div className="flex items-start gap-3.5">
                        {product.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.imageUrl}
                            alt={product.title}
                            className="h-20 w-20 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="h-20 w-20 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                            <Package className="h-7 w-7" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                              {product.code}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                outOfStock
                                  ? "bg-red-50 text-red-600"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {outOfStock
                                ? "Out of stock"
                                : `${product.stockQty} left`}
                            </span>
                          </div>

                          <h3 className="font-semibold text-slate-900 mt-1.5 leading-snug">
                            {product.title}
                          </h3>

                          <p className="text-lg font-bold text-slate-900 mt-1">
                            ₹{product.priceInr.toLocaleString("en-IN")}
                          </p>

                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {sizeList.map((size) => (
                              <span
                                key={size}
                                className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded"
                              >
                                {size}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => handleSelectProduct(product)}
                        className="w-full mt-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm font-semibold py-2.5 transition cursor-pointer disabled:cursor-not-allowed"
                      >
                        {outOfStock ? "Sold Out" : "Order & Verify Payment"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        <footer className="pt-4 text-center text-[11px] text-slate-400">
          Powered by LiveCart AI • Instant UPI Receipt Verification
        </footer>
      </main>
    </div>
  );
}

export default function PublicShopPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
            Loading live catalog...
          </div>
        </main>
      }
    >
      <PublicShopContent />
    </Suspense>
  );
}
