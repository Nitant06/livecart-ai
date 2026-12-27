"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  IndianRupee,
  Loader2,
  LogOut,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
} from "lucide-react";
import OrdersTab, { type OrderItem } from "@/components/OrdersTab";

type SellerProfile = {
  id: number;
  shopName: string;
  slug: string;
  email: string;
  whatsappNumber: string;
  upiId: string;
};

type OrderStats = {
  totalOrders: number;
  verifiedRevenue: number;
  flaggedCount: number;
};

type DashboardTab = "orders" | "products";

// Standalone function outside the component that fetches /api/auth/me and /api/orders at the same time and checks for 401
async function fetchDashboardData() {
  const [meRes, ordersRes] = await Promise.all([
    fetch("/api/auth/me"),
    fetch("/api/orders"),
  ]);

  if (meRes.status === 401 || ordersRes.status === 401) {
    return { unauthorized: true as const };
  }

  const [meData, ordersData] = await Promise.all([
    meRes.json(),
    ordersRes.json(),
  ]);

  return {
    unauthorized: false as const,
    seller: meData.seller as SellerProfile,
    orders: (ordersData.orders || []) as OrderItem[],
    stats: (ordersData.stats || {
      totalOrders: 0,
      verifiedRevenue: 0,
      flaggedCount: 0,
    }) as OrderStats,
  };
}

// Component State & Data Synchronization
export default function DashboardPage() {
  const router = useRouter();

  const [seller, setSeller] = useState<SellerProfile | null>(null);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [stats, setStats] = useState<OrderStats>({
    totalOrders: 0,
    verifiedRevenue: 0,
    flaggedCount: 0,
  });

  const [activeTab, setActiveTab] = useState<DashboardTab>("orders");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      // Fetch seller profile and orders simultaneously
      const [meRes, ordersRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/orders"),
      ]);

      if (meRes.status === 401 || ordersRes.status === 401) {
        router.push("/auth");
        return;
      }

      const [meData, ordersData] = await Promise.all([
        meRes.json(),
        ordersRes.json(),
      ]);

      setSeller(meData.seller);
      setOrders(ordersData.orders || []);
      setStats(
        ordersData.stats || {
          totalOrders: 0,
          verifiedRevenue: 0,
          flaggedCount: 0,
        },
      );
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const data = await fetchDashboardData();
        if (cancelled) return;

        if (data.unauthorized) {
          router.push("/auth");
          return;
        }

        setSeller(data.seller);
        setOrders(data.orders);
        setStats(data.stats);
      } catch (err) {
        console.error("Failed to load dashboard:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth");
    router.refresh();
  }

  async function handleCopyShopLink() {
    if (!seller) return;
    const url = `${window.location.origin}/shop/${seller.slug}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-slate-600 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          Loading your seller dashboard...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 leading-tight">
                {seller?.shopName || "LiveCart AI"}
              </h1>
              <p className="text-xs text-slate-500">UPI: {seller?.upiId}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {seller && (
              <>
                <button
                  type="button"
                  onClick={handleCopyShopLink}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Shop Link
                    </>
                  )}
                </button>

                <a
                  href={`/shop/${seller.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 px-3 py-2 text-xs font-medium text-emerald-700 transition"
                >
                  Open Shop
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 px-3 py-2 text-xs font-medium text-slate-600 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* 3 KPI Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-500 text-sm">
              <span>Total Orders</span>
              <ShoppingBag className="h-4 w-4 text-slate-400" />
            </div>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {stats.totalOrders}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-500 text-sm">
              <span>Verified Revenue</span>
              <IndianRupee className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-3xl font-bold text-emerald-700 mt-2">
              ₹{stats.verifiedRevenue.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-500 text-sm">
              <span>Flagged Alerts</span>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </div>
            <p className="text-3xl font-bold text-red-600 mt-2">
              {stats.flaggedCount}
            </p>
          </div>
        </section>

        {/* Tab Bar + Refresh Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-slate-200/70 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === "orders"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              AI Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("products")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                activeTab === "products"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Package className="h-4 w-4" />
              Products Inventory
            </button>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => {
              setRefreshing(true);
              loadDashboardData();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {/* Active Tab Content */}
        {activeTab === "orders" ? (
          <OrdersTab orders={orders} onOrderUpdated={loadDashboardData} />
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">
            Products inventory panel coming right up in Part 2!
          </div>
        )}
      </main>
    </div>
  );
}
