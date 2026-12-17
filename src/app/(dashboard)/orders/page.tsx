"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api, AgentItem, OrderItem } from "@/services/api";
import {
  ShoppingBag,
  Search,
  RefreshCw,
  PhoneCall,
  PhoneOff,
  PhoneMissed,
  AlertCircle,
  RotateCw,
  XCircle,
  Loader2,
  ChevronDown,
  Headphones,
  X,
  CheckCircle2,
  ArrowRightCircle,
  Hand,
  Clock,
  User,
} from "lucide-react";

const STATUS_META: Record<string, { label: string; dotClass: string }> = {
  no_auto_call: { label: "No Auto Call", dotClass: "bg-sky-500" },
  pending: { label: "Pending", dotClass: "bg-slate-400" },
  queued: { label: "Queued", dotClass: "bg-amber-500" },
  calling: { label: "Calling", dotClass: "bg-emerald-500 animate-pulse" },
  retry_scheduled: { label: "Retry Scheduled", dotClass: "bg-amber-500" },
  confirmed: { label: "Confirmed", dotClass: "bg-emerald-500" },
  cancelled: { label: "Cancelled", dotClass: "bg-rose-500" },
  transferred: { label: "Transferred to Agent", dotClass: "bg-sky-500" },
  no_answer: { label: "No Answer", dotClass: "bg-amber-500" },
  hangup: { label: "Hung Up", dotClass: "bg-amber-500" },
  busy: { label: "Busy", dotClass: "bg-amber-500" },
  failed: { label: "Failed", dotClass: "bg-rose-500" },
  dnc: { label: "DNC Blocked", dotClass: "bg-rose-600" },
  call_suppressed: { label: "Call Suppressed", dotClass: "bg-orange-500" },
  deleted: { label: "Deleted", dotClass: "bg-zinc-400" },
};

function getExternalStatusMeta(extStatus?: string | null) {
  if (!extStatus) return null;
  const key = String(extStatus).toLowerCase().trim();
  let dotClass = "bg-slate-400";
  if (["processing", "completed", "confirm", "confirmed"].some((s) => key.includes(s))) {
    dotClass = "bg-emerald-500";
  } else if (["cancelled", "canceled", "failed", "refunded", "trash"].some((s) => key.includes(s))) {
    dotClass = "bg-rose-500";
  } else if (["pending", "on-hold", "hold"].some((s) => key.includes(s))) {
    dotClass = "bg-amber-500";
  }
  return {
    label: key.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    dotClass,
  };
}

function getStatusMeta(status: string) {
  const key = String(status || "pending").toLowerCase();
  if (STATUS_META[key]) return STATUS_META[key];
  return {
    label: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    dotClass: "bg-amber-500",
  };
}

function renderCallStatusIcon(status: string, label: string) {
  const s = String(status || "pending").toLowerCase();
  const title = `Dialyra Call Status: ${label}`;
  let icon: React.ReactNode;
  if (s === "confirmed") {
    icon = <CheckCircle2 size={17} strokeWidth={2.3} className="text-emerald-500" />;
  } else if (s === "cancelled") {
    icon = <XCircle size={17} strokeWidth={2.3} className="text-rose-500" />;
  } else if (s === "queued") {
    icon = <ArrowRightCircle size={17} strokeWidth={2.3} className="text-amber-500" />;
  } else if (s === "retry_scheduled" || s === "busy") {
    icon = <RotateCw size={17} strokeWidth={2.3} className="text-amber-500" />;
  } else if (s === "no_answer") {
    icon = <PhoneMissed size={17} strokeWidth={2.3} className="text-amber-500" />;
  } else if (s === "hangup") {
    icon = <PhoneOff size={17} strokeWidth={2.3} className="text-rose-500" />;
  } else if (s === "failed") {
    icon = <AlertCircle size={17} strokeWidth={2.3} className="text-rose-500" />;
  } else if (s === "calling") {
    icon = <PhoneCall size={17} strokeWidth={2.3} className="text-emerald-500 animate-pulse" />;
  } else if (s === "dnc") {
    icon = <PhoneOff size={17} strokeWidth={2.3} className="text-sky-500" />;
  } else if (s === "no_auto_call") {
    icon = <Hand size={17} strokeWidth={2.3} className="text-sky-500" />;
  } else if (s === "call_suppressed") {
    icon = <Hand size={17} strokeWidth={2.3} className="text-rose-500" />;
  } else if (s === "transferred") {
    icon = <User size={17} strokeWidth={2.3} className="text-sky-500" />;
  } else {
    icon = <Clock size={17} strokeWidth={2.3} className="text-slate-400" />;
  }
  return (
    <span className="group/status relative inline-flex items-center justify-center shrink-0 cursor-help">
      {icon}
      <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-zinc-800 text-white text-[11px] font-semibold whitespace-nowrap shadow-lg opacity-0 scale-95 group-hover/status:opacity-100 group-hover/status:scale-100 transition-all duration-150 z-50">
        {title}
        <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-zinc-900 dark:border-t-zinc-800" />
      </span>
    </span>
  );
}

