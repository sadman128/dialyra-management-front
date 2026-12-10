"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { api, clearAuthTokens } from "@/services/api";
import { useBusiness } from "@/context/BusinessContext";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { refreshWorkspace } = useBusiness();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

    if (!email || !password) {
      toast.error("Please enter email and password.", undefined, 3000);
      return;
    }

    setIsLoading(true);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("dialyra_active_business_id");
      }
      const res = await api.auth.login(email.trim(), password);
      const allowedIds = res.user?.allowed_business_ids;
      const firstBiz =
        (Array.isArray(allowedIds) && allowedIds.length > 0 ? allowedIds[0] : null) ??
        res.businesses?.[0]?.id;
      if (firstBiz && typeof window !== "undefined") {
        localStorage.setItem("dialyra_active_business_id", String(firstBiz));
      }
      await refreshWorkspace();
      toast.success("Login successful", undefined, 3000);
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err?.message || "Invalid email or password.", "Login Failed", 4000);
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
          Login
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400 font-medium">
          Enter your email and password to access the console.
        </p>
      </div>

      {/* Login Card: Strictly Email and Password with Hallmark Craft */}
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 relative z-10">
        <div className="bg-white/95 dark:bg-[#18181b]/95 backdrop-blur-md py-8 px-6 sm:px-10 rounded-3xl border border-slate-200/90 dark:border-zinc-800 shadow-xl shadow-slate-200/50 dark:shadow-black/60 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5"
              >
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                  <Mail size={16} />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-700/80 rounded-xl text-sm font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#9a55ff]/30 focus:border-[#9a55ff] transition"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-slate-700 dark:text-zinc-300"
                >
                  Password
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 dark:text-zinc-500">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-700/80 rounded-xl text-sm font-medium text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#9a55ff]/30 focus:border-[#9a55ff] transition"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 cursor-pointer"
                  aria-label={showPassword ? "Hide secret" : "Show secret"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 py-3.5 px-4 rounded-xl btn-gradient-primary text-white text-sm font-black shadow-lg shadow-purple-500/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <span>{isLoading ? "Signing In..." : "Login"}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>

        {/* Footer Links */}
        <div className="mt-6 text-center space-y-2 text-xs">
          <p className="text-slate-500 dark:text-zinc-500 font-medium">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-bold text-[#9a55ff] hover:underline">
              Registration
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
  );
}
