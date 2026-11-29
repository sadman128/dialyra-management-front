"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-6 font-sans antialiased">
        <div className="max-w-md w-full bg-[#121215] rounded-2xl border border-zinc-800 p-8 text-center shadow-xl space-y-5">
          <div className="w-12 h-12 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto font-bold text-lg">
            !
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">Application Error</h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              A critical error occurred. Reload the application to continue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-full bg-[#9a55ff] hover:bg-[#8840f5] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Reload Page
          </button>
        </div>
      </body>
    </html>
  );
}
