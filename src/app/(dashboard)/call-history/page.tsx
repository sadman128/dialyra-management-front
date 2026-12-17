"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api, CallRecord, CallStatsResponse, formatOrderDisplay } from "@/services/api";
import { formatBDT } from "@/utils/date";
import {
  History,
  Search,
  ChevronDown,
  Download,
  ShoppingBag,
  Hash,
  Clock,
  PhoneCall,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Play,
  Volume2,
  RefreshCw,
} from "lucide-react";

function formatOutcomeLabel(outcome: string) {
  switch (outcome) {
    case "CONFIRMED":
      return "Confirmed";
    case "CANCELLED":
      return "Cancelled";
    case "TRANSFERRED":
      return "Transferred";
    case "AGENT_CALL":
      return "Agent Call";
    case "NO_ANSWER":
      return "No Answer";
    case "BUSY":
      return "Busy";
    case "FAILED":
      return "Failed";
    case "RETRY_QUEUED":
      return "Retry Queued";
    default:
      return outcome
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
}

function formatEventLabel(value?: string) {
  if (!value) return "—";
  return value
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default function CallHistoryPage() {
  const { activeBusiness, businessFlows, calls, callsTotal, refreshCalls, showToast } = useBusiness();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);
  const [playingCallId, setPlayingCallId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadedCalls, setLoadedCalls] = useState<CallRecord[] | null>(null);
  const [filteredTotal, setFilteredTotal] = useState<number | null>(null);
  const [callStats, setCallStats] = useState<CallStatsResponse | null>(null);

  const loadStats = useCallback(async () => {
    if (!activeBusiness?.id) return;
    try {
      const s = await api.calls.stats();
      setCallStats(s);
    } catch {
      // keep existing fallback counts
    }
  }, [activeBusiness?.id]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        showAll
          ? api.calls
              .listAll({ status: statusFilter, search })
              .then((res) => {
                setLoadedCalls(res.data || []);
                setFilteredTotal(res.total);
              })
          : refreshCalls(7),
        loadStats(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setShowAll(false);
    setLoadedCalls(null);
    setFilteredTotal(null);
    refreshCalls(7);
    loadStats();
    const onFocus = () => {
      refreshCalls(7);
      loadStats();
    };
    window.addEventListener("focus", onFocus);
    const interval = setInterval(() => {
      refreshCalls(7);
      loadStats();
    }, 30000);
    return () => {
      window.removeEventListener("focus", onFocus);
      clearInterval(interval);
    };
  }, [activeBusiness.id, refreshCalls, loadStats]);

  // Fetch filtered recent 7 (or all if showAll) when search or status filter changes
  useEffect(() => {
    const hasFilter = search.trim().length > 0 || statusFilter !== "all";
    if (!hasFilter && !showAll) {
      setLoadedCalls(null);
      setFilteredTotal(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = showAll
          ? await api.calls.listAll({ status: statusFilter, search })
          : await api.calls.list({ limit: 7, status: statusFilter, search });
        if (!cancelled) {
          setLoadedCalls(res.data || []);
          setFilteredTotal(res.total);
        }
      } catch {
        // fallback cleanly to local filter
      }
    }, search.trim() ? 250 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, statusFilter, showAll, activeBusiness.id]);

  const handleToggleShowAll = async () => {
    if (showAll) {
      setShowAll(false);
      return;
    }
    setLoadingMore(true);
    try {
      const res = await api.calls.listAll({ status: statusFilter, search });
      setLoadedCalls(res.data || []);
      setFilteredTotal(res.total);
      setShowAll(true);
    } catch (err: any) {
      showToast(err?.message || "Failed to load all call history rows.", "error");
    } finally {
      setLoadingMore(false);
    }
  };

  const totalCallsCount = callStats?.total_calls ?? Math.max(callsTotal, calls.length);
  const confirmedCount = callStats?.confirmed_calls ?? calls.filter((c) => c.outcome === "CONFIRMED").length;
  const cancelledCount = callStats?.cancelled_calls ?? calls.filter((c) => c.outcome === "CANCELLED").length;
  const failedCount = callStats
    ? Number(callStats.no_answer_calls || 0) + Number(callStats.busy_calls || 0) + Number(callStats.failed_calls || 0)
    : calls.filter(
        (c) => c.outcome === "NO_ANSWER" || c.outcome === "BUSY" || c.outcome === "FAILED" || c.outcome === "RETRY_QUEUED"
      ).length;

  const activeList = loadedCalls ?? calls;
  const filtered = activeList.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.orderId.toLowerCase().includes(q) ||
      (c.externalOrderId || "").toLowerCase().includes(q) ||
      c.customerName.toLowerCase().includes(q) ||
      c.normalizedPhone.includes(search);
    const matchesFilter =
      statusFilter === "all" ||
      (statusFilter === "confirmed" && c.outcome === "CONFIRMED") ||
      (statusFilter === "cancelled" && c.outcome === "CANCELLED") ||
      (statusFilter === "failed" &&
        (c.outcome === "NO_ANSWER" || c.outcome === "BUSY" || c.outcome === "FAILED" || c.outcome === "RETRY_QUEUED"));
    return matchesSearch && matchesFilter;
  });

  const effectiveTotal = filteredTotal ?? (statusFilter === "all" && !search.trim() ? totalCallsCount : filtered.length);
  const displayedCalls = showAll ? filtered : filtered.slice(0, 7);

  const toggleExpand = (id: string) => {
    setExpandedCallId(expandedCallId === id ? null : id);
  };

  const handleExportCSV = async () => {
    showToast("Generating call_history.csv export...", "info");
    let exportRows = filtered;
    if (!showAll && effectiveTotal > filtered.length) {
      try {
        const res = await api.calls.listAll({ status: statusFilter, search });
        exportRows = res.data || filtered;
      } catch {
        // fallback to currently loaded rows
      }
    }
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers =
      [
        "Call Record ID",
        "Session ID",
        "Order ID",
        "Internal Order ID",
        "Order Amount",
        "Customer Name",
        "Customer Phone",
        "Flow",
        "Key Sequence",
        "Attempt #",
        "Duration (s)",
        "Billsec (s)",
        "Cost (BDT)",
        "Call Status",
        "Customer Response",
        "Outcome",
        "Started At",
        "Created At",
      ].join(",") + "\n";

    const rows = exportRows
      .map((c) => {
        const mf = c.flowId ? businessFlows.find((f) => String(f.id) === String(c.flowId)) : null;
        const flowLabel = mf ? `${mf.name} (#${mf.id})` : c.flowId ? `Flow #${c.flowId}` : c.flowName || "Default Flow";
        return [
          esc(c.id),
          esc(c.callSessionId || ""),
          esc(c.externalOrderId || c.orderId),
          esc(c.orderId),
          esc(c.orderAmount || ""),
          esc(c.customerName),
          esc(c.normalizedPhone),
          esc(flowLabel),
          esc(c.dtmfKey || "None"),
          esc(c.attemptNumber),
          esc(c.durationSec),
          esc(c.billsec ?? 0),
          esc((c.costAmount ?? 0).toFixed(2)),
          esc(c.callStatus || c.outcome),
          esc(c.customerResponse || "none"),
          esc(formatOutcomeLabel(c.outcome)),
          esc(formatBDT(c.startedAt || c.createdAt)),
          esc(formatBDT(c.createdAt)),
        ].join(",");
      })
      .join("\n");
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
    const bizSlug =
      String(activeBusiness?.name || "dialyra")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "") || "dialyra";
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${bizSlug}_${ts}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <History size={20} />
          </span>
          Call History
        </h1>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{totalCallsCount} calls recorded</span>
          </span>
          <button
            onClick={handleRefresh}
            type="button"
            className="px-4 py-2 rounded-full bg-white dark:bg-[#121215] border border-outline-variant/30 dark:border-zinc-800 text-on-surface hover:bg-surface-container text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-all active:scale-95 cursor-pointer"
            aria-label="Refresh call history"
          >
            <RefreshCw size={15} className={`text-[#9a55ff] ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl p-4 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Left: Search input with pill styling */}
        <div className="relative flex-1 min-w-[240px]">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
            <Search size={17} />
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-surface-container-low rounded-full text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:bg-white dark:focus:bg-[#18181b] focus:outline-none focus:ring-2 focus:ring-[#9a55ff]/20 transition-all border border-outline-variant/30 font-medium shadow-2xs"
            placeholder="Search by Order ID, phone, or customer name..."
            type="text"
          />
        </div>

        {/* Center: Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 bg-surface-container-low p-1.5 rounded-full shrink-0 border border-outline-variant/30">
          {[
            { id: "all", label: `All (${totalCallsCount})` },
            { id: "confirmed", label: `Confirmed (${confirmedCount})` },
            { id: "cancelled", label: `Cancelled (${cancelledCount})` },
            { id: "failed", label: `Failed (${failedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-bold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? "btn-gradient-warning text-gray-950 font-bold shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              type="button"
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Right: Export */}
        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            onClick={handleExportCSV}
            className="btn-gradient-primary text-white text-xs sm:text-sm px-4 py-2 rounded-full flex items-center gap-1.5 shadow-sm hover:shadow-md transition-all font-bold active:scale-95 cursor-pointer"
            type="button"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Call History Table Card */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "800px" }}>
            <thead>
              <tr className="bg-surface-container-low/70 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                <th className="w-12 px-4 py-3 text-center"></th>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer Name</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Key</th>
                <th className="px-5 py-3">Attempt #</th>
                <th className="px-5 py-3">Duration</th>
                <th className="px-5 py-3">Cost</th>
                <th className="px-5 py-3">Outcome Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {displayedCalls.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-on-surface-variant text-sm font-medium">
                    No calls found matching &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              ) : (
                displayedCalls.map((call) => {
                  const isExpanded = expandedCallId === call.id;

                  return (
                    <React.Fragment key={call.id}>
                      <tr
                        onClick={() => toggleExpand(call.id)}
                        className="hover:bg-purple-500/[0.04] transition-colors cursor-pointer group"
                      >
                        <td className="px-4 py-3.5 text-center">
                          <button
                            className="w-6 h-6 rounded-full bg-surface-container-low text-on-surface-variant hover:text-[#9a55ff] flex items-center justify-center transition-transform"
                            type="button"
                          >
                            <ChevronDown
                              size={15}
                              className={`transition-transform duration-200 ${
                                isExpanded ? "rotate-0" : "-rotate-90"
                              }`}
                            />
                          </button>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sm sm:text-base text-[#9a55ff] dark:text-[#da8cff]">
                              #{call.externalOrderId || call.orderId}
                            </span>
                            <ShoppingBag size={13} className="text-on-surface-variant/60" />
                          </div>
                          <span className="text-xs text-on-surface-variant font-medium">
                            {call.orderAmount}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-semibold text-sm text-on-surface">
                          {call.customerName}
                        </td>
                        <td className="px-5 py-4 text-sm sm:text-base font-semibold text-on-surface tabular-nums">
                          {call.normalizedPhone}
                        </td>
                        <td className="px-5 py-4">
                          {call.dtmfKey ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-container text-on-surface font-semibold text-xs border border-outline-variant/30 shadow-2xs tabular-nums">
                              <span>Key {call.dtmfKey}</span>
                            </span>
                          ) : (
                            <span className="text-xs text-on-surface-variant">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-container text-on-surface text-xs font-bold border border-outline-variant/30 tabular-nums">
                            #{call.attemptNumber}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs sm:text-sm font-medium text-on-surface tabular-nums">
                            {call.durationSec > 0 ? `${call.durationSec}s` : "0s"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="text-xs sm:text-sm font-semibold text-on-surface tabular-nums">
                            ৳ {call.costAmount ? call.costAmount.toFixed(2) : "0.00"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          {call.outcome === "CONFIRMED" && (
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm text-on-surface select-none">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                              <span>Confirmed</span>
                            </span>
                          )}
                          {call.outcome === "CANCELLED" && (
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm text-on-surface select-none">
                              <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
                              <span>Cancelled</span>
                            </span>
                          )}
                          {call.outcome === "FAILED" && (
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm text-on-surface select-none">
                              <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
                              <span>Failed</span>
                            </span>
                          )}
                          {(call.outcome === "TRANSFERRED" || call.outcome === "AGENT_CALL") && (
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm text-on-surface select-none">
                              <span className="w-2 h-2 rounded-full bg-[#9a55ff]" aria-hidden="true" />
                              <span>{formatOutcomeLabel(call.outcome)}</span>
                            </span>
                          )}
                          {!["CONFIRMED", "CANCELLED", "FAILED", "TRANSFERRED", "AGENT_CALL"].includes(call.outcome) && (
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm text-on-surface select-none">
                              <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
                              <span>{formatOutcomeLabel(call.outcome)}</span>
                            </span>
                          )}
                        </td>
                      </tr>

                      {/* Expandable Multi-Attempt Redial Timeline */}
                      {isExpanded && (
                        <tr className="bg-surface-container-low/40">
                          <td colSpan={10} className="p-4 pl-12 sm:pl-16">
                            <div className="bg-white dark:bg-[#18181b] rounded-2xl p-4 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/15 pb-2.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-semibold text-[#9a55ff]">
                                    Call Session Diagnostics for Order {formatOrderDisplay(call.externalOrderId, call.orderId)}
                                  </span>
                                  {call.callSessionId && (
                                    <span className="text-[11px] font-mono text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded-md border border-outline-variant/20">
                                      Session: {call.callSessionId}
                                    </span>
                                  )}
                                  <span className="text-[11px] font-mono text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded-md border border-outline-variant/20">
                                    {(() => {
                                      const mf = call.flowId
                                        ? businessFlows.find((f) => String(f.id) === String(call.flowId))
                                        : null;
                                      return mf
                                        ? `${mf.name} (#${mf.id})`
                                        : call.flowId
                                          ? `Flow #${call.flowId}`
                                          : call.flowName || "Default Flow";
                                    })()}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      const rec = await api.calls.getRecording(call.id);
                                      if (!rec.available) {
                                        showToast(rec.message || "Audio recording feature is not available yet.", "info");
                                      } else {
                                        setPlayingCallId(call.id);
                                      }
                                    } catch {
                                      showToast("Audio recording feature is not available yet.", "info");
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full btn-gradient-primary text-white text-xs font-bold shadow-xs hover:shadow transition active:scale-95 cursor-pointer"
                                >
                                  <Play size={12} />
                                  <span>Play Recording</span>
                                </button>
                              </div>

                              {/* Detailed Call Verdict & Metrics */}
                              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                                <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20">
                                  <div className="text-[11px] font-medium text-on-surface-variant">Call Status</div>
                                  <div className="text-xs font-bold text-on-surface mt-0.5">
                                    {formatEventLabel(call.callStatus || call.outcome)}
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20">
                                  <div className="text-[11px] font-medium text-on-surface-variant">Customer Response</div>
                                  <div className="text-xs font-bold text-[#9a55ff] dark:text-[#da8cff] mt-0.5">
                                    {formatEventLabel(call.customerResponse || "none")}
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20">
                                  <div className="text-[11px] font-medium text-on-surface-variant">Key Sequence</div>
                                  <div className="text-xs font-bold text-on-surface mt-0.5 tabular-nums">
                                    {call.dtmfKey || "None"}
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20">
                                  <div className="text-[11px] font-medium text-on-surface-variant">Duration / Billsec</div>
                                  <div className="text-xs font-bold text-on-surface mt-0.5 tabular-nums">
                                    {call.durationSec}s / {call.billsec ?? 0}s
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20">
                                  <div className="text-[11px] font-medium text-on-surface-variant">Price (Cost)</div>
                                  <div className="text-xs font-bold text-on-surface mt-0.5 tabular-nums">
                                    ৳ {(call.costAmount ?? 0).toFixed(2)}
                                  </div>
                                </div>
                                <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20">
                                  <div className="text-[11px] font-medium text-on-surface-variant">Attempt</div>
                                  <div className="text-xs font-bold text-on-surface mt-0.5 tabular-nums">
                                    #{call.attemptNumber || 1}
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-2">
                                {(call.attempts && call.attempts.length > 0
                                  ? call.attempts
                                  : [
                                      {
                                        attemptNumber: call.attemptNumber || 1,
                                        startedAt: call.startedAt || call.createdAt,
                                        durationSec: call.durationSec || 0,
                                        costAmount: call.costAmount || 0,
                                        outcome: call.outcome,
                                      },
                                    ]
                                ).map((att, idx) => (
                                 <div
                                    key={idx}
                                    className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/20 text-xs sm:text-sm font-medium"
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <span className="w-6 h-6 rounded-full bg-gradient-primary text-white flex items-center justify-center font-bold text-xs shadow-xs">
                                        #{att.attemptNumber}
                                      </span>
                                      <span className="font-semibold text-on-surface">
                                        {formatBDT(att.startedAt)}
                                      </span>
                                      <span className="text-on-surface-variant/40">/</span>
                                      <span className="text-on-surface-variant">
                                        Duration: {att.durationSec}s
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-3">
                                      <span className="text-on-surface font-mono font-semibold">
                                        Cost: ৳ {(att.costAmount ?? 0).toFixed(2)}
                                      </span>
                                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                                        <span
                                          className={`w-2 h-2 rounded-full ${
                                            att.outcome === "CONFIRMED"
                                              ? "bg-emerald-500"
                                              : att.outcome === "CANCELLED"
                                              ? "bg-rose-500"
                                              : "bg-amber-500"
                                          }`}
                                          aria-hidden="true"
                                        />
                                        <span>{formatOutcomeLabel(att.outcome)}</span>
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paging Footer with Show All Button */}
        {(effectiveTotal > 7 || showAll) && (
          <div className="p-4 bg-surface-container-low/30 border-t border-outline-variant/20 flex items-center justify-between px-6 text-xs sm:text-sm">
            <span className="text-on-surface-variant font-medium">
              Showing {displayedCalls.length} of {effectiveTotal} calls recorded.
            </span>
            <button
              onClick={handleToggleShowAll}
              disabled={loadingMore}
              type="button"
              className="btn-gradient-primary px-5 py-2 rounded-full text-xs font-bold text-white shadow-xs hover:shadow active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loadingMore && <RefreshCw size={13} className="animate-spin" />}
              <span>
                {loadingMore
                  ? "Loading..."
                  : showAll
                  ? "Show Less"
                  : `Show All (${effectiveTotal} Calls)`}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
