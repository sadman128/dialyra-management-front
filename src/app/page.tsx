"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/services/api";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroFlowSandbox } from "@/components/landing/HeroFlowSandbox";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { RoiCalculator } from "@/components/landing/RoiCalculator";
import { FaqSection } from "@/components/landing/FaqSection";
import { LandingFooter } from "@/components/landing/LandingFooter";
import {
  ArrowRight,
  PhoneCall,
  ShoppingBag,
  CheckCircle2,
  XCircle,
  Clock,
  Headphones,
  Webhook,
  Sliders,
  ShieldCheck,
  Search,
  GitBranch,
  Rocket,
  TrendingUp,
} from "lucide-react";

const HERO_ECOSYSTEM_TILES = [
  { label: "WooCommerce", dot: "bg-[#f0a60a]", icon: ShoppingBag },
  { label: "Shopify", dot: "bg-emerald-500", icon: ShoppingBag },
  { label: "Auto Voice Call", dot: "bg-[#9a55ff]", icon: PhoneCall },
  { label: "Key 1 · Confirm", dot: "bg-emerald-500", icon: CheckCircle2 },
  { label: "Key 2 · Cancel", dot: "bg-rose-500", icon: XCircle },
  { label: "Smart Retries", dot: "bg-[#f0a60a]", icon: Clock },
  { label: "Live Agents", dot: "bg-[#9a55ff]", icon: Headphones },
  { label: "Webhook Sync", dot: "bg-emerald-500", icon: Webhook },
  { label: "Quiet Hours", dot: "bg-[#f0a60a]", icon: ShieldCheck },
  { label: "Product Flows", dot: "bg-[#9a55ff]", icon: Sliders },
];

