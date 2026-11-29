"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, LayoutDashboard, RotateCw } from "lucide-react";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-[#121215] rounded-2xl border border-zinc-800 p-8 text-center shadow-xl space-y-5">
        <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
          <AlertTriangle size={24} />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Error
          </span>
          <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            An unexpected error occurred while loading this page. You can try again or return to the dashboard.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full btn-gradient-primary text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCw size={14} />
            <span>Try Again</span>
          </button>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-zinc-700 text-zinc-200 text-xs font-semibold hover:bg-zinc-800 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <LayoutDashboard size={14} />
            <span>Open Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
