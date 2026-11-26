"use client";

import React, { useState, useEffect } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api } from "@/services/api";
import { RefreshCw, Clock } from "lucide-react";

interface QueueItem {
  id: string;
  orderId: string;
  customerName: string;
  phone: string;
  flowName: string;
  attempts: string;
  nextRetryTime: string;
  status: "Queued" | "Dialing" | "Paused";
}

const INITIAL_QUEUE: QueueItem[] = [
  {
    id: "q-101",
    orderId: "#4095",
    customerName: "Tanvir Hasan",
    phone: "+8801711223344",
    flowName: "Order Confirmation Flow",
    attempts: "1/3",
    nextRetryTime: "4m",
    status: "Queued",
  },
  {
    id: "q-102",
    orderId: "#4096",
    customerName: "Nusrat Jahan",
    phone: "+8801819334455",
    flowName: "Express COD Flow",
    attempts: "0/3",
    nextRetryTime: "Now",
    status: "Dialing",
  },
  {
    id: "q-103",
    orderId: "#4097",
    customerName: "Mahmudul Islam",
    phone: "+8801912556677",
    flowName: "Order Confirmation Flow",
    attempts: "2/3",
    nextRetryTime: "12m",
    status: "Queued",
  },
];

export default function CallQueuePage() {
  const { activeBusiness } = useBusiness();
  const [queueItems, setQueueItems] = useState<QueueItem[]>(INITIAL_QUEUE);
  const [isLoading, setIsLoading] = useState(false);

  const loadQueue = () => {
    setIsLoading(true);
    api.queue
      .list()
      .then((items) => {
        if (items?.length) {
          setQueueItems(
            items.map((item: any) => ({
              id: String(item.id),
              orderId: String(item.order_id || item.orderId || "#0000"),
              customerName: item.customer_name || item.customerName || "Customer",
              phone: item.phone || "",
              flowName: item.flow_name || "Default flow",
              attempts: `${item.attempts ?? 0}/${item.max_attempts ?? 3}`,
              nextRetryTime: item.next_retry_at || "Queued",
              status:
                item.status === "dialing"
                  ? "Dialing"
                  : item.status === "paused"
                  ? "Paused"
                  : "Queued",
            }))
          );
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadQueue();
  }, [activeBusiness.id]);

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
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {isLoading && queueItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 px-5 text-center text-on-surface-variant">
                    Loading queue...
                  </td>
                </tr>
              ) : queueItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-on-surface-variant font-medium">
                    No calls in queue.
                  </td>
                </tr>
              ) : (
                queueItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-purple-500/[0.03] transition-colors"
                  >
                    <td className="py-4 px-5">
                      <span className="font-bold text-sm sm:text-base text-[#9a55ff] dark:text-[#da8cff] tabular-nums">
                        {item.orderId.startsWith("#") ? item.orderId : `#${item.orderId}`}
                      </span>
                    </td>
                    <td className="py-4 px-5">
                      <div className="font-bold text-on-surface">{item.customerName}</div>
                      <div className="text-xs font-mono text-on-surface-variant">{item.phone}</div>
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
                          className={`w-2 h-2 rounded-full ${
                            item.status === "Dialing"
                              ? "bg-emerald-500"
                              : item.status === "Paused"
                              ? "bg-gray-400"
                              : "bg-amber-500"
                          }`}
                          aria-hidden="true"
                        />
                        <span>{item.status}</span>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
