"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useBusiness } from "@/context/BusinessContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { TrafficDonutChart } from "@/components/dashboard/TrafficDonutChart";
import { api, DashboardMetrics } from "@/services/api";
import {
  LayoutDashboard,
  PieChart,
  Wallet,
  RotateCw,
  Eye,
  ChevronDown,
  Search,
  Clock,
  AlertCircle,
  CreditCard,
  X,
  ArrowRight,
  Copy,
} from "lucide-react";

type TimeframeKey = "today" | "last_week" | "last_month" | "last_year" | "all_time";

interface TimeframeStats {
  label: string;
  confirmed: number;
  inQueue: number;
  noAnswer: number;
  cancelled: number;
  summaryText: string;
  donutSubtitle: string;
  queueBadge: string;
  queueFootnote: string;
}

const BUSINESS_TIMEFRAME_DATA: Record<string, Record<TimeframeKey, TimeframeStats>> = {
  "biz-1": {
    today: {
      label: "Today",
      confirmed: 18,
      inQueue: 3,
      noAnswer: 11,
      cancelled: 9,
      summaryText: "38 Total Calls Today — Peak at 18:00 (14 calls)",
      donutSubtitle: "Calls Today",
      queueBadge: "Active Queue",
      queueFootnote: "3 Pending calls in outbound queue",
    },
    last_week: {
      label: "Last Week",
      confirmed: 128,
      inQueue: 0,
      noAnswer: 76,
      cancelled: 65,
      summaryText: "269 Total Calls Past 7 Days — Peak Tuesday (52 calls)",
      donutSubtitle: "Past 7 Days",
      queueBadge: "Queue Cleared",
      queueFootnote: "All 269 calls processed & completed",
    },
    last_month: {
      label: "Last Month",
      confirmed: 560,
      inQueue: 0,
      noAnswer: 330,
      cancelled: 270,
      summaryText: "1,160 Total Calls Last 30 Days — Peak 1st-5th (240 calls)",
      donutSubtitle: "Last 30 Days",
      queueBadge: "Queue Cleared",
      queueFootnote: "All 1,160 calls processed & completed",
    },
    last_year: {
      label: "Last Year",
      confirmed: 6800,
      inQueue: 0,
      noAnswer: 4120,
      cancelled: 3200,
      summaryText: "14,120 Total Calls Past Year — Peak Eid Season (3,800 calls)",
      donutSubtitle: "Past 12 Months",
      queueBadge: "Queue Cleared",
      queueFootnote: "All 14,120 calls processed & completed",
    },
    all_time: {
      label: "All Time",
      confirmed: 14800,
      inQueue: 3,
      noAnswer: 8900,
      cancelled: 6870,
      summaryText: "30,570 Total Lifetime Calls — Balanced 48.4% Confirmation",
      donutSubtitle: "All Time Calls",
      queueBadge: "Live Backlog",
      queueFootnote: "3 Pending calls currently in outbound queue",
    },
  },
  "biz-2": {
    today: {
      label: "Today",
      confirmed: 12,
      inQueue: 1,
      noAnswer: 7,
      cancelled: 5,
      summaryText: "24 Total Calls Today — Peak at 19:30 (8 calls)",
      donutSubtitle: "Calls Today",
      queueBadge: "Active Queue",
      queueFootnote: "1 Pending call in outbound queue",
    },
    last_week: {
      label: "Last Week",
      confirmed: 82,
      inQueue: 0,
      noAnswer: 48,
      cancelled: 36,
      summaryText: "166 Total Calls Past 7 Days — Peak Friday (38 calls)",
      donutSubtitle: "Past 7 Days",
      queueBadge: "Queue Cleared",
      queueFootnote: "All 166 calls processed & completed",
    },
    last_month: {
      label: "Last Month",
      confirmed: 365,
      inQueue: 0,
      noAnswer: 215,
      cancelled: 160,
      summaryText: "740 Total Calls Last 30 Days — Peak Weekend Evenings",
      donutSubtitle: "Last 30 Days",
      queueBadge: "Queue Cleared",
      queueFootnote: "All 740 calls processed & completed",
    },
    last_year: {
      label: "Last Year",
      confirmed: 4450,
      inQueue: 0,
      noAnswer: 2650,
      cancelled: 2000,
      summaryText: "9,100 Total Calls Past Year — Peak Festive Discounts",
      donutSubtitle: "Past 12 Months",
      queueBadge: "Queue Cleared",
      queueFootnote: "All 9,100 calls processed & completed",
    },
    all_time: {
      label: "All Time",
      confirmed: 8400,
      inQueue: 1,
      noAnswer: 4900,
      cancelled: 3700,
      summaryText: "17,000 Total Lifetime Calls — Balanced 49.4% Confirmation",
      donutSubtitle: "All Time Calls",
      queueBadge: "Live Backlog",
      queueFootnote: "1 Pending call currently in outbound queue",
    },
  },
};

