"use client";

import React, { useState } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api } from "@/services/api";
import { COUNTRY_CODES } from "@/lib/constants";
import {
  Building2,
  Search,
  Plus,
  PhoneCall,
  Phone,
  Wallet,
  Copy,
  Check,
  GitBranch,
  Eye,
  EyeOff,
  ShoppingBag,
  ExternalLink,
  ChevronDown,
  X,
  Trash2,
  AlertTriangle,
} from "lucide-react";

export default function BusinessesPage() {
  const {
    accountBalance,
    businesses,
    activeBusiness,
    businessFlows,
    defaultFlow,
    allCalls,
    setActiveBusinessId,
    refreshWorkspace,
    showToast,
  } = useBusiness();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [filterQuery, setFilterQuery] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [businessToDelete, setBusinessToDelete] = useState<(typeof businesses)[0] | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [isDeletingBusiness, setIsDeletingBusiness] = useState(false);
  const [isCreatingStore, setIsCreatingStore] = useState(false);
  const [todayCallsCount, setTodayCallsCount] = useState<number | null>(null);

  React.useEffect(() => {
    if (!activeBusiness?.id) return;
    let cancelled = false;
    api.calls
      .stats()
      .then((s) => {
        if (!cancelled && s && typeof s.today_calls === "number") {
          setTodayCallsCount(s.today_calls);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeBusiness?.id]);

  // Close modal on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCreateModalOpen(false);
        setBusinessToDelete(null);
        setDeleteConfirmName("");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Form State
  const [newStoreName, setNewStoreName] = useState("");
  const [newStoreDomain, setNewStoreDomain] = useState("");
  const [newStoreEmail, setNewStoreEmail] = useState("");
  const [newStoreCountry, setNewStoreCountry] = useState("+88");
  const [newStorePhone, setNewStorePhone] = useState("");
  const [newStoreTimezone, setNewStoreTimezone] = useState("Asia/Dhaka");
  const [newStoreTrigger, setNewStoreTrigger] = useState<"instant" | "manual">("instant");
  const [newStoreFallback, setNewStoreFallback] = useState(false);
  const [newStorePrefix, setNewStorePrefix] = useState("");

  const [showInactiveBusinesses, setShowInactiveBusinesses] = useState(false);
  const isBusinessInactive = (b: any) => {
    const s = String(b?.status || "active").toLowerCase();
    return s !== "active" || Boolean(b?.deleted_at) || b?.is_active === false || b?.is_active === 0;
  };
  const activeBusinesses = businesses.filter((b) => !isBusinessInactive(b));
  const inactiveBusinesses = businesses.filter((b) => isBusinessInactive(b));

  const filteredBusinesses = activeBusinesses.filter((b) => {
    return (
      b.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
      b.domain.toLowerCase().includes(filterQuery.toLowerCase())
    );
  });

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast("Webhook endpoint copied", "info");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleSecret = (id: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreatingStore || !newStoreName.trim()) return;
    if (newStorePhone.trim() && newStorePhone.trim().length !== 11) {
      showToast("Phone number must be exactly 11 digits.", "error");
      return;
    }
    setIsCreatingStore(true);
    const fullPhone = newStorePhone.trim() ? `${newStoreCountry}${newStorePhone.trim()}` : newStoreCountry;
    try {
      const created = await api.businesses.create({
        name: newStoreName.trim(),
        domain: newStoreDomain.trim() || "localhost",
        email: newStoreEmail.trim() || undefined,
        phone: fullPhone,
        timezone: newStoreTimezone,
        allow_global_sip_fallback: false,
      });
      await refreshWorkspace();
      if (created?.id) {
        setActiveBusinessId(String(created.id));
        await api.settings
          .update({
            call_enabled: newStoreTrigger === "instant",
            default_country_code: newStoreCountry,
          })
          .catch(() => {});
      }
      showToast(`Business "${newStoreName.trim()}" created`, "success");
      setCreateModalOpen(false);
      setNewStoreName("");
      setNewStoreDomain("");
      setNewStoreEmail("");
      setNewStoreCountry("+88");
      setNewStorePhone("");
      setNewStoreFallback(false);
      setNewStorePrefix("");
    } catch (err: any) {
      showToast(err?.message || "Failed to create business", "error");
    } finally {
      setIsCreatingStore(false);
    }
  };

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* 1. Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl sm:text-3xl text-on-surface tracking-tight font-extrabold flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
              <Building2 size={20} />
            </span>
            Businesses
          </h1>
        </div>

        {/* Search & Create Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
            <input
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-[#18181b] rounded-full font-medium text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#9a55ff]/30 border border-outline-variant/30 dark:border-zinc-800"
              placeholder="Search businesses..."
              type="text"
            />
          </div>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full btn-gradient-primary font-bold text-xs sm:text-sm shadow-md transition-all active:scale-[0.99] cursor-pointer"
            type="button"
          >
            <Plus size={16} />
            <span>Create Store</span>
          </button>
        </div>
      </div>

      {/* 2. Signature Metric Cards (Pure White Light, Dark Grey #141417, Purple Watermark) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 rounded-xl py-3 px-4 border border-gray-200/80 dark:border-zinc-800/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Businesses
            </span>
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#9a55ff]/10 dark:bg-[#9a55ff]/20 flex items-center justify-center">
              <Building2 size={14} className="text-[#9a55ff]" />
            </div>
          </div>
          <div className="my-0.5">
            <span className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              {activeBusinesses.length}
            </span>
          </div>
        </div>

        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 rounded-xl py-3 px-4 border border-gray-200/80 dark:border-zinc-800/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Account balance
            </span>
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-blue-500/10 dark:bg-sky-500/20 flex items-center justify-center">
              <Wallet size={14} className="text-blue-600 dark:text-sky-400" />
            </div>
          </div>
          <div className="my-0.5">
            <span className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              ৳ {accountBalance.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 rounded-xl py-3 px-4 border border-gray-200/80 dark:border-zinc-800/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Calls today
            </span>
            <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center">
              <PhoneCall size={14} className="text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="my-0.5">
            <span className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              {todayCallsCount !== null
                ? todayCallsCount
                : allCalls.filter((c) => {
                    const ts = c.startedAt || c.createdAt;
                    if (!ts) return false;
                    const d = new Date(ts);
                    const now = new Date();
                    return (
                      !isNaN(d.getTime()) &&
                      d.getFullYear() === now.getFullYear() &&
                      d.getMonth() === now.getMonth() &&
                      d.getDate() === now.getDate()
                    );
                  }).length}
            </span>
          </div>
        </div>
      </div>

      {/* Multi-Business Table */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl shadow-sm border border-outline-variant/30 dark:border-zinc-800/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "850px" }}>
            <thead>
              <tr className="bg-surface-container-low/80 border-b border-outline-variant/20 text-on-surface-variant text-xs font-semibold">
                <th className="py-3 px-5">Business name &amp; UUID</th>
                <th className="py-3 px-5">Slug &amp; routing</th>
                <th className="py-3 px-5">SIP controls</th>
                <th className="py-3 px-5">Flows</th>
                <th className="py-3 px-5">Default flow</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-xs sm:text-sm text-on-surface">
              {filteredBusinesses.map((biz) => {
                const isActive = biz.id === activeBusiness.id;
                const flowCount =
                  biz.flow_count ??
                  (isActive ? businessFlows.filter((f: any) => f.status === "published").length : 0);
                const defaultFlowName =
                  biz.default_flow_name ||
                  (isActive ? defaultFlow?.name : biz.boundFlowName) ||
                  "Default Flow";

                return (
                  <tr
                    key={biz.id}
                    className={`hover:bg-purple-500/[0.03] transition-colors ${
                      isActive ? "bg-purple-500/5" : ""
                    }`}
                  >
                    {/* 1. Business Name & UUID */}
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-[#9a55ff] shrink-0 font-bold">
                          <ShoppingBag size={18} />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-on-surface truncate">
                              {biz.name}
                            </span>
                            {isActive && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                                Active
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Business Slug & Routing */}
                    <td className="py-3.5 px-5">
                      <div className="flex flex-col gap-1">
                        <span className="font-mono text-xs sm:text-sm text-[#9a55ff] font-semibold">
                          {(biz as any).slug || "—"}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-on-surface-variant font-medium">
                          <span>{biz.triggerMode === "instant" ? "Auto-call on" : "Auto-call off"} / {biz.timezone}</span>
                          {biz.phone && (
                            <>
                              <span className="text-on-surface-variant/30">/</span>
                              <span className="font-mono text-on-surface font-semibold flex items-center gap-1">
                                <Phone size={10} className="text-[#9a55ff]" />
                                {biz.phone}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* 3. SIP Controls (v3 Rollout & Prefix) */}
                    <td className="py-3.5 px-5">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold w-fit ${
                            biz.allowGlobalSipFallback
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                              : "bg-surface-container text-on-surface-variant border border-outline-variant/30"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              biz.allowGlobalSipFallback ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                            }`}
                          />
                          {biz.allowGlobalSipFallback ? "Global Fallback ON" : "Fallback Disabled"}
                        </span>
                        <span className="text-[11px] font-mono text-on-surface-variant">
                          Prefix: <strong className="text-on-surface">{biz.sipLoginPrefix || "—"}</strong>
                        </span>
                      </div>
                    </td>

                    {/* 4. Number of Flows */}
                    <td className="py-3.5 px-5">
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-surface-container-low text-on-surface font-mono font-bold text-xs border border-outline-variant/30 shadow-2xs">
                        {flowCount} {flowCount === 1 ? "Flow" : "Flows"}
                      </span>
                    </td>

                    {/* 5. Default Flow */}
                    <td className="py-3.5 px-5">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant/30 shadow-2xs">
                        <GitBranch size={13} className="text-[#9a55ff] shrink-0" />
                        <span className="text-xs font-semibold text-on-surface truncate max-w-[180px]">
                          {defaultFlowName}
                        </span>
                      </div>
                    </td>

                    {/* 6. Action */}
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold select-none">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Active Business</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              setActiveBusinessId(biz.id);
                              showToast(`Switched active business to "${biz.name}"`, "info");
                            }}
                            className="px-4 py-1.5 rounded-full btn-gradient-warning text-gray-950 text-xs font-bold shadow-2xs hover:shadow transition-all active:scale-95 cursor-pointer"
                            type="button"
                          >
                            Switch
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setBusinessToDelete(biz);
                            setDeleteConfirmName("");
                          }}
                          title="Delete Business"
                          aria-label={`Delete ${biz.name}`}
                          className="p-2 rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inactive Businesses Toggle & Table */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowInactiveBusinesses((prev) => !prev)}
          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          <span>
            {showInactiveBusinesses
              ? `Hide Inactive Businesses (${inactiveBusinesses.length})`
              : `Show Inactive Businesses (${inactiveBusinesses.length})`}
          </span>
        </button>

        {showInactiveBusinesses && (
          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-outline-variant/20 bg-surface-container-low/50">
              <h2 className="text-sm font-bold text-on-surface">
                Inactive Businesses ({inactiveBusinesses.length})
              </h2>
            </div>
            {inactiveBusinesses.length === 0 ? (
              <p className="px-5 py-4 text-xs text-on-surface-variant">No inactive businesses found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse" style={{ minWidth: "560px" }}>
                  <thead>
                    <tr className="bg-surface-container-low/80 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                      <th className="px-5 py-3">Business Name</th>
                      <th className="px-5 py-3">Slug</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
                    {inactiveBusinesses.map((biz) => (
                      <tr key={biz.id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="px-5 py-3 font-bold text-on-surface">{biz.name}</td>
                        <td className="px-5 py-3 font-mono text-xs text-on-surface-variant">{(biz as any).slug || "—"}</td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                            <span className="w-2 h-2 rounded-full bg-zinc-400" aria-hidden="true" />
                            <span>Inactive</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Store Modal */}
      {createModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="text-lg font-bold text-on-surface">
                Create Store / Business
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateStore} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Business Name <span className="text-rose-500">*</span>
                </label>
                <input
                  value={newStoreName}
                  onChange={(e) => setNewStoreName(e.target.value)}
                  placeholder="e.g., Organic Lifestyle BD"
                  required
                  className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-xs sm:text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Store domain / slug <span className="text-rose-500">*</span>
                  </label>
                  <input
                    value={newStoreDomain}
                    onChange={(e) => setNewStoreDomain(e.target.value)}
                    placeholder="organiclifestyle.com.bd"
                    required
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-xs sm:text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Contact email
                  </label>
                  <input
                    type="email"
                    value={newStoreEmail}
                    onChange={(e) => setNewStoreEmail(e.target.value)}
                    placeholder="admin@store.com"
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-xs sm:text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Phone number
                  </label>
                  <div className="flex items-center rounded-xl bg-surface-container-low border border-outline-variant/30 focus-within:border-[#9a55ff] transition-colors overflow-hidden">
                    <div className="relative shrink-0 border-r border-outline-variant/30">
                      <select
                        value={newStoreCountry}
                        onChange={(e) => setNewStoreCountry(e.target.value)}
                        className="bg-transparent pl-3 pr-7 py-2 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none appearance-none cursor-pointer"
                        aria-label="Select country code"
                      >
                        {COUNTRY_CODES.map((c) => {
                          const opt = c.code === "+880" ? { code: "+88", label: "BD (+88)" } : c;
                          return (
                            <option key={opt.code} value={opt.code} className="bg-white dark:bg-[#18181b] text-on-surface">
                              {opt.label}
                            </option>
                          );
                        })}
                      </select>
                      <ChevronDown
                        size={13}
                        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant/70"
                      />
                    </div>
                    <input
                      type="tel"
                      maxLength={11}
                      value={newStorePhone}
                      onChange={(e) => setNewStorePhone(e.target.value.replace(/\D/g, "").slice(0, 11))}
                      placeholder="01711223344"
                      className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm text-on-surface font-mono placeholder:text-on-surface-variant/50 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Timezone
                  </label>
                  <select
                    value={newStoreTimezone}
                    onChange={(e) => setNewStoreTimezone(e.target.value)}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-xs sm:text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                    <option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Trigger mechanism
                </label>
                <select
                  value={newStoreTrigger}
                  onChange={(e) => setNewStoreTrigger(e.target.value as "instant" | "manual")}
                  className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-xs sm:text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                >
                  <option value="instant">Auto call ON (queue new orders automatically)</option>
                  <option value="manual">Auto call OFF (manual call only)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isCreatingStore}
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingStore}
                  className="btn-gradient-primary px-5 py-2 rounded-full text-xs font-bold text-white shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isCreatingStore ? "Saving..." : "Save Store"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Strict Delete Business Confirmation Modal */}
      {businessToDelete && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingBusiness) {
              setBusinessToDelete(null);
              setDeleteConfirmName("");
            }
          }}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-500/30 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                  <AlertTriangle size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-on-surface">Delete Business</h3>
                  <p className="text-xs text-on-surface-variant">Irreversible destructive action</p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeletingBusiness}
                onClick={() => {
                  setBusinessToDelete(null);
                  setDeleteConfirmName("");
                }}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs sm:text-sm text-rose-700 dark:text-rose-300 space-y-1.5 font-medium">
              <p className="font-bold">
                Warning: By proceeding, you will lose all credentials, credits, and history.
              </p>
              <p>Please ask an admin first before deleting this business.</p>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <label className="block font-semibold text-on-surface">
                Type{" "}
                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 select-all">
                  {businessToDelete.name}
                </span>{" "}
                to confirm:
              </label>
              <input
                type="text"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder={businessToDelete.name}
                className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-on-surface font-semibold focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeletingBusiness}
                onClick={() => {
                  setBusinessToDelete(null);
                  setDeleteConfirmName("");
                }}
                className="px-4 py-2 rounded-full text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmName !== businessToDelete.name || isDeletingBusiness}
                onClick={async () => {
                  setIsDeletingBusiness(true);
                  try {
                    await api.businesses.delete(businessToDelete.id);
                    if (
                      typeof window !== "undefined" &&
                      localStorage.getItem("dialyra_active_business_id") === businessToDelete.id
                    ) {
                      localStorage.removeItem("dialyra_active_business_id");
                    }
                    showToast(`Business "${businessToDelete.name}" deleted`, "success");
                    setBusinessToDelete(null);
                    setDeleteConfirmName("");
                    await refreshWorkspace();
                  } catch (err: any) {
                    showToast(err?.message || "Failed to delete business", "error");
                  } finally {
                    setIsDeletingBusiness(false);
                  }
                }}
                className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm transition cursor-pointer"
              >
                {isDeletingBusiness ? "Deleting..." : "Permanently Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
