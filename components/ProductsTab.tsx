"use client";

import {
  Eye,
  EyeOff,
  Loader2,
  Minus,
  Package,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";

export type ProductItem = {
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

type ProductsTabProps = {
  products: ProductItem[];
  onProductsChanged: () => Promise<void>;
};

export default function ProductsTab({
  products,
  onProductsChanged,
}: ProductsTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [priceInr, setPriceInr] = useState("");
  const [sizes, setSizes] = useState("S, M, L, XL");
  const [stockQty, setStockQty] = useState("10");
  const [imageUrl, setImageUrl] = useState("");

  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAddProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim(),
          title: title.trim(),
          priceInr: Number(priceInr),
          sizes: sizes.trim(),
          stockQty: Number(stockQty),
          imageUrl: imageUrl.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to add product");
        return;
      }

      setCode("");
      setTitle("");
      setPriceInr("");
      setSizes("S, M, L, XL");
      setStockQty("10");
      setImageUrl("");
      setShowForm(false);
      await onProductsChanged();
    } catch {
      setError("Network error while creating product.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePatch(
    productId: number,
    payload: Partial<Pick<ProductItem, "stockQty" | "isActive">>,
  ) {
    setBusyId(productId);
    setError(null);

    try {
      const res = await fetch(`/api/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update product");
        return;
      }

      await onProductsChanged();
    } catch {
      setError("Network error while updating product.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(product: ProductItem) {
    const confirmed = window.confirm(
      `Delete "${product.code} — ${product.title}"?`,
    );
    if (!confirmed) return;

    setBusyId(product.id);
    setError(null);

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        setError(
          "Could not delete this product. If orders already exist for it, use Hide instead.",
        );
        return;
      }

      await onProductsChanged();
    } catch {
      setError("Network error while deleting product.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Live Catalog Inventory
          </h2>
          <p className="text-xs text-slate-500">
            Changes sync immediately to your buyer shop and clear Redis cache.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setError(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition cursor-pointer"
        >
          {showForm ? (
            <>
              <X className="h-4 w-4" />
              Cancel
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add Product
            </>
          )}
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Collapsible Add Product Form */}
      {showForm && (
        <form
          onSubmit={handleAddProduct}
          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900">
            New Live-Stream Product
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product Code
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="K-105"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Product Title
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Blue Cotton Kurti Set"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Price (₹ INR)
              </label>
              <input
                type="number"
                required
                min={1}
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                placeholder="999"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Stock Qty
              </label>
              <input
                type="number"
                required
                min={0}
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Sizes (comma-separated)
              </label>
              <input
                type="text"
                required
                value={sizes}
                onChange={(e) => setSizes(e.target.value)}
                placeholder="S, M, L, XL"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Product Image URL (optional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-5 py-2 text-sm font-medium text-white transition cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Product"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Product Cards List */}
      {products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-slate-700 font-medium">
            No products in your catalog yet
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Click &ldquo;Add Product&rdquo; above to list your first live-stream
            item.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((product) => {
            const isBusy = busyId === product.id;

            return (
              <div
                key={product.id}
                className={`bg-white border rounded-2xl p-5 shadow-2xs transition ${
                  product.isActive
                    ? "border-slate-200 hover:border-slate-300"
                    : "border-slate-200 opacity-70"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Product Thumbnail or Fallback Icon */}
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      className="h-16 w-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                      <Package className="h-6 w-6" />
                    </div>
                  )}

                  {/* Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded">
                        {product.code}
                      </span>

                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          product.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {product.isActive ? "Live" : "Hidden"}
                      </span>
                    </div>

                    <h3 className="font-semibold text-slate-900 mt-1 truncate">
                      {product.title}
                    </h3>

                    <div className="flex items-center gap-3 mt-1 text-sm">
                      <span className="font-bold text-slate-900">
                        ₹{product.priceInr.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-slate-500">
                        Sizes: {product.sizes}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Controls: Stock Counter + Hide + Delete */}
                <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      Stock:
                    </span>

                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                      <button
                        type="button"
                        disabled={isBusy || product.stockQty <= 0}
                        onClick={() =>
                          handlePatch(product.id, {
                            stockQty: Math.max(0, product.stockQty - 1),
                          })
                        }
                        className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                        title="Decrease stock"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>

                      <span
                        className={`px-2.5 text-xs font-bold min-w-8 text-center ${
                          product.stockQty === 0
                            ? "text-red-600"
                            : "text-slate-900"
                        }`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin inline" />
                        ) : (
                          product.stockQty
                        )}
                      </span>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handlePatch(product.id, {
                            stockQty: product.stockQty + 1,
                          })
                        }
                        className="p-1.5 text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                        title="Increase stock"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handlePatch(product.id, { isActive: !product.isActive })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition cursor-pointer"
                    >
                      {product.isActive ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-emerald-600" />
                          Show
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(product)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 disabled:opacity-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition cursor-pointer"
                      title="Delete product"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