const PROCESS_STEPS = [
  {
    num: "01",
    title: "Order Placed",
    desc: "Customer picks Cash on Delivery at checkout.",
    icon: ShoppingBag,
  },
  {
    num: "02",
    title: "Instant Call",
    desc: "Dialyra dials the buyer within seconds.",
    icon: PhoneCall,
  },
  {
    num: "03",
    title: "Keypad Reply",
    desc: "Buyer presses 1 to confirm or 2 to cancel.",
    icon: CheckCircle2,
  },
  {
    num: "04",
    title: "Retry Queue",
    desc: "Missed calls retry inside calling hours.",
    icon: Clock,
  },
  {
    num: "05",
    title: "Store Updated",
    desc: "Result posts back to your Callback URL.",
    icon: Webhook,
  },
  {
    num: "06",
    title: "Ship Real Orders",
    desc: "Dispatch verified parcels with confidence.",
    icon: Rocket,
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    api.auth
      .me()
      .then(() => {
        if (active) router.replace("/dashboard");
      })
      .catch(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#fdfcfe] dark:bg-[#09090b] flex items-center justify-center">
        <div
          className="w-10 h-10 rounded-full border-2 border-[#9a55ff] border-t-transparent animate-spin"
          role="status"
          aria-label="Checking session"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fdfcfe] text-slate-900 selection:bg-[#9a55ff] selection:text-white relative overflow-x-clip">
      {/* Ambient TriZync-inspired soft warm gold + lavender washes */}
      <div
        className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-45"
        style={{
          backgroundImage: `url('/images/trizync-bg.png')`,
          backgroundAttachment: "fixed",
        }}
      />
      <div className="fixed -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-[#f0a60a]/10 blur-3xl pointer-events-none z-0" />
      <div className="fixed top-20 -right-24 w-[460px] h-[460px] rounded-full bg-[#9a55ff]/12 blur-3xl pointer-events-none z-0" />

      <div className="relative z-10">
        <LandingNavbar />

        {/* 1. HERO: Sales & Marketing First */}
        <section className="pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {/* Compact Pill Strip */}
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/95 border border-slate-200/80 shadow-xs text-xs font-medium text-slate-600 mb-7">
              <span className="inline-flex -space-x-1.5">
                <span className="w-5 h-5 rounded-full bg-gradient-primary text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  W
                </span>
                <span className="w-5 h-5 rounded-full bg-gradient-warning text-slate-950 text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  S
                </span>
                <span className="w-5 h-5 rounded-full bg-gradient-primary text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                  C
                </span>
              </span>
              <span>Automated COD Order Verification · Built by TriZync</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#2d0b4e] leading-[1.08] max-w-4xl mx-auto">
              Stop Fake COD Orders{" "}
              <span className="block sm:inline bg-gradient-to-r from-[#eab308] via-[#f0a60a] to-[#d97706] bg-clip-text text-transparent">
                Before They Ship
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Dialyra Management calls your customer seconds after checkout to confirm their order by phone — cutting courier return losses without manual calling.
            </p>

            {/* Primary CTAs: Savings & Live Demo (No Registration) */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <a
                href="#roi-calculator"
                className="w-full sm:w-auto px-7 py-3.5 rounded-full btn-gradient-warning text-slate-950 text-sm font-bold shadow-md shadow-amber-500/20 inline-flex items-center justify-center gap-2"
              >
                <span>Calculate Your Savings</span>
                <ArrowRight size={16} />
              </a>
              <a
                href="#sandbox"
                className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white hover:bg-slate-50 text-[#2d0b4e] text-sm font-semibold border border-slate-300/80 shadow-2xs transition-colors inline-flex items-center justify-center"
              >
                Try Live Call Demo
              </a>
            </div>

            {/* Dynamic Floating Ecosystem Grid (Screenshot 1 inspired) */}
            <div className="mt-12 max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {HERO_ECOSYSTEM_TILES.map((tile) => {
                const IconComp = tile.icon;
                return (
                  <div
                    key={tile.label}
                    className="relative bg-white/95 border border-slate-200/80 rounded-2xl px-3.5 py-3 shadow-sm hover:shadow-md transition-shadow flex items-center gap-2.5 text-left"
                  >
                    <span
                      className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${tile.dot}`}
                      aria-hidden="true"
                    />
                    <span className="w-7 h-7 rounded-lg bg-purple-500/10 text-[#411264] flex items-center justify-center shrink-0">
                      <IconComp size={14} />
                    </span>
                    <span className="text-xs font-semibold text-slate-800 truncate">
                      {tile.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. WHY DIALYRA: Business Outcomes + Connected Hub (Screenshot 2 inspired) */}
        <section id="why-dialyra" className="py-16 sm:py-24 scroll-mt-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy & Cards */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#c88a08]">
                  — Why Dialyra Management
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#2d0b4e] tracking-tight leading-tight">
                  One Verification System Built Around{" "}
                  <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent">
                    Real Deliveries
                  </span>
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Instead of hiring teams to manually dial every Cash on Delivery order, Dialyra automates confirmation, retries, and store updates in one connected loop.
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#411264] flex items-center justify-center shrink-0">
                    <PhoneCall size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Instant Checkout Confirmation
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Customers get a real phone call seconds after ordering while purchase intent is highest.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#b45309] flex items-center justify-center shrink-0">
                    <TrendingUp size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Lower Courier Return Losses
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Filter out fake numbers and accidental orders before paying forward and return delivery fees.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#411264] flex items-center justify-center shrink-0">
                    <Headphones size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Human Handoff When Needed
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Buyers with questions can press a key to reach your support team directly.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-gradient-primary text-white text-sm font-semibold shadow-sm"
                >
                  <span>Open Console</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            {/* Right Connected Hub Diagram (Screenshot 2 & 3 inspired) */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-6 sm:p-8 shadow-xl shadow-purple-500/5">
                <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-100 text-xs text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f0a60a]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>
                  <span className="font-semibold tracking-wider text-slate-400">
                    DIALYRA.ORDER.FLOW
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 relative">
                  <div className="p-4 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 shadow-2xs">
                    <span className="text-xs font-bold text-[#2d0b4e] block">
                      Store Checkout
                    </span>
                    <span className="text-xs text-slate-500 mt-1 block">
                      WooCommerce, Shopify &amp; Custom stores
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 shadow-2xs">
                    <span className="text-xs font-bold text-[#2d0b4e] block">
                      Auto Voice Call
                    </span>
                    <span className="text-xs text-slate-500 mt-1 block">
                      Custom Bengali or English greeting
                    </span>
                  </div>

                  {/* Central Deep Purple Hub */}
                  <div className="col-span-2 flex justify-center my-1">
                    <div className="w-full sm:w-72 rounded-2xl bg-gradient-primary text-white p-5 text-center shadow-lg">
                      <div className="w-9 h-9 rounded-xl bg-white/20 text-[#ffd500] flex items-center justify-center mx-auto mb-2">
                        <GitBranch size={18} />
                      </div>
                      <div className="text-sm font-bold">Dialyra Management</div>
                      <div className="text-xs text-purple-100 mt-1">
                        Order → Call → Keypress → Sync
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 shadow-2xs">
                    <span className="text-xs font-bold text-[#2d0b4e] block">
                      Smart Retries
                    </span>
                    <span className="text-xs text-slate-500 mt-1 block">
                      Auto-queue inside active hours
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 shadow-2xs">
                    <span className="text-xs font-bold text-[#2d0b4e] block">
                      Callback Sync
                    </span>
                    <span className="text-xs text-slate-500 mt-1 block">
                      Confirmed or Cancelled sent back
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE SANDBOX DEMO */}
        <section id="sandbox" className="py-16 sm:py-20 scroll-mt-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#c88a08]">
                — Interactive Call Demo
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#2d0b4e] tracking-tight">
                Hear How a Verification Call{" "}
                <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent">
                  Feels for Buyers
                </span>
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Click below to simulate an automated call and press Key 1 or Key 2 to see the instant result.
              </p>
            </div>
            <HeroFlowSandbox />
          </div>
        </section>

        {/* 4. PROCESS LOOP (Screenshot 5 inspired) */}
        <section id="process" className="py-16 sm:py-24 scroll-mt-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="space-y-2 max-w-xl">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#c88a08]">
                  — How It Works
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#2d0b4e] tracking-tight leading-tight">
                  From Checkout to Dispatch,{" "}
                  <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent block sm:inline">
                    Everything Stays Connected
                  </span>
                </h2>
              </div>
              <p className="text-sm text-slate-600 max-w-md">
                Every order moves automatically from storefront placement to verified dispatch with zero manual spreadsheets.
              </p>
            </div>

            <div className="rounded-3xl bg-white/95 border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {PROCESS_STEPS.map((st) => {
                  const IconComp = st.icon;
                  return (
                    <div
                      key={st.num}
                      className="p-4 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 flex flex-col justify-between space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-[#b45309] text-[11px] font-bold">
                          {st.num}
                        </span>
                        <IconComp size={15} className="text-[#411264]" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#2d0b4e]">
                          {st.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {st.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6 text-xs">
                  <div>
                    <span className="font-bold text-[#2d0b4e] block">Instant Trigger</span>
                    <span className="text-slate-500">Starts on new COD order</span>
                  </div>
                  <div>
                    <span className="font-bold text-[#2d0b4e] block">Custom Flows</span>
                    <span className="text-slate-500">Per store or per product</span>
                  </div>
                  <div>
                    <span className="font-bold text-[#2d0b4e] block">Quiet Hours</span>
                    <span className="text-slate-500">Calls only on your schedule</span>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="px-5 py-2.5 rounded-full btn-gradient-warning text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Open Console</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. ROI CALCULATOR */}
        <RoiCalculator />

        {/* 6. PLATFORM FOUNDATION (Moved lower, non-technical) */}
        <FeaturesSection />

        {/* 7. SYSTEM FAQ */}
        <FaqSection />

        {/* 8. FOOTER */}
        <LandingFooter />
      </div>
    </div>
  );
}