export default function OrdersPage() {
  const { activeBusiness, businessFlows, defaultFlow, showToast, refreshWorkspace } = useBusiness();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);
  const [updatingFlowId, setUpdatingFlowId] = useState<string | null>(null);
  const [updatingExtStatusId, setUpdatingExtStatusId] = useState<string | null>(null);
  const [statusFilterOpen, setStatusFilterOpen] = useState(false);
  const [externalStatuses, setExternalStatuses] = useState<Array<{ key: string; label: string }>>([]);

  // Call via Agent modal state
  const [agentCallOrder, setAgentCallOrder] = useState<OrderItem | null>(null);
  const [agentExtOptions, setAgentExtOptions] = useState<
    Array<{ key: string; agentName: string; extension: string; isPrimary: boolean }>
  >([]);
  const [selectedAgentExt, setSelectedAgentExt] = useState<string>("");
  const [loadingAgentModal, setLoadingAgentModal] = useState(false);
  const [originatingAgentCall, setOriginatingAgentCall] = useState(false);

  const openAgentCallModal = async (order: OrderItem) => {
    setAgentCallOrder(order);
    setLoadingAgentModal(true);
    try {
      const agents = await api.agents.list().catch(() => []);
      const options: Array<{ key: string; agentName: string; extension: string; isPrimary: boolean }> = [];
      for (const ag of agents) {
        const activeExts = Array.isArray(ag.extensions)
          ? ag.extensions.filter((ex) => ex && ex.is_active !== false && String(ex.extension || "").trim())
          : [];
        if (activeExts.length > 0) {
          for (const ex of activeExts) {
            const extStr = String(ex.extension || "").trim();
            options.push({
              key: `${ag.id}-${extStr}`,
              agentName: ag.name,
              extension: extStr,
              isPrimary: Boolean(ex.is_primary),
            });
          }
        } else if (String(ag.sip_extension || "").trim()) {
          const extStr = String(ag.sip_extension).trim();
          options.push({
            key: `${ag.id}-${extStr}`,
            agentName: ag.name,
            extension: extStr,
            isPrimary: true,
          });
        }
      }
      setAgentExtOptions(options);
      setSelectedAgentExt(options[0]?.extension || "");
    } finally {
      setLoadingAgentModal(false);
    }
  };

  const handleOriginateAgentCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentCallOrder) return;
    if (!selectedAgentExt) {
      showToast("Please select an agent with a valid SIP extension.", "warning");
      return;
    }
    if (!agentCallOrder.customerPhone) {
      showToast("This order has no customer phone number.", "error");
      return;
    }
    setOriginatingAgentCall(true);
    try {
      await api.agents.originateCall({
        order_id: Number(agentCallOrder.id) || undefined,
        from_extension: selectedAgentExt,
        to: agentCallOrder.customerPhone,
        to_type: "external_number",
        timeout_seconds: 30,
      });
      showToast(
        `Agent call initiated from Ext #${selectedAgentExt} to ${agentCallOrder.customerPhone}`,
        "success"
      );
      setAgentCallOrder(null);
    } catch (err: any) {
      showToast(err?.message || "Failed to originate agent call", "error");
    } finally {
      setOriginatingAgentCall(false);
    }
  };

  const loadOrders = useCallback(
    (expandAll = showAll) => {
      setIsLoading(true);
      const reqPromise = expandAll
        ? api.orders.listAll({ status: statusFilter, search })
        : api.orders.list({ limit: 7, status: statusFilter, search });

      reqPromise
        .then((res) => {
          setOrders(res.data || []);
          setTotalOrders(Number(res.total ?? (res.data || []).length));
        })
        .catch((err: any) => {
          showToast(err?.message || "Failed to load orders.", "error");
        })
        .finally(() => setIsLoading(false));
    },
    [showAll, statusFilter, search, showToast]
  );

  useEffect(() => {
    setShowAll(false);
    api.settings
      .get()
      .then((res: any) => {
        const statusMap = res?.order_status_actions || {};
        setExternalStatuses(
          Object.entries(statusMap).map(([key, val]: [string, any]) => ({
            key,
            label: String(val?.label || key),
          }))
        );
      })
      .catch(() => setExternalStatuses([]));
  }, [activeBusiness.id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOrders(showAll);
    }, search.trim() ? 250 : 0);
    return () => clearTimeout(timer);
  }, [activeBusiness.id, loadOrders, showAll, search, statusFilter]);

  const handleToggleShowAll = async () => {
    if (showAll) {
      setShowAll(false);
      return;
    }
    setLoadingMore(true);
    try {
      const res = await api.orders.listAll({ status: statusFilter, search });
      setOrders(res.data || []);
      setTotalOrders(Number(res.total ?? (res.data || []).length));
      setShowAll(true);
    } catch (err: any) {
      showToast(err?.message || "Failed to load all orders.", "error");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleFlowChange = async (order: OrderItem, nextFlowId: string) => {
    if (!nextFlowId || nextFlowId === order.resolvedFlowId) return;
    setUpdatingFlowId(order.id);
    try {
      await api.orders.updateFlow(order.id, nextFlowId);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, resolvedFlowId: nextFlowId } : o))
      );
      const matched = businessFlows.find((f) => String(f.id) === String(nextFlowId));
      showToast(
        `Updated flow for Order #${order.externalOrderId} to "${matched?.name || `Flow #${nextFlowId}`}"`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to update order flow.", "error");
    } finally {
      setUpdatingFlowId(null);
    }
  };

  const handleExternalStatusChange = async (order: OrderItem, nextStatus: string) => {
    if (!nextStatus || nextStatus === order.externalOrderStatus) return;
    setUpdatingExtStatusId(order.id);
    try {
      await api.orders.updateExternalStatus(order.id, nextStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id ? { ...o, externalOrderStatus: nextStatus } : o
        )
      );
      showToast(
        `Updated store status for Order #${order.externalOrderId} to ${nextStatus}`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to update store status", "error");
    } finally {
      setUpdatingExtStatusId(null);
    }
  };

  const handleCallOrder = async (order: OrderItem) => {
    setActionOrderId(order.id);
    try {
      await api.orders.call(order.id);
      showToast(`Order #${order.externalOrderId} moved to Call Queue`, "success");
      loadOrders();
      refreshWorkspace();
    } catch (err: any) {
      showToast(err?.message || "Failed to queue manual call.", "error");
    } finally {
      setActionOrderId(null);
    }
  };

  const handleRetryOrder = async (order: OrderItem) => {
    setActionOrderId(order.id);
    try {
      await api.orders.retry(order.id);
      showToast(`Retry queued for Order #${order.externalOrderId}`, "success");
      loadOrders();
      refreshWorkspace();
    } catch (err: any) {
      showToast(err?.message || "Failed to retry order call.", "error");
    } finally {
      setActionOrderId(null);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.externalOrderId.toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q) ||
      o.deliveryAddress.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "all" || o.callStatus.toLowerCase() === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const displayedOrders = showAll ? filteredOrders : filteredOrders.slice(0, 7);

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <ShoppingBag size={20} />
          </span>
          Orders
        </h1>

        <button
          onClick={() => loadOrders(showAll)}
          type="button"
          className="px-4 py-2 rounded-full bg-white dark:bg-[#121215] border border-outline-variant/30 dark:border-zinc-800 text-on-surface hover:bg-surface-container text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-all active:scale-95 cursor-pointer"
          aria-label="Refresh orders"
        >
          <RefreshCw size={15} className={`text-[#9a55ff] ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#121215] p-3.5 rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, customer, phone, or address..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-[#9a55ff]"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setStatusFilterOpen((prev) => !prev)}
            className="inline-flex items-center justify-between gap-2.5 min-w-[185px] pl-3.5 pr-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface hover:border-[#9a55ff] focus:outline-none focus:border-[#9a55ff] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {statusFilter !== "all" && renderCallStatusIcon(statusFilter, getStatusMeta(statusFilter).label)}
              <span>
                {statusFilter === "all" ? "All Statuses" : getStatusMeta(statusFilter).label}
              </span>
            </span>
            <ChevronDown size={14} className="text-on-surface-variant shrink-0" />
          </button>

          {statusFilterOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setStatusFilterOpen(false)}
              />
              <div className="absolute right-0 mt-1.5 w-56 z-40 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800 shadow-lg py-1.5 text-xs sm:text-sm">
                {[
                  { value: "all", label: "All Statuses" },
                  { value: "no_auto_call", label: "No Auto Call" },
                  { value: "queued", label: "Queued" },
                  { value: "calling", label: "Calling" },
                  { value: "no_answer", label: "No Answer" },
                  { value: "hangup", label: "Hung Up" },
                  { value: "retry_scheduled", label: "Retry Scheduled" },
                  { value: "confirmed", label: "Confirmed" },
                  { value: "cancelled", label: "Cancelled" },
                  { value: "transferred", label: "Transferred to Agent" },
                  { value: "failed", label: "Failed" },
                  { value: "dnc", label: "DNC Blocked" },
                  { value: "call_suppressed", label: "Call Suppressed" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStatusFilter(opt.value);
                      setStatusFilterOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-left font-semibold transition-colors cursor-pointer ${
                      statusFilter === opt.value
                        ? "bg-purple-500/10 text-[#9a55ff]"
                        : "text-on-surface hover:bg-surface-container-low"
                    }`}
                  >
                    {opt.value !== "all" ? (
                      renderCallStatusIcon(opt.value, opt.label)
                    ) : (
                      <span className="w-[17px]" />
                    )}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Orders Table Card */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "960px" }}>
            <thead>
              <tr className="bg-surface-container-low/70 border-b border-outline-variant/20 text-on-surface-variant text-xs font-semibold">
                <th className="py-3.5 px-5">Order ID</th>
                <th className="py-3.5 px-5">Customer Name</th>
                <th className="py-3.5 px-5">Phone</th>
                <th className="py-3.5 px-5">Address</th>
                <th className="py-3.5 px-5">Flow</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {isLoading && orders.length === 0 ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td className="py-4 px-5"><div className="h-4 w-20 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-32 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-24 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-16 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-28 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-24 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5 text-right"><div className="h-4 w-8 rounded bg-surface-container-low ml-auto" /></td>
                  </tr>
                ))
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-on-surface-variant font-medium">
                    No orders found.
                  </td>
                </tr>
              ) : (
                displayedOrders.map((order) => {
                  const statusLower = order.callStatus.toLowerCase();
                  const statusMeta = getStatusMeta(statusLower);
                  const isManualCallable = statusLower === "no_auto_call" || statusLower === "pending" || statusLower === "call_suppressed";
                  const isRetryable =
                    statusLower === "no_answer" ||
                    statusLower === "hangup" ||
                    statusLower === "busy" ||
                    statusLower === "failed" ||
                    statusLower === "retry_scheduled";
                  const canChangeFlow = !["queued", "calling", "engaged", "confirmed", "cancelled", "transferred"].includes(statusLower);
                  const matchedFlow = businessFlows.find(
                    (f) => String(f.id) === String(order.resolvedFlowId)
                  );

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-purple-500/[0.03] transition-colors"
                    >
                      <td className="py-4 px-5">
                        <div className="font-bold text-sm sm:text-base text-[#9a55ff] dark:text-[#da8cff] tabular-nums">
                          #{order.externalOrderId}
                        </div>
                        <div className="text-xs text-on-surface-variant font-medium">
                          {order.orderTotal}
                        </div>
                      </td>

                      <td className="py-4 px-5 font-semibold text-on-surface">
                        {order.customerName}
                      </td>

                      <td className="py-4 px-5 font-mono text-xs sm:text-sm font-semibold text-on-surface tabular-nums">
                        {order.customerPhone}
                      </td>

                      <td className="py-4 px-5 text-xs sm:text-sm text-on-surface-variant max-w-[220px] truncate" title={order.deliveryAddress}>
                        {order.deliveryAddress || "—"}
                      </td>

                      <td className="py-4 px-5">
                        {canChangeFlow ? (
                          <div className="relative inline-block min-w-[180px]">
                            <select
                              value={order.resolvedFlowId || ""}
                              disabled={updatingFlowId === order.id}
                              onChange={(e) => handleFlowChange(order, e.target.value)}
                              className="w-full appearance-none pl-3 pr-8 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                                {!matchedFlow && order.resolvedFlowId && (
                                  <option value={order.resolvedFlowId}>
                                    Missing Flow (#{order.resolvedFlowId})
                                  </option>
                                )}
                                {businessFlows
                                  .filter((flow: any) => flow.status === "published")
                                  .map((flow) => (
                                    <option key={flow.id} value={flow.id}>
                                      {flow.name} (#{flow.id})
                                    </option>
                                  ))}
                            </select>
                            <ChevronDown
                              size={13}
                              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
                            />
                          </div>
                        ) : (
                          <span className="text-xs sm:text-sm font-medium text-on-surface-variant">
                            {matchedFlow ? `${matchedFlow.name} (#${matchedFlow.id})` : (order.resolvedFlowId ? `Flow #${order.resolvedFlowId}` : "—")}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2.5">
                          {renderCallStatusIcon(statusLower, statusMeta.label)}
                          {(() => {
                            const extMeta = getExternalStatusMeta(order.externalOrderStatus);
                            const currentKey = order.externalOrderStatus || "";
                            const hasCurrentInList = externalStatuses.some((s) => s.key === currentKey);
                            if (externalStatuses.length === 0) {
                              return extMeta ? (
                                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-on-surface whitespace-nowrap">
                                  <span
                                    className={`w-2 h-2 rounded-full ${extMeta.dotClass}`}
                                    aria-hidden="true"
                                  />
                                  <span>{extMeta.label}</span>
                                </span>
                              ) : (
                                <span className="text-xs text-on-surface-variant">—</span>
                              );
                            }
                            return (
                              <div className="relative inline-block min-w-[160px]">
                                <select
                                  value={currentKey}
                                  disabled={updatingExtStatusId === order.id}
                                  onChange={(e) => handleExternalStatusChange(order, e.target.value)}
                                  className="w-full appearance-none pl-3 pr-8 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  {!currentKey && <option value="">Select status...</option>}
                                  {currentKey && !hasCurrentInList && (
                                    <option value={currentKey} disabled>
                                      {extMeta?.label || currentKey}
                                    </option>
                                  )}
                                  {externalStatuses.map((st) => (
                                    <option key={st.key} value={st.key}>
                                      {st.label}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown
                                  size={13}
                                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
                                />
                              </div>
                            );
                          })()}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          {isManualCallable ? (
                            <button
                              type="button"
                              disabled={actionOrderId === order.id}
                              onClick={() => handleCallOrder(order)}
                              title="Call customer"
                              aria-label={`Call order #${order.externalOrderId}`}
                              className="inline-flex p-1.5 text-sky-600 dark:text-sky-400 hover:text-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {actionOrderId === order.id ? <Loader2 size={16} className="animate-spin" /> : <PhoneCall size={16} />}
                            </button>
                          ) : isRetryable ? (
                            <button
                              type="button"
                              disabled={actionOrderId === order.id}
                              onClick={() => handleRetryOrder(order)}
                              title="Retry call"
                              aria-label={`Retry call for order #${order.externalOrderId}`}
                              className="inline-flex p-1.5 text-amber-600 dark:text-amber-400 hover:text-amber-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {actionOrderId === order.id ? <Loader2 size={16} className="animate-spin" /> : <RotateCw size={16} />}
                            </button>
                          ) : statusLower === "calling" || statusLower === "engaged" ? (
                            <button
                              type="button"
                              disabled={actionOrderId === order.id}
                              title="Hangup call"
                              aria-label={`Hangup call for order #${order.externalOrderId}`}
                              onClick={async () => {
                                setActionOrderId(order.id);
                                try {
                                  await api.orders.hangupCall(order.id);
                                  await loadOrders();
                                  showToast(`Hung up call for Order #${order.externalOrderId}`, "info");
                                } catch (err: any) {
                                  showToast(err?.message || "Failed to hang up call", "error");
                                } finally {
                                  setActionOrderId(null);
                                }
                              }}
                              className="inline-flex p-1.5 text-rose-600 dark:text-rose-400 hover:text-rose-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {actionOrderId === order.id ? <Loader2 size={16} className="animate-spin" /> : <PhoneOff size={16} />}
                            </button>
                          ) : statusLower === "queued" ? (
                            <button
                              type="button"
                              disabled={actionOrderId === order.id}
                              title="Remove from queue"
                              aria-label={`Dequeue order #${order.externalOrderId}`}
                              onClick={async () => {
                                setActionOrderId(order.id);
                                try {
                                  await api.orders.removeFromQueue(order.id);
                                  await loadOrders();
                                  showToast(`Order #${order.externalOrderId} removed from queue`, "info");
                                } catch (err: any) {
                                  showToast(err?.message || "Failed to remove from queue", "error");
                                } finally {
                                  setActionOrderId(null);
                                }
                              }}
                              className="inline-flex p-1.5 text-amber-600 dark:text-amber-400 hover:text-amber-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {actionOrderId === order.id ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => openAgentCallModal(order)}
                            title="Call via Agent"
                            aria-label={`Call order #${order.externalOrderId} via Agent`}
                            className="inline-flex p-1.5 text-[#9a55ff] hover:text-primary transition-colors cursor-pointer"
                          >
                            <Headphones size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {(totalOrders > 7 || showAll) && (
          <div className="p-4 bg-surface-container-low/30 border-t border-outline-variant/20 flex items-center justify-between px-6 text-xs sm:text-sm">
            <span className="text-on-surface-variant font-medium">
              Showing {displayedOrders.length} of {totalOrders} orders.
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
                  : `Show All (${totalOrders} Orders)`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Call via Agent Modal */}
      {agentCallOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface-container-lowest border border-outline-variant/30 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-outline-variant/20">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-[#9a55ff] flex items-center justify-center">
                  <Headphones size={16} />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-on-surface">Call via Agent</h3>
                  <p className="text-xs text-on-surface-variant">
                    Order #{agentCallOrder.externalOrderId} • {agentCallOrder.customerPhone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAgentCallOrder(null)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleOriginateAgentCall} className="p-5 space-y-4">
              {loadingAgentModal ? (
                <div className="flex items-center justify-center py-6 gap-2 text-xs text-on-surface-variant">
                  <Loader2 size={16} className="animate-spin" />
                  <span>Loading agents &amp; SIP trunks...</span>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                      Select Agent &amp; Extension
                    </label>
                    {agentExtOptions.length === 0 ? (
                      <p className="text-xs text-rose-600 dark:text-rose-400">
                        No agents with a SIP extension found for this business.
                      </p>
                    ) : (
                      <select
                        value={selectedAgentExt}
                        onChange={(e) => setSelectedAgentExt(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface"
                        required
                      >
                        {agentExtOptions.map((opt) => (
                          <option key={opt.key} value={opt.extension}>
                            {opt.agentName} — Ext #{opt.extension}{opt.isPrimary ? " (Primary)" : ""}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAgentCallOrder(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loadingAgentModal || originatingAgentCall || !selectedAgentExt}
                  className="btn-gradient-primary px-5 py-2 rounded-xl text-xs font-bold text-white shadow-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {originatingAgentCall ? <Loader2 size={14} className="animate-spin" /> : <PhoneCall size={14} />}
                  <span>Start Agent Call</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
