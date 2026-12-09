"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export function LandingNavbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center text-white font-bold text-lg shadow-sm shadow-purple-500/20">
            D
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-[#2d0b4e] leading-none">
              Dialyra
            </span>
            <span className="text-[11px] text-[#9a55ff] font-semibold mt-0.5">
              Management
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-7">
          <a
            href="#why-dialyra"
            className="text-sm font-semibold text-[#2d0b4e] hover:text-[#9a55ff] transition-colors"
          >
            Why Dialyra
          </a>
          <a
            href="#sandbox"
            className="text-sm font-semibold text-[#2d0b4e] hover:text-[#9a55ff] transition-colors"
          >
            Live Demo
          </a>
          <a
            href="#process"
            className="text-sm font-semibold text-[#2d0b4e] hover:text-[#9a55ff] transition-colors"
          >
            How It Works
          </a>
          <a
            href="#roi-calculator"
            className="text-sm font-semibold text-[#2d0b4e] hover:text-[#9a55ff] transition-colors"
          >
            Savings
          </a>
          <a
            href="#features"
            className="text-sm font-semibold text-[#2d0b4e] hover:text-[#9a55ff] transition-colors"
          >
            Platform
          </a>
          <a
            href="#faq"
            className="text-sm font-semibold text-[#2d0b4e] hover:text-[#9a55ff] transition-colors"
          >
            FAQ
          </a>
        </nav>

        {/* Desktop CTA (Login / Console only, no registration) */}
        <div className="hidden md:flex items-center">
          <Link
            href="/register"
            className="px-5 py-2.5 rounded-full btn-gradient-primary text-white text-sm font-semibold shadow-sm"
          >
            Registration
          </Link>
        </div>

        {/* Mobile Controls */}
        <div className="md:hidden flex items-center gap-2">
          <Link
            href="/register"
            className="px-4 py-1.5 rounded-full btn-gradient-primary text-white text-xs font-semibold"
          >
            Registration
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200/80 bg-white px-4 py-4 space-y-2 shadow-lg">
          <nav className="flex flex-col gap-1">
            {[
              { href: "#why-dialyra", label: "Why Dialyra" },
              { href: "#sandbox", label: "Live Demo" },
              { href: "#process", label: "How It Works" },
              { href: "#roi-calculator", label: "Savings" },
              { href: "#features", label: "Platform" },
              { href: "#faq", label: "FAQ" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm font-medium text-slate-700 px-3 py-2 rounded-lg hover:bg-purple-50 hover:text-[#411264]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
