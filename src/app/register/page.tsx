"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/login");
  }, [router]);

  return (
    <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6 text-center">
      <div className="bg-surface-container-lowest rounded-xl shadow-stitch-card p-8 max-w-sm w-full space-y-2">
        <h1 className="text-base font-semibold text-on-surface">Sign in required</h1>
        <p className="text-sm text-on-surface-variant">
          Accounts are created by an administrator.
        </p>
      </div>
    </div>
  );
}
