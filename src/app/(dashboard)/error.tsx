"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, LayoutDashboard, RotateCw } from "lucide-react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard route error:", error);
  }, [error]);

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800 p-8 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-500 border border-rose-500/30 flex items-center justify-center mx-auto">
          <AlertTriangle size={24} />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
            Page Error
          </span>
          <h2 className="text-xl font-bold text-on-surface">
            Unable to load this section
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            {error?.message || "A temporary error occurred while rendering this view."}
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-5 py-2.5 rounded-full btn-gradient-primary text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCw size={14} />
            <span>Retry</span>
          </button>
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-outline-variant/30 dark:border-zinc-700 text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <LayoutDashboard size={14} />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
