"use client";

import React from "react";
import {
  Webhook,
  Volume2,
  Headphones,
  Clock,
  ShieldCheck,
} from "lucide-react";

export function FeaturesSection() {
  return (
    <section id="features" className="py-20 sm:py-24 relative scroll-mt-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header (Screenshot 4 style) */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#c88a08]">
            — Built to Save Manual Call Time
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#2d0b4e] tracking-tight leading-tight">
            Built to{" "}
            <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent">
              Save Hours.
            </span>{" "}
            Engineered for{" "}
            <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent">
              100% Secure Sync.
            </span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Use Dialyra to connect your store once, run auto order confirmation around the clock, and update real orders inside your own system through secure callbacks.
          </p>
        </div>

        {/* 4-Card Bento Grid inspired by TriZync Why Us */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          {/* Card 01: Tall Left Card */}
          <div className="md:col-span-5 rounded-3xl bg-white/90 border border-slate-200/80 p-7 shadow-sm flex flex-col justify-between space-y-6">
            <div className="rounded-2xl bg-[#fdfbfe] border border-slate-200/70 p-5 relative">
              <div className="grid grid-cols-2 gap-3 items-center">
                <div className="px-3 py-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs text-xs font-medium text-slate-700 text-center">
                  WooCommerce
                </div>
                <div className="px-3 py-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs text-xs font-medium text-slate-700 text-center">
                  Custom API v1
                </div>
                <div className="col-span-2 flex justify-center my-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-primary text-white flex items-center justify-center shadow-md">
                    <Webhook size={18} />
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs text-xs font-medium text-slate-700 text-center">
                  Token-Secured
                </div>
                <div className="px-3 py-2 rounded-xl bg-white border border-slate-200/80 shadow-2xs text-xs font-medium text-slate-700 text-center">
                  Callback URL
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md bg-amber-500/15 text-[#b45309] text-xs font-bold">
                01
              </span>
              <h3 className="text-lg font-bold text-[#2d0b4e]">
                Auto Confirm Directly in Your System
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Connect via our WooCommerce plugin or Custom API v1. Every confirmed or cancelled order syncs right back to your system through a 100% secure callback URL — with per-product call flows.
              </p>
            </div>
          </div>

          {/* Right Column: 02, 03 top + 04 wide purple bottom */}
          <div className="md:col-span-7 flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Card 02 */}
              <div className="rounded-3xl bg-white/90 border border-slate-200/80 p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md bg-amber-500/15 text-[#b45309] text-xs font-bold">
                    02
                  </span>
                  <Volume2 size={18} className="text-[#9a55ff]" />
                </div>
                <h3 className="text-base font-bold text-[#2d0b4e]">
                  Voice Prompts &amp; Flow Builder
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Upload Bengali or English audio prompts, build keypad menus (Confirm, Cancel, or Support), and test calls right from Settings.
                </p>
              </div>

              {/* Card 03 */}
              <div className="rounded-3xl bg-white/90 border border-slate-200/80 p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md bg-amber-500/15 text-[#b45309] text-xs font-bold">
                    03
                  </span>
                  <Headphones size={18} className="text-[#9a55ff]" />
                </div>
                <h3 className="text-base font-bold text-[#2d0b4e]">
                  Extensions &amp; Agent Calls on Mobile
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Create extensions for your team in seconds. Let agents talk to customers or take transferred calls straight from their mobile phone — no desk hardware needed.
                </p>
              </div>
            </div>

            {/* Card 04: Purple Gradient Card */}
            <div className="rounded-3xl bg-gradient-to-br from-[#411264] via-[#5b1d8a] to-[#340d52] p-7 text-white shadow-lg shadow-purple-900/15 flex-1 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-[#f0a60a]/15 blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between relative z-10">
                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#eab308] via-[#f0a60a] to-[#ffd500] text-[#22063b] text-xs font-bold">
                  04
                </span>
                <Clock size={18} className="text-[#ffd500]" />
              </div>
              <div className="space-y-2 mt-4 relative z-10">
                <h3 className="text-xl font-bold text-white">
                  Smart Retries, Quiet Hours &amp;{" "}
                  <span className="bg-gradient-to-r from-[#fde047] via-[#f0a60a] to-[#fbbf24] bg-clip-text text-transparent">
                    100% Secure Callbacks
                  </span>
                </h3>
                <p className="text-sm text-purple-100/95 leading-relaxed max-w-xl">
                  Unanswered calls retry automatically inside your business hours while your Do Not Call list protects buyers — and every confirmed or cancelled status returns to your store via authenticated callbacks.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Signal Strip */}
        <div className="mt-5 rounded-2xl bg-white/90 border border-slate-200/80 px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-slate-600 shadow-2xs">
          <span className="font-semibold text-[#2d0b4e]">Console Capabilities</span>
          <div className="flex flex-wrap items-center gap-6">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#f0a60a]" />
              Multi-store workspace control
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#f0a60a]" />
              Real-time Call Queue view
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#f0a60a]" />
              Full Call History &amp; status sync
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
