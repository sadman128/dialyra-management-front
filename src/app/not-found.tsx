"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, LayoutDashboard, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface dark:bg-[#09090b] text-on-surface flex items-center justify-center p-6 relative overflow-hidden">
      <div
        className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-60 dark:opacity-15"
        style={{
          backgroundImage: `url('/images/trizync-bg.png')`,
          backgroundAttachment: "fixed",
        }}
      />

      <div className="relative z-10 max-w-md w-full bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800 p-8 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-xl bg-gradient-primary text-white flex items-center justify-center mx-auto shadow-md shadow-purple-500/20">
          <SearchX size={24} />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-500/10 text-[#9a55ff] border border-purple-500/20 tabular-nums">
            404 · Not Found
          </span>
          <h1 className="text-2xl font-bold text-on-surface">
            Page not found
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            The page or resource you requested does not exist or may have been moved.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full btn-gradient-primary text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <LayoutDashboard size={14} />
            <span>Open Dashboard</span>
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-outline-variant/30 dark:border-zinc-700 text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <ArrowLeft size={14} />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
