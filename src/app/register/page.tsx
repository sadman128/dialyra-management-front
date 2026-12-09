"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Lock, Mail, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { api, clearAuthTokens } from "@/services/api";
import { useBusiness } from "@/context/BusinessContext";

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { refreshWorkspace } = useBusiness();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    let active = true;
    api.auth
      .me()
      .then((res) => {
        if (res?.user && typeof window !== "undefined") {
          localStorage.setItem("dialyra_user", JSON.stringify(res.user));
        }
        if (active) router.replace("/dashboard");
      })
      .catch(() => {
        if (active) {
          clearAuthTokens();
          setCheckingAuth(false);
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !email.trim() || !password) {
      toast.error("Please fill in full name, email, and password.", undefined, 3000);
      return;
    }
    if (!email.includes("@") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Please enter a valid email address containing @.", undefined, 3000);
      return;
    }
    if (
      password.length < 8 ||
      !/[a-zA-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^a-zA-Z0-9\s]/.test(password)
    ) {
      toast.error(
        "Password must be at least 8 characters with at least 1 letter, 1 number, and 1 symbol.",
        undefined,
        4000
      );
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.", undefined, 3000);
      return;
    }

    setIsLoading(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("dialyra_active_business_id");
      }
      await api.auth.register(fullName.trim(), email.trim(), password);
      await refreshWorkspace();
      toast.success("Registration successful", undefined, 3000);
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err?.message || "Registration failed.", "Registration Failed", 4000);
    } finally {
      setIsLoading(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] flex items-center justify-center">
        <div
          className="w-10 h-10 rounded-full border-2 border-[#9a55ff] border-t-transparent animate-spin"
          role="status"
          aria-label="Checking session"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#09090b] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-200">
      {/* Workspace Main Background Image (Fixed Attachment) */}
      <div
        className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-60 dark:opacity-20"
        style={{
          backgroundImage: `url('/images/trizync-bg.png')`,
          backgroundAttachment: "fixed",
        }}
      />

      {/* Brand Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10">
        <Link href="/" className="inline-flex items-center gap-3 group">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#da8cff] to-[#9a55ff] flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-purple-500/30 group-hover:scale-105 transition-transform">
            D
          </div>
          <div className="text-left">
            <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-zinc-100 block leading-none">
              Dialyra
            </span>
            <span className="text-xs text-[#9a55ff] font-semibold block mt-0.5">
              Telephony Console
            </span>
          </div>
        </Link>
        <h2 className="mt-6 text-2xl sm:text-3xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
          Registration
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400 font-medium">
          Create your account to access the console.
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-white/95 dark:bg-[#121215]/95 backdrop-blur-xl py-8 px-6 sm:px-10 shadow-xl shadow-purple-500/5 border border-slate-200/80 dark:border-zinc-800/80 rounded-3xl">

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#9a55ff]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#9a55ff]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#9a55ff]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#9a55ff]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-full btn-gradient-primary text-white text-sm font-bold shadow-md shadow-purple-500/20 hover:shadow-lg transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isLoading ? "Creating account..." : "Registration"}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="mt-6 text-center space-y-2 text-xs">
            <p className="text-slate-500 dark:text-zinc-400">
              Already have an account?{" "}
              <Link href="/login" className="font-bold text-[#9a55ff] hover:underline">
                Login
              </Link>
            </p>
            <p>
              <Link
                href="/"
                className="text-slate-500 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300 font-semibold"
              >
                ← Back to Home
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
