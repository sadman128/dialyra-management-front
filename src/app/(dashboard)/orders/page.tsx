"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api, OrderItem } from "@/services/api";
import {
  ShoppingBag,
  Search,
  RefreshCw,
  PhoneCall,
  PhoneOff,
  RotateCw,
  XCircle,
  Loader2,
  ChevronDown,
} from "lucide-react";

const STATUS_META: Record<string, { label: string; dotClass: string }> = {
  no_auto_call: { label: "No Auto Call", dotClass: "bg-sky-500" },
  pending: { label: "Pending", dotClass: "bg-slate-400" },
  queued: { label: "Queued", dotClass: "bg-amber-500" },
  calling: { label: "Calling", dotClass: "bg-emerald-500 animate-pulse" },
  retry_scheduled: { label: "Retry Scheduled", dotClass: "bg-amber-500" },
  confirmed: { label: "Confirmed", dotClass: "bg-emerald-500" },
  cancelled: { label: "Cancelled", dotClass: "bg-rose-500" },
  transferred: { label: "Transferred", dotClass: "bg-purple-500" },
  no_answer: { label: "No Answer", dotClass: "bg-amber-500" },
  busy: { label: "Busy", dotClass: "bg-amber-500" },
  failed: { label: "Failed", dotClass: "bg-rose-500" },
  dnc: { label: "DNC Blocked", dotClass: "bg-rose-600" },
  deleted: { label: "Deleted", dotClass: "bg-zinc-400" },
};

function getStatusMeta(status: string) {
  const key = String(status || "pending").toLowerCase();
  if (STATUS_META[key]) return STATUS_META[key];
  return {
    label: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    dotClass: "bg-amber-500",
  };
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
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="appearance-none pl-3.5 pr-9 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="no_auto_call">No Auto Call</option>
            <option value="queued">Queued</option>
            <option value="calling">Calling</option>
            <option value="retry_scheduled">Retry Scheduled</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="failed">Failed</option>
            <option value="dnc">DNC Blocked</option>
          </select>
          <ChevronDown
            size={14}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
          />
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
                    <td className="py-4 px-5"><div className="h-4 w-20 rounded bg-surface-container-low" /></td>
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
                  const isManualCallable = statusLower === "no_auto_call" || statusLower === "pending";
                  const isRetryable =
                    statusLower === "no_answer" ||
                    statusLower === "busy" ||
                    statusLower === "failed" ||
                    statusLower === "retry_scheduled";
                  const canChangeFlow =
                    statusLower === "no_auto_call" ||
                    statusLower === "pending" ||
                    statusLower === "dnc";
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
                              value={matchedFlow ? order.resolvedFlowId : (defaultFlow?.id || businessFlows.find((f: any) => f.status === "published")?.id || "")}
                              disabled={updatingFlowId === order.id}
                              onChange={(e) => handleFlowChange(order, e.target.value)}
                              className="w-full appearance-none pl-3 pr-8 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              {businessFlows
                                .filter((flow: any) => flow.status === "published")
                                .map((flow) => (
                                  <option key={flow.id} value={flow.id}>
                                    {flow.name}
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
                            {matchedFlow?.name || (order.resolvedFlowId ? `Flow #${order.resolvedFlowId}` : "—")}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-5">
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-on-surface whitespace-nowrap">
                          <span
                            className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`}
                            aria-hidden="true"
                          />
                          <span>{statusMeta.label}</span>
                        </span>
                      </td>

                      <td className="py-4 px-5 text-right">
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
                        ) : (
                          <span className="text-on-surface-variant/40">—</span>
                        )}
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
    </div>
  );
}
