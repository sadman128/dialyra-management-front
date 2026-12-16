"use client";

import React, { useState, useEffect } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api, formatOrderDisplay } from "@/services/api";
import { formatBDT } from "@/utils/date";
import { RefreshCw, Clock, PhoneOff, XCircle, Loader2 } from "lucide-react";

interface QueueItem {
  id: string;
  orderId: string;
  externalOrderId?: string;
  customerName: string;
  phone: string;
  flowName: string;
  attempts: string;
  nextRetryTime: string;
  status: string;
}

function formatQueueStatus(status: string): { label: string; dotClass: string } {
  const s = String(status || "queued").toLowerCase();
  if (s === "engaged" || s === "dialing" || s === "calling") {
    return { label: s.charAt(0).toUpperCase() + s.slice(1), dotClass: "bg-emerald-500" };
  }
  if (s === "retry" || s === "retry_scheduled") {
    return { label: s === "retry_scheduled" ? "Retry Scheduled" : "Retry", dotClass: "bg-purple-500" };
  }
  if (s === "paused") {
    return { label: "Paused", dotClass: "bg-gray-400" };
  }
  if (s === "failed" || s === "cancelled") {
    return { label: s.charAt(0).toUpperCase() + s.slice(1), dotClass: "bg-rose-500" };
  }
  if (s === "completed" || s === "confirmed") {
    return { label: s.charAt(0).toUpperCase() + s.slice(1), dotClass: "bg-sky-500" };
  }
  return { label: s.charAt(0).toUpperCase() + s.slice(1), dotClass: "bg-amber-500" };
}

