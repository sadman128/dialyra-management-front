"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="bg-[#1b0830] text-white relative overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-12 relative z-10">
        {/* Bottom CTA Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-[#411264] via-[#5b1d8a] to-[#340d52] p-8 sm:p-12 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute -left-16 -top-16 w-56 h-56 rounded-full bg-[#f0a60a]/12 blur-3xl pointer-events-none" />
          <div className="absolute -right-16 -bottom-16 w-56 h-56 rounded-full bg-[#9a55ff]/20 blur-3xl pointer-events-none" />
          <div className="max-w-2xl mx-auto space-y-5 relative z-10">
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Confirm Every COD Order{" "}
              <span className="bg-gradient-to-r from-[#fde047] via-[#f0a60a] to-[#fbbf24] bg-clip-text text-transparent">
                Before You Ship
              </span>
            </h2>
            <p className="text-sm sm:text-base text-purple-100/90">
              Sign in to the Dialyra Management console to configure your store webhooks, call flows, and calling schedule.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="px-7 py-3 rounded-full btn-gradient-warning text-[#22063b] text-sm font-bold shadow-lg inline-flex items-center gap-2"
              >
                <span>Open Console</span>
                <ArrowRight size={16} />
              </Link>
              <a
                href="#sandbox"
                className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/25 transition-colors"
              >
                Try Live Demo
              </a>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-purple-100/85">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-[#ffd500]" />
                No customer app needed
              </span>
              <span>•</span>
              <span>WooCommerce Plugin &amp; Custom API v1</span>
              <span>•</span>
              <span>Built by TriZync</span>
            </div>
          </div>
        </div>

        {/* Footer Columns */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-14 pb-10 border-b border-white/10 text-sm">
          <div className="col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#da8cff] to-[#9a55ff] flex items-center justify-center text-white font-bold text-base">
                D
              </div>
              <span className="text-lg font-bold text-white">
                Dialyra Management
              </span>
            </div>
            <p className="text-xs text-purple-200/70 leading-relaxed max-w-sm">
              Automated outbound phone order verification, keypad IVR flows, and real-time storefront callbacks.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-purple-200">
              Overview
            </h4>
            <ul className="space-y-2 text-xs text-purple-200/70">
              <li><a href="#why-dialyra" className="hover:text-white transition-colors">Why Dialyra</a></li>
              <li><a href="#sandbox" className="hover:text-white transition-colors">Live Demo</a></li>
              <li><a href="#process" className="hover:text-white transition-colors">How It Works</a></li>
              <li><a href="#roi-calculator" className="hover:text-white transition-colors">Savings Calculator</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors">FAQ</a></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-purple-200">
              Console
            </h4>
            <ul className="space-y-2 text-xs text-purple-200/70">
              <li><Link href="/login" className="hover:text-white transition-colors">Log in</Link></li>
              <li><Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-purple-200/70">
          <p>© 2026 Dialyra Management · TriZync Solution · Sadman Hossain Sajid</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