function formatOutcome(outcome: string) {
  switch (outcome) {
    case "CONFIRMED":
      return { label: "Confirmed", dot: "bg-emerald-500" };
    case "CANCELLED":
      return { label: "Cancelled", dot: "bg-rose-500" };
    case "NO_ANSWER":
      return { label: "No Answer", dot: "bg-amber-500" };
    case "BUSY":
      return { label: "Busy", dot: "bg-amber-500" };
    case "RETRY_QUEUED":
      return { label: "Retry Queued", dot: "bg-amber-500" };
    default:
      return {
        label: outcome
          .toLowerCase()
          .replace(/_/g, " ")
          .replace(/\b\w/g, (ch) => ch.toUpperCase()),
        dot: "bg-gray-400",
      };
  }
}

export default function DashboardPage() {
  const { accountBalance, activeBusiness, businesses, calls, retryCall, showToast } = useBusiness();
  const [search, setSearch] = useState("");
  const [rechargeModalOpen, setRechargeModalOpen] = useState(false);
  const [callToRetry, setCallToRetry] = useState<(typeof calls)[0] | null>(null);
  const [showChartOnMobile, setShowChartOnMobile] = useState(false);

  React.useEffect(() => {
    const handleBlur = () => {
      setRechargeModalOpen(false);
      setCallToRetry(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setRechargeModalOpen(false);
        setCallToRetry(null);
      }
    };
    window.addEventListener("blur", handleBlur);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const [timeframe, setTimeframe] = useState<TimeframeKey>("today");
  const [liveMetrics, setLiveMetrics] = useState<DashboardMetrics | null>(null);

  useEffect(() => {
    let active = true;
    api.dashboard
      .getMetrics(timeframe)
      .then((data) => {
        if (active && data) setLiveMetrics(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [timeframe, activeBusiness.id]);

  const [activeAlert, setActiveAlert] = useState<{
    id: string;
    severity: "critical" | "warning";
    title: string;
    message: string;
    actionText?: string;
    onAction?: () => void;
  } | null>(null);

  const currentBizStats = BUSINESS_TIMEFRAME_DATA[activeBusiness.id] || BUSINESS_TIMEFRAME_DATA["biz-1"];
  const fallbackStats = currentBizStats[timeframe];
  const tfData = liveMetrics?.timeframes?.[timeframe];
  const currentStats = tfData
    ? {
        ...fallbackStats,
        confirmed: tfData.confirmed,
        noAnswer: tfData.noAnswer,
        cancelled: tfData.cancelled,
        inQueue: tfData.inQueue,
        summaryText: tfData.summaryText || fallbackStats.summaryText,
        queueBadge: tfData.queueBadge || fallbackStats.queueBadge,
        queueFootnote: tfData.queueFootnote || fallbackStats.queueFootnote,
      }
    : liveMetrics?.outcomesDonut
    ? {
        ...fallbackStats,
        confirmed: liveMetrics.outcomesDonut.confirmed,
        noAnswer: liveMetrics.outcomesDonut.noAnswer,
        cancelled: liveMetrics.outcomesDonut.cancelled,
        inQueue: liveMetrics.outcomesDonut.inQueue,
      }
    : fallbackStats;

  const totalCompletedOrders = currentStats.confirmed + currentStats.noAnswer + currentStats.cancelled;
  const queuedCallsCount = currentStats.inQueue;
  const totalCallsWithQueue = totalCompletedOrders + queuedCallsCount;

  const confirmedPercent = totalCallsWithQueue > 0 ? (currentStats.confirmed / totalCallsWithQueue) * 100 : 0;
  const noAnswerPercent = totalCallsWithQueue > 0 ? (currentStats.noAnswer / totalCallsWithQueue) * 100 : 0;
  const cancelledPercent = totalCallsWithQueue > 0 ? (currentStats.cancelled / totalCallsWithQueue) * 100 : 0;
  const inQueuePercent = totalCallsWithQueue > 0 ? (queuedCallsCount / totalCallsWithQueue) * 100 : 0;

  const walletCapAmount = 1000.0;
  const currentWalletBalance = accountBalance;
  const usedWalletAmount = Math.max(0, walletCapAmount - currentWalletBalance);
  const walletAvailPercent = Math.min(100, Math.max(0, (currentWalletBalance / walletCapAmount) * 100));
  const averageDailySpend = 14.25;
  const estimatedDaysRemaining = (currentWalletBalance / averageDailySpend).toFixed(1);

  const filteredCalls = calls.filter(
    (c) =>
      c.orderId.includes(search) ||
      c.customerName.toLowerCase().includes(search.toLowerCase()) ||
      c.normalizedPhone.includes(search)
  );

  const displayedCalls = filteredCalls.slice(0, 5);

  return (
    <div className="flex flex-col w-full max-w-full min-w-0 space-y-6 pb-16 overflow-x-clip">
      {/* Simple Page Header with Icon */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/25">
            <LayoutDashboard size={22} />
          </span>
          Dashboard
        </h1>

        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-sm text-on-surface-variant font-medium bg-white dark:bg-[#18181b] px-3.5 py-1.5 rounded-full border border-outline-variant/30 dark:border-zinc-800 shadow-2xs">
            Business: <strong className="text-on-surface font-bold">{activeBusiness.name}</strong>
          </span>
        </div>
      </div>

      {activeAlert && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between gap-3 shadow-sm border ${
            activeAlert.severity === "critical"
              ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
              : "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
          }`}
        >
          <div className="flex items-center gap-3">
            <AlertCircle size={20} className="shrink-0" />
            <div>
              <p className="font-bold text-sm">{activeAlert.title}</p>
              <p className="text-xs opacity-90">{activeAlert.message}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeAlert.actionText && (
              <button
                type="button"
                onClick={activeAlert.onAction}
                className="px-3 py-1 rounded-full text-xs font-bold bg-white text-gray-900 shadow-xs hover:shadow transition cursor-pointer"
              >
                {activeAlert.actionText}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveAlert(null)}
              className="p-1 rounded-lg hover:bg-black/10 transition cursor-pointer"
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Call Statistics + Account Balance (Account Balance +10% wider) */}
      <section className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] gap-6 items-stretch w-full min-w-0">
        <div className="bg-white dark:bg-[#121215] rounded-2xl p-3.5 sm:p-5 shadow-sm border border-outline-variant/30 dark:border-zinc-800/80 flex flex-col justify-between transition-all w-full min-w-0 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-outline-variant/20 w-full min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-purple-500/10 text-[#9a55ff] border border-purple-500/20 flex items-center justify-center shrink-0">
                <PieChart size={18} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-base sm:text-lg font-bold text-on-surface tracking-tight truncate">
                  Call Statistics
                </span>
                <span className="text-xs text-on-surface-variant font-medium truncate">
                  {currentStats.summaryText}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative inline-block">
                <select
                  aria-label="Filter call statistics by timeframe"
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value as TimeframeKey)}
                  className="appearance-none pl-3 pr-7 py-1.5 rounded-full bg-surface-container-low text-on-surface text-xs sm:text-sm font-bold border border-outline-variant/30 shadow-2xs hover:shadow focus:ring-2 focus:ring-[#9a55ff]/20 focus:outline-none transition-all cursor-pointer"
                >
                  <option value="today">Today</option>
                  <option value="last_week">Last Week</option>
                  <option value="last_month">Last Month</option>
                  <option value="last_year">Last Year</option>
                  <option value="all_time">All Time</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-on-surface-variant">
                  <ChevronDown size={13} />
                </div>
              </div>

              <span className="px-2.5 sm:px-3 py-1 rounded-full bg-[#07cdae] text-xs font-semibold text-white shadow-xs shrink-0 tabular-nums">
                {confirmedPercent.toFixed(1)}% Confirmed
              </span>
            </div>
          </div>

          <div className="flex flex-col md:grid md:grid-cols-12 gap-4 items-center py-2 sm:py-3 transition-all duration-300 w-full min-w-0">
            <div
              className={`md:col-span-5 md:order-1 order-3 flex-col items-center justify-center transition-all duration-300 w-full min-w-0 ${
                showChartOnMobile
                  ? "flex pt-4 mt-1 border-t border-outline-variant/20 md:border-t-0 md:pt-0 md:mt-0"
                  : "hidden md:flex"
              }`}
            >
              <TrafficDonutChart
                confirmed={currentStats.confirmed}
                noAnswer={currentStats.noAnswer}
                cancelled={currentStats.cancelled}
                inQueue={queuedCallsCount}
                confirmedPercent={confirmedPercent}
                noAnswerPercent={noAnswerPercent}
                cancelledPercent={cancelledPercent}
                inQueuePercent={inQueuePercent}
                totalOrders={totalCompletedOrders}
                timeframeLabel={currentStats.label}
              />
            </div>

            {/* Kept: Simple Confirm, No Answer, Cancelled, In Queue Cards */}
            <div className="w-full md:col-span-7 md:order-2 order-1 col-span-12 flex flex-col justify-center h-full min-w-0">
              <div className="grid grid-cols-2 gap-3 w-full min-w-0">
                <div className="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface-variant truncate">
                      Confirmed
                    </span>
                    <span className="text-xs font-bold text-emerald-500 tabular-nums">
                      {confirmedPercent.toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-2xl font-bold text-on-surface tabular-nums">
                    {currentStats.confirmed.toLocaleString()}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface-variant truncate">
                      No Answer
                    </span>
                    <span className="text-xs font-bold text-amber-500 tabular-nums">
                      {noAnswerPercent.toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-2xl font-bold text-on-surface tabular-nums">
                    {currentStats.noAnswer.toLocaleString()}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface-variant truncate">
                      Cancelled
                    </span>
                    <span className="text-xs font-bold text-rose-500 tabular-nums">
                      {cancelledPercent.toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-2xl font-bold text-on-surface tabular-nums">
                    {currentStats.cancelled.toLocaleString()}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-surface-container-low flex flex-col justify-between gap-2 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface-variant truncate">
                      In Queue
                    </span>
                    <span className="text-xs font-bold text-[#9a55ff] tabular-nums">
                      {inQueuePercent.toFixed(1)}%
                    </span>
                  </div>
                  <span className="text-2xl font-bold text-on-surface tabular-nums">
                    {queuedCallsCount.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="md:hidden flex justify-center pt-2.5">
                <button
                  type="button"
                  onClick={() => setShowChartOnMobile(!showChartOnMobile)}
                  className="p-1 bg-transparent border-0 shadow-none text-on-surface transition-transform duration-200 cursor-pointer focus:outline-none"
                  aria-label={showChartOnMobile ? "Collapse chart breakdown" : "Expand chart breakdown"}
                >
                  <ChevronDown
                    size={22}
                    className={`transition-transform duration-300 ${
                      showChartOnMobile ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#121215] rounded-2xl p-4 sm:p-5 shadow-sm border border-outline-variant/30 dark:border-zinc-800/80 flex flex-col justify-between gap-3.5 transition-all w-full min-w-0">
          <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant/20">
            <div>
              <span className="text-xs sm:text-sm text-on-surface font-semibold block">
                Account Balance
              </span>
              <span className="text-[11px] text-on-surface-variant font-medium">
                Shared across businesses
              </span>
            </div>
            <div className="p-2 rounded-xl bg-purple-500/10 text-[#9a55ff] border border-purple-500/20 flex items-center justify-center shadow-2xs">
              <Wallet size={18} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <div
                className={`text-2xl sm:text-3xl font-black tracking-tight leading-none tabular-nums ${
                  currentWalletBalance <= 100
                    ? "text-rose-500 dark:text-rose-400"
                    : "text-on-surface"
                }`}
              >
                ৳ {currentWalletBalance.toFixed(2)}{" "}
                <span className="text-xs font-bold text-on-surface-variant">
                  BDT
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-[#9a55ff] bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full shadow-2xs tabular-nums">
                {walletAvailPercent.toFixed(1)}%
              </span>
            </div>

            <div className="pt-0.5">
              <div className="w-full h-2.5 rounded-full bg-surface-container-low overflow-hidden p-0.5 border border-outline-variant/30 flex shadow-inner">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out bg-gradient-warning"
                  style={{ width: `${walletAvailPercent.toFixed(1)}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[11px] font-mono text-on-surface-variant mt-1.5 font-medium tabular-nums">
                <span>Used: ৳ {usedWalletAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl bg-surface-container-low/70 border border-outline-variant/30 dark:border-zinc-800/80 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant font-medium flex items-center gap-1.5 text-[11px]">
                <Clock size={12} className="text-[#9a55ff]" />
                <span>Runway:</span>
              </span>
              <span className="font-mono font-bold text-on-surface text-xs tabular-nums">
                ~{estimatedDaysRemaining} Days (৳ {averageDailySpend}/day)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant font-medium flex items-center gap-1.5 text-[11px]">
                <CreditCard size={12} className="text-[#9a55ff]" />
                <span>Businesses:</span>
              </span>
              <span className="font-mono font-bold text-on-surface text-xs tabular-nums">
                {businesses.length}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-outline-variant/15 text-[10px] text-on-surface-variant">
              <span>Low Balance Alert:</span>
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                Under ৳ 100.00
              </span>
            </div>
          </div>

          <button
            onClick={() => setRechargeModalOpen(true)}
            className="w-full btn-gradient-warning text-gray-950 font-extrabold px-4 py-2.5 rounded-full text-xs sm:text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            type="button"
          >
            <CreditCard size={16} className="text-gray-950" />
            <span className="text-gray-950">Top Up Balance</span>
          </button>
        </div>
      </section>

      {/* Recent Calls Table */}
      <section className="bg-white dark:bg-[#121215] w-full min-w-0 max-w-full rounded-2xl shadow-sm border border-outline-variant/30 dark:border-zinc-800/80 overflow-hidden transition-all">
        <div className="p-5 border-b border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-lg sm:text-xl text-on-surface font-bold tracking-tight">
            Recent Calls
          </h3>

          <div className="relative w-full sm:w-72">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-container-low text-on-surface placeholder:text-on-surface-variant/70 pl-10 pr-4 py-2 rounded-full border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff] text-xs sm:text-sm font-medium transition-all shadow-2xs"
              placeholder="Search by Order ID or Phone..."
              type="text"
            />
          </div>
        </div>

        <div className="overflow-x-auto w-full max-w-full min-w-0">
          <table className="w-full text-left border-collapse" style={{ minWidth: "750px" }}>
            <thead>
              <tr className="bg-surface-container-low/70 border-b border-outline-variant/20">
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold">
                  Order ID
                </th>
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold">
                  Customer Name
                </th>
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold">
                  Phone
                </th>
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold">
                  DTMF Key
                </th>
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold">
                  Duration
                </th>
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold">
                  Cost
                </th>
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold">
                  Outcome Status
                </th>
                <th className="py-3 px-5 text-xs text-on-surface-variant font-semibold text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm">
              {displayedCalls.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-on-surface-variant text-sm font-medium">
                    No calls found matching &ldquo;{search}&rdquo;.
                  </td>
                </tr>
              ) : (
                displayedCalls.map((call) => {
                  const status = formatOutcome(call.outcome);
                  return (
                    <tr key={call.id} className="hover:bg-purple-500/[0.04] transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-sm sm:text-base text-[#9a55ff] dark:text-[#da8cff]">
                          #{call.orderId}
                        </div>
                        <div className="text-xs text-on-surface-variant font-medium">
                          {call.orderAmount}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-sm text-on-surface font-semibold">
                        {call.customerName}
                      </td>

                      <td className="py-3.5 px-5 font-mono text-sm font-bold text-on-surface">
                        {call.normalizedPhone}
                      </td>

                      <td className="py-3.5 px-5">
                        {call.dtmfKey ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface font-mono font-bold text-xs border border-outline-variant/30 shadow-2xs">
                            <span>Key {call.dtmfKey}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-on-surface-variant font-mono">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-5 font-mono text-sm text-on-surface-variant font-semibold">
                        {call.durationSec > 0 ? `${call.durationSec}s` : "0s"}
                      </td>

                      <td className="py-3.5 px-5 font-mono text-sm font-bold text-on-surface">
                        ৳ {call.costAmount ? call.costAmount.toFixed(2) : "0.00"}
                      </td>

                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center gap-1.5 font-bold text-xs sm:text-sm text-on-surface select-none">
                          <span className={`w-2 h-2 rounded-full ${status.dot}`} aria-hidden="true" />
                          <span>{status.label}</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        {call.canRetry ? (
                          <button
                            onClick={() => setCallToRetry(call)}
                            className="w-[84px] h-[30px] rounded-full btn-gradient-warning text-white shadow-xs hover:shadow active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
                            type="button"
                            title="Retry Call"
                            aria-label="Retry Call"
                          >
                            <RotateCw size={13} />
                            <span>Retry</span>
                          </button>
                        ) : (
                          <Link
                            href="/call-history"
                            className="w-[84px] h-[30px] rounded-full btn-gradient-primary text-white shadow-xs hover:shadow active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
                            title="View Details"
                          >
                            <Eye size={13} />
                            <span>View</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 bg-surface-container-low/30 border-t border-outline-variant/20 flex flex-wrap items-center justify-between text-on-surface-variant text-xs sm:text-sm gap-2 font-medium">
          <span>
            Showing recent {displayedCalls.length} of {filteredCalls.length} calls recorded.
          </span>
          <Link
            href="/call-history"
            className="px-4 py-1.5 rounded-full btn-gradient-primary text-white font-bold text-xs shadow-xs hover:shadow transition active:scale-95 cursor-pointer inline-flex items-center gap-1.5"
          >
            <span>Show More ({filteredCalls.length} Total)</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      {rechargeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRechargeModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="w-full max-w-md bg-white dark:bg-[#18181b] rounded-2xl shadow-2xl border border-outline-variant/30 dark:border-zinc-800 p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-[#9a55ff] flex items-center justify-center font-bold">
                  ৳
                </div>
                <h3 className="text-lg font-bold text-on-surface">
                  Top Up Balance
                </h3>
              </div>
              <button
                onClick={() => setRechargeModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition cursor-pointer"
                aria-label="Close"
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-on-surface-variant leading-relaxed">
              Wallet balances are managed by your administrator. Contact support to add credits.
            </p>

            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-container-low border border-outline-variant/30">
              <code className="font-mono text-sm font-bold text-on-surface">
                admin@dialyra.com
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText("admin@dialyra.com");
                  showToast("Email copied", "success");
                }}
                className="px-3.5 py-1.5 rounded-full btn-gradient-primary text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy size={13} />
                <span>Copy</span>
              </button>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setRechargeModalOpen(false)}
                className="px-4 py-2 rounded-full border border-outline-variant/30 text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!callToRetry}
        onClose={() => setCallToRetry(null)}
        onConfirm={() => {
          if (callToRetry) {
            retryCall(callToRetry.orderId);
            setCallToRetry(null);
          }
        }}
        title="Retry Call"
        description={`Trigger an immediate outbound call for Order #${callToRetry?.orderId} to ${callToRetry?.customerName} (${callToRetry?.normalizedPhone})?`}
        confirmText="Retry Now"
        variant="warning"
        icon="history"
      />
    </div>
  );
}