export default function CallQueuePage() {
  const { activeBusiness, businessFlows, showToast } = useBusiness();
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionItemId, setActionItemId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const displayedQueue = showAll ? queueItems : queueItems.slice(0, 7);

  const loadQueue = () => {
    setIsLoading(true);
    api.queue
      .list()
      .then((items) => {
        setQueueItems(
          (items || []).map((item: any) => {
            const matchedFlow = businessFlows.find(
              (f) => String(f.id) === String(item.flow_id ?? "")
            );
            return {
              id: String(item.id),
              orderId: String(item.order_id || item.orderId || ""),
              externalOrderId: item.external_order_id ? String(item.external_order_id) : undefined,
              customerName: item.customer_name || item.customerName || "Customer",
              phone: item.phone || "",
              flowName: matchedFlow?.name || item.flow_name || (item.flow_id ? `Flow #${item.flow_id}` : "Default flow"),
              attempts: `${item.attempts ?? 0}/${item.max_attempts ?? 3}`,
              nextRetryTime: item.next_attempt_at
                ? formatBDT(item.next_attempt_at)
                : "Pending",
              status: String(item.status || "queued"),
            };
          })
        );
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadQueue();
  }, [activeBusiness.id, businessFlows.length]);

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <Clock size={20} />
          </span>
          Call Queue
        </h1>

        <button
          onClick={loadQueue}
          type="button"
          className="px-4 py-2 rounded-full bg-white dark:bg-[#121215] border border-outline-variant/30 dark:border-zinc-800 text-on-surface hover:bg-surface-container text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-2xs transition-all active:scale-95 cursor-pointer"
          aria-label="Refresh queue"
        >
          <RefreshCw size={15} className={`text-[#9a55ff] ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "680px" }}>
            <thead>
              <tr className="bg-surface-container-low/70 border-b border-outline-variant/20 text-on-surface-variant text-xs font-semibold">
                <th className="py-3.5 px-5">Order ID</th>
                <th className="py-3.5 px-5">Customer</th>
                <th className="py-3.5 px-5">Flow</th>
                <th className="py-3.5 px-5">Attempts</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {isLoading && queueItems.length === 0 ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="animate-pulse">
                    <td className="py-4 px-5"><div className="h-4 w-20 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-32 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-28 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-24 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5"><div className="h-4 w-20 rounded bg-surface-container-low" /></td>
                    <td className="py-4 px-5 text-right"><div className="h-4 w-8 rounded bg-surface-container-low ml-auto" /></td>
                  </tr>
                ))
              ) : queueItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-on-surface-variant font-medium">
                    No calls in queue.
                  </td>
                </tr>
              ) : (
                displayedQueue.map((item) => {
                  const statusMeta = formatQueueStatus(item.status);
                  return (
                  <tr
                    key={item.id}
                    className="hover:bg-purple-500/[0.03] transition-colors"
                  >
                    <td className="py-4 px-5">
                      <span className="font-bold text-sm sm:text-base text-[#9a55ff] dark:text-[#da8cff] tabular-nums">
                        #{item.externalOrderId || item.orderId}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-bold text-on-surface">{item.customerName}</div>
                      <div className="text-xs text-on-surface-variant tabular-nums">{item.phone}</div>
                    </td>
                    <td className="py-4 px-5 text-on-surface-variant font-medium">
                      {item.flowName}
                    </td>
                    <td className="py-4 px-5 text-sm sm:text-base font-medium text-on-surface tabular-nums">
                      {item.attempts} · {item.nextRetryTime}
                    </td>
                    <td className="py-4 px-5">
                      <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-on-surface">
                        <span
                          className={`w-2 h-2 rounded-full ${statusMeta.dotClass}`}
                          aria-hidden="true"
                        />
                        <span>{statusMeta.label}</span>
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right">
                      {["engaged", "dialing", "calling"].includes(String(item.status || "").toLowerCase()) ? (
                        <button
                          type="button"
                          disabled={actionItemId === item.id}
                          title="Hangup call"
                          aria-label={`Hangup call for order #${item.externalOrderId || item.orderId}`}
                          onClick={async () => {
                            setActionItemId(item.id);
                            try {
                              await api.orders.hangupCall(item.orderId);
                              setQueueItems((prev) => prev.filter((q) => q.id !== item.id));
                              showToast(`Hung up call for Order #${item.externalOrderId || item.orderId}`, "info");
                            } catch (err: any) {
                              showToast(err?.message || "Failed to hang up call", "error");
                            } finally {
                              setActionItemId(null);
                            }
                          }}
                          className="inline-flex p-1.5 text-rose-600 dark:text-rose-400 hover:text-rose-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {actionItemId === item.id ? <Loader2 size={16} className="animate-spin" /> : <PhoneOff size={16} />}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={actionItemId === item.id}
                          title="Remove from queue"
                          aria-label={`Dequeue order #${item.externalOrderId || item.orderId}`}
                          onClick={async () => {
                            setActionItemId(item.id);
                            try {
                              await api.orders.removeFromQueue(item.orderId);
                              setQueueItems((prev) => prev.filter((q) => q.id !== item.id));
                              showToast(`Order #${item.externalOrderId || item.orderId} removed from queue`, "info");
                            } catch (err: any) {
                              showToast(err?.message || "Failed to remove from queue", "error");
                            } finally {
                              setActionItemId(null);
                            }
                          }}
                          className="inline-flex p-1.5 text-amber-600 dark:text-amber-400 hover:text-amber-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {actionItemId === item.id ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                        </button>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {queueItems.length > 7 && (
          <div className="p-4 bg-surface-container-low/30 border-t border-outline-variant/20 flex items-center justify-between px-6 text-xs sm:text-sm">
            <span className="text-on-surface-variant font-medium">
              Showing {displayedQueue.length} of {queueItems.length} queued items.
            </span>
            <button
              onClick={() => setShowAll(!showAll)}
              type="button"
              className="btn-gradient-primary px-5 py-2 rounded-full text-xs font-bold text-white shadow-xs hover:shadow active:scale-95 transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{showAll ? "Show Less" : `Show All (${queueItems.length} Items)`}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
