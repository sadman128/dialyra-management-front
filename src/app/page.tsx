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
  { label: "WooCommerce Plugin", dot: "bg-emerald-500", icon: ShoppingBag },
  { label: "Custom API v1", dot: "bg-emerald-500", icon: Webhook },
  { label: "Auto Order Confirm", dot: "bg-[#9a55ff]", icon: PhoneCall },
  { label: "Key 1 · Confirm", dot: "bg-emerald-500", icon: CheckCircle2 },
  { label: "Key 2 · Cancel", dot: "bg-rose-500", icon: XCircle },
  { label: "Save Call Time", dot: "bg-[#f0a60a]", icon: Clock },
  { label: "100% Secure Sync", dot: "bg-emerald-500", icon: ShieldCheck },
  { label: "Mobile Extensions", dot: "bg-[#9a55ff]", icon: Headphones },
  { label: "Quiet Hours", dot: "bg-[#f0a60a]", icon: Clock },
  { label: "Product Flows", dot: "bg-[#9a55ff]", icon: Sliders },
];

const HERO_OUTCOME_PILLS = [
  { value: "Auto Confirm", label: "Order updates inside your system via callback" },
  { value: "Zero Manual Dial", label: "Save hours of repetitive calling every day" },
  { value: "Fake Order Shield", label: "Catch wrong numbers before paying courier fees" },
  { value: "100% Secure", label: "Authenticated callback token verification" },
];

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Dialyra",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "Use Dialyra to automate COD order confirmation calls, save manual call time, stop fake orders before dispatch, and confirm real orders in your system through 100% secure callbacks.",
  offers: {
    "@type": "Offer",
    priceCurrency: "BDT",
    availability: "https://schema.org/InStock",
  },
};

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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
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
              <span>Use Dialyra · Auto Order Confirmation · 100% Secure</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#2d0b4e] leading-[1.08] max-w-4xl mx-auto">
              Stop Manual Calling.{" "}
              <span className="block bg-gradient-to-r from-[#eab308] via-[#f0a60a] to-[#d97706] bg-clip-text text-transparent mt-1">
                Let Dialyra Confirm Every Order.
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Save hours of manual call time every single day. The moment a buyer checks out, Dialyra calls automatically, filters fake COD orders before they ship, and confirms real orders right inside your system through a <strong className="text-[#2d0b4e]">100% secure callback</strong>.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href="/login"
                className="w-full sm:w-auto px-8 py-3.5 rounded-full btn-gradient-warning text-slate-950 text-sm font-bold shadow-md shadow-amber-500/25 inline-flex items-center justify-center gap-2"
              >
                <span>Start Using Dialyra</span>
                <ArrowRight size={16} />
              </Link>
              <a
                href="#sandbox"
                className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white hover:bg-slate-50 text-[#2d0b4e] text-sm font-semibold border border-slate-300/80 shadow-2xs transition-colors inline-flex items-center justify-center"
              >
                Try Live Call Demo
              </a>
            </div>

            {/* Psychological Outcome Strip */}
            <div className="mt-10 max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left">
              {HERO_OUTCOME_PILLS.map((pill) => (
                <div
                  key={pill.value}
                  className="rounded-2xl bg-white/95 border border-slate-200/80 px-4 py-3.5 shadow-xs"
                >
                  <div className="text-sm font-bold bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent">
                    {pill.value}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5 leading-snug">
                    {pill.label}
                  </div>
                </div>
              ))}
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
                  Your Team Stops Chasing Phones.{" "}
                  <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent block sm:inline">
                    Orders Confirm Themselves.
                  </span>
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Manual confirmation burns hours and still lets fake orders slip through. Use Dialyra to verify buyers instantly, stop fake COD parcels before dispatch, and update confirmed statuses inside your store automatically.
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#411264] flex items-center justify-center shrink-0">
                    <PhoneCall size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Save Manual Call Time Instantly
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Dialyra dials customers seconds after checkout — while buying intent is still hot and without tying up your staff.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#b45309] flex items-center justify-center shrink-0">
                    <TrendingUp size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Block Fake Orders Before Dispatch
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Catch fake numbers, prank orders, and accidental checkouts before paying double courier delivery fees.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#411264] flex items-center justify-center shrink-0">
                    <ShieldCheck size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      100% Secure Callback Confirmation
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Confirmed or cancelled results post straight back into your own system with your callback token — zero spreadsheets.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#b45309] flex items-center justify-center shrink-0">
                    <Headphones size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Create Extensions &amp; Take Calls on Mobile
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Spin up agent extensions and route departments in minutes. Buyers with questions transfer straight to your agents&apos; mobile phones — no desk-phone hardware required.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-gradient-primary text-white text-sm font-semibold shadow-sm"
                >
                  <span>Use Dialyra Now</span>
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
                      WooCommerce Plugin &amp; Custom API v1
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
                    <div className="w-full sm:w-72 rounded-2xl bg-gradient-to-br from-[#411264] via-[#5b1d8a] to-[#340d52] text-white p-5 text-center shadow-lg shadow-purple-900/20">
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
                  From Checkout to Confirmed,{" "}
                  <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent block sm:inline">
                    Zero Manual Calls Required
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
                  <span>Start Using Dialyra</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4.5 AGENT CALLS & MOBILE EXTENSIONS SPOTLIGHT */}
        <section id="agent-calls" className="py-16 sm:py-24 scroll-mt-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Visual Card: Extension Routing Mockup */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="rounded-3xl bg-gradient-to-br from-[#411264] via-[#5b1d8a] to-[#340d52] p-6 sm:p-8 text-white shadow-xl shadow-purple-900/15 relative overflow-hidden space-y-5">
                <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-[#f0a60a]/15 blur-3xl pointer-events-none" />
                <div className="flex items-center justify-between border-b border-white/15 pb-3.5 relative z-10">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ffd500]" />
                    <span className="text-xs font-bold tracking-wide text-purple-100">
                      LIVE AGENT TRANSFER
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[#ffd500] text-[11px] font-bold">
                    Mobile SIP Ready
                  </span>
                </div>

                {/* Step 1: Buyer Press */}
                <div className="relative z-10 rounded-2xl bg-white/10 border border-white/15 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#eab308] via-[#f0a60a] to-[#ffd500] text-[#22063b] flex items-center justify-center font-bold text-sm shrink-0">
                      3
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">Buyer Needs Help</div>
                      <div className="text-xs text-purple-100/80">Presses Key 3 during call or calls back</div>
                    </div>
                  </div>
                  <PhoneCall size={18} className="text-[#ffd500] shrink-0" />
                </div>

                {/* Step 2: Extension Cards */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { ext: "Ext 101", role: "Sales Team", status: "Mobile Ready" },
                    { ext: "Ext 102", role: "Support Desk", status: "Mobile Ready" },
                    { ext: "Ext 103", role: "Order Desk", status: "On Call" },
                  ].map((agent) => (
                    <div
                      key={agent.ext}
                      className="rounded-2xl bg-white/10 border border-white/15 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-[#ffd500]">
                          {agent.ext}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full ${
                            agent.status === "On Call" ? "bg-[#f0a60a]" : "bg-emerald-400"
                          }`}
                        />
                      </div>
                      <div className="text-xs font-bold text-white">{agent.role}</div>
                      <div className="text-[11px] text-purple-100/75">{agent.status}</div>
                    </div>
                  ))}
                </div>

                <div className="relative z-10 pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-purple-100/85">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-[#ffd500]" />
                    Zero desk phones or office hardware needed
                  </span>
                  <span className="font-semibold text-[#ffd500]">Departments → Extensions</span>
                </div>
              </div>
            </div>

            {/* Right Copy */}
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
              <div className="space-y-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#c88a08]">
                  — Agent Calls &amp; Mobile Extensions
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold text-[#2d0b4e] tracking-tight leading-tight">
                  Real Human Help.{" "}
                  <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent block sm:inline">
                    Right From Your Agents&apos; Phones.
                  </span>
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Let automation handle the routine confirmations — and when a buyer has a question, Dialyra connects them straight to your team on their mobile phones.
                </p>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#411264] flex items-center justify-center shrink-0">
                    <Headphones size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Create Extensions in Seconds
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Add agents, assign extensions, and manage real-time availability straight from your Dialyra console.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#b45309] flex items-center justify-center shrink-0">
                    <PhoneCall size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Connect With Customers via Mobile Phone
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Agents pick up transferred or inbound buyer calls directly from a mobile phone — no desk-phone wiring or office hardware needed.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/95 border border-slate-200/80 shadow-2xs flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#411264] flex items-center justify-center shrink-0">
                    <GitBranch size={17} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2d0b4e]">
                      Department &amp; Keypress Routing
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                      Group agents into Sales, Support, or Order Verification departments so every buyer reaches the right person fast.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-1">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-gradient-warning text-slate-950 text-sm font-bold shadow-md shadow-amber-500/20"
                >
                  <span>Set Up Extensions</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. ROI CALCULATOR */}
        <RoiCalculator />

        {/* 6. PLATFORM FOUNDATION (Moved lower, non-technical) */}
        <FeaturesSection />

        {/* 6.5 SUBTLE DEVELOPER JSON GLIMPSE & INTEGRATION STATUS */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <div className="rounded-2xl bg-white/90 border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#2d0b4e]">
                  Simple JSON Integration Glimpse
                </h2>
                <p className="text-xs text-slate-500">
                  Real request &amp; callback shapes for Custom Framework API v1 (no tokens or secrets shown).
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-500/10 text-[#411264] self-start sm:self-auto">
                customV1
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl overflow-hidden border border-zinc-800 bg-[#09090b]">
                <div className="px-3.5 py-2 bg-zinc-900 border-b border-zinc-800 text-[11px] font-mono text-zinc-300">
                  Inbound Order (Store → Dialyra)
                </div>
                <pre className="p-3.5 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">{`{
  "entity": "order",
  "action": "create",
  "order_id": "ORD-1042",
  "order_status": "pending",
  "customer_name": "Rahim Uddin",
  "customer_phone": "+8801720128825",
  "delivery_address": "House 12, Dhanmondi, Dhaka",
  "order_total": 2250,
  "items": [{ "product_id": "PRD-501", "quantity": 1 }]
}`}</pre>
              </div>

              <div className="rounded-xl overflow-hidden border border-zinc-800 bg-[#09090b]">
                <div className="px-3.5 py-2 bg-zinc-900 border-b border-zinc-800 text-[11px] font-mono text-zinc-300">
                  Outgoing Callback (Dialyra → Store)
                </div>
                <pre className="p-3.5 text-[11px] font-mono text-sky-300 overflow-x-auto leading-relaxed">{`{
  "event": "dialyra.call_confirmed",
  "order_id": "ORD-1042",
  "call_status": "confirmed",
  "customer_response": "confirmed",
  "dtmf_key": "1",
  "attempt_number": 1,
  "duration_seconds": 18,
  "message": "Call attempt #1 finished: confirmed."
}`}</pre>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span><strong className="text-slate-800">WooCommerce Plugin:</strong> Done</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span><strong className="text-slate-800">Custom Framework API v1:</strong> Done</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span><strong className="text-slate-800">Shopify:</strong> Under process</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span><strong className="text-slate-800">Visual Schema Mapping (Custom v2):</strong> Under process</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span><strong className="text-slate-800">Custom Framework Packages:</strong> Under process</span>
              </span>
            </div>
          </div>
        </section>

        {/* 7. SYSTEM FAQ */}
        <FaqSection />

        {/* 8. FOOTER */}
        <LandingFooter />
      </div>
    </div>
  );
}
