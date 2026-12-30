import type { ElementType } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Store,
  Zap,
} from "lucide-react";

// ==========================================
// 1. DATA & CONFIGURATION ARRAYS
// ==========================================
interface FeatureItem {
  icon: ElementType;
  title: string;
  description: string;
}

interface WorkflowStep {
  step: string;
  title: string;
  detail: string;
}

const FEATURES: FeatureItem[] = [
  {
    icon: Sparkles,
    title: "Gemini Multimodal UPI OCR",
    description:
      "Extracts 12-digit UTR numbers, paid amounts, payment apps, and Hinglish size requests directly from GPay, PhonePe, and Paytm screenshots.",
  },
  {
    icon: ShieldAlert,
    title: "Duplicate UTR Fraud Shield",
    description:
      "Checks every extracted UTR against PostgreSQL and flags reused payment screenshots or short payments before stock is deducted.",
  },
  {
    icon: Database,
    title: "Atomic Stock Transactions",
    description:
      "Deducts kurti and apparel inventory inside SQL transactions so flash-sale surges never oversell your last piece.",
  },
  {
    icon: Zap,
    title: "Redis-Cached Mobile Storefront",
    description:
      "Serves live drop catalogs from Upstash Redis in milliseconds and automatically invalidates cache the instant stock changes.",
  },
];

const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: "01",
    title: "List Live Drops",
    detail:
      "Add product codes (like K-104), sizes, prices in ₹, and stock counts from your Seller Dashboard.",
  },
  {
    step: "02",
    title: "Share One Shop Link",
    detail:
      "Pin your mobile storefront URL in YouTube Live chat or WhatsApp broadcast groups during the sale.",
  },
  {
    step: "03",
    title: "Auto-Verify UPI Receipts",
    detail:
      "Buyers pay via UPI and upload their screenshot. Gemini verifies payment, blocks fake UTRs, and updates stock automatically.",
  },
];

// ==========================================
// 2. MAIN PAGE COMPONENT
// ==========================================

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-hidden">
      {/* ---------------- NAVBAR ---------------- */}
      <header className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Store className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-slate-900 block leading-tight whitespace-nowrap">
                LiveCart AI
              </span>
              <span className="hidden sm:block text-[11px] text-slate-500">
                Live-Commerce Order Automation
              </span>
            </div>
          </Link>

          {/* Navigation Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <Link
              href="/auth"
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 whitespace-nowrap transition"
            >
              Sign In
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap transition"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      {/* ---------------- MAIN CONTENT ---------------- */}
      <main>
        {/* HERO SECTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20 text-center">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 mb-6">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Built for Indian WhatsApp &amp; YouTube Live Sellers</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 max-w-3xl mx-auto leading-tight">
            Verify UPI Screenshots &amp; Lock Stock{" "}
            <span className="text-emerald-600">Automatically</span>
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Stop manually matching hundreds of GPay screenshots and Hinglish
            WhatsApp orders after every live stream. LiveCart AI extracts UTR
            numbers, catches reused receipts, and keeps your inventory accurate
            in real time.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-6 py-3 text-sm font-semibold text-white shadow-xs transition"
            >
              Seller Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/shop/priya-kurtis-218"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-6 py-3 text-sm font-semibold text-slate-700 transition"
            >
              <Smartphone className="h-4 w-4 text-emerald-600" />
              Try Demo Buyer Shop
            </Link>
          </div>

          {/* Trust Strip */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Google Pay, PhonePe, Paytm OCR, etc.
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Duplicate UTR Fraud Blocking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Human-in-the-Loop Override
            </span>
          </div>
        </section>

        {/* HOW IT WORKS SECTION */}
        <section className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-xl mx-auto mb-10">
              <h2 className="text-2xl font-bold text-slate-900">
                From Live Drop to Confirmed Order in 3 Steps
              </h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Zero payment gateway commissions—buyers pay directly to your
                existing UPI ID.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <span className="inline-block text-xs font-mono font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg">
                    STEP {item.step}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-4">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURES GRID SECTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl font-bold text-slate-900">
              Built for Flash-Sale Speed &amp; Accuracy
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Powered by Next.js App Router, Neon PostgreSQL, Upstash Redis,
              Cloudinary, and Gemini AI.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs"
                >
                  <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* ---------------- FOOTER ---------------- */}
      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>LiveCart AI — WhatsApp &amp; UPI Order Verification</span>
          <span>Next.js • Drizzle ORM • Neon • Upstash Redis • Gemini AI</span>
        </div>
      </footer>
    </div>
  );
}
