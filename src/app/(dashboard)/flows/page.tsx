"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useBusiness } from "@/context/BusinessContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { api } from "@/services/api";
import {
  GitBranch,
  Plus,
  ChevronDown,
  Volume2,
  CheckCircle2,
  XCircle,
  Headphones,
  RotateCcw,
  ArrowRight,
  Edit3,
  Trash2,
} from "lucide-react";

interface DtmfNode {
  key: string;
  label: string;
  action: string;
  icon: string;
  color: "emerald" | "rose" | "purple" | "amber" | "blue";
}

interface FlowItem {
  id: string;
  businessId: string;
  name: string;
  version: string;
  description: string;
  isDefault: boolean;
  dialyraId: string;
  rule: string;
  greeting: string;
  dtmfNodes: DtmfNode[];
}

export default function FlowsPage() {
  const { businessFlows, defaultFlow, refreshWorkspace, showToast } = useBusiness();

  const [expandedFlowIds, setExpandedFlowIds] = useState<Record<string, boolean>>({});
  const [flowDetailsCache, setFlowDetailsCache] = useState<
    Record<string, { dtmfNodes: DtmfNode[]; greeting?: string; start_node_id?: any; version?: string }>
  >({});
  const [loadingFlowIds, setLoadingFlowIds] = useState<Record<string, boolean>>({});
  const [flowToDelete, setFlowToDelete] = useState<FlowItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDeleteFlow = async () => {
    if (!flowToDelete) return;
    setIsDeleting(true);
    try {
      await api.flows.delete(flowToDelete.id);
      showToast(`Deleted flow "${flowToDelete.name}" from Main Engine`, "success");
      setFlowToDelete(null);
      refreshWorkspace().catch(() => {});
    } catch (err: any) {
      showToast(err?.message || "Failed to delete flow.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const extractGraphDetails = (raw: any): { dtmfNodes: DtmfNode[]; greeting?: string; start_node_id?: any; version?: string } => {
    const nodes: any[] = Array.isArray(raw?.nodes) ? raw.nodes : Array.isArray(raw?.nodes?.items) ? raw.nodes.items : [];
    const edges: any[] = Array.isArray(raw?.edges) ? raw.edges : Array.isArray(raw?.edges?.items) ? raw.edges.items : [];

    const nodeById = new Map<string, any>();
    const nodeByKey = new Map<string, any>();
    for (const n of nodes) {
      if (n?.id != null) nodeById.set(String(n.id), n);
      if (n?.node_key) nodeByKey.set(String(n.node_key), n);
    }

    const resolveTarget = (edge: any) => {
      if (!edge) return null;
      if (edge.target_node_id != null && nodeById.has(String(edge.target_node_id))) {
        return nodeById.get(String(edge.target_node_id));
      }
      if (edge.target_node_key && nodeByKey.has(String(edge.target_node_key))) {
        return nodeByKey.get(String(edge.target_node_key));
      }
      return null;
    };

    const getOutgoing = (node: any) =>
      edges
        .filter((e) => {
          const byId = node?.id != null && e.source_node_id != null && String(e.source_node_id) === String(node.id);
          const byKey = node?.node_key && e.source_node_key && String(e.source_node_key) === String(node.node_key);
          return byId || byKey;
        })
        .sort((a, b) => Number(a.priority || 1) - Number(b.priority || 1));

    const startNode =
      (raw?.start_node_id != null && nodeById.get(String(raw.start_node_id))) ||
      nodes.find((n) => n.is_start) ||
      nodes[0];
    const greeting =
      startNode?.config?.tts_text ||
      startNode?.config?.text ||
      startNode?.name ||
      raw?.description ||
      undefined;

    const dtmfEdges = edges.filter(
      (e) => String(e?.condition_type || "").toLowerCase() === "dtmf" && String(e?.condition_value ?? "").trim() !== ""
    );

    const seenKeys = new Map<string, DtmfNode>();
    for (const dtmfEdge of dtmfEdges) {
      const digit = String(dtmfEdge.condition_value).trim();
      let cur = resolveTarget(dtmfEdge);
      let firstPlayNode: any = null;
      let resolved: DtmfNode | null = null;

      for (let hop = 0; hop < 8 && cur; hop++) {
        const t = String(cur.node_type || "").toLowerCase();
        const cfg = cur.config || {};
        if (t === "play_audio" && !firstPlayNode) {
          firstPlayNode = cur;
        }
        if (t === "set_variable") {
          const val = String(cfg.value || cfg.variables?.order_action || "").toLowerCase().trim();
          if (val === "confirmed" || val === "confirm") {
            resolved = { key: digit, label: "Confirm Order", action: "CONFIRMED", icon: "check_circle", color: "emerald" };
            break;
          }
          if (val === "cancelled" || val === "cancel") {
            resolved = { key: digit, label: "Cancel Order", action: "CANCELLED", icon: "cancel", color: "rose" };
            break;
          }
        }
        if (t === "transfer_call") {
          const targetLabel = cfg.department_id
            ? `Transfer to Dept #${cfg.department_id}`
            : cfg.agent_id
            ? `Transfer to Agent #${cfg.agent_id}`
            : cfg.queue_id
            ? `Transfer to Queue #${cfg.queue_id}`
            : "Transfer Call";
          resolved = {
            key: digit,
            label: cur.name || "Transfer Call",
            action: targetLabel,
            icon: "headset_mic",
            color: "purple",
          };
          break;
        }
        if (t === "gather_input" && hop > 0) {
          resolved = {
            key: digit,
            label: cur.name || "Sub-Menu",
            action: "Open Sub-Menu",
            icon: "rotate_ccw",
            color: "amber",
          };
          break;
        }
        const nextEdge = getOutgoing(cur).find((e) => ["always", "completed"].includes(String(e.condition_type || "always"))) || getOutgoing(cur)[0];
        cur = resolveTarget(nextEdge);
      }

      if (!resolved) {
        const label = firstPlayNode?.name || resolveTarget(dtmfEdge)?.name || `Key ${digit} Action`;
        resolved = {
          key: digit,
          label,
          action: firstPlayNode?.config?.tts_text ? String(firstPlayNode.config.tts_text).slice(0, 48) : "Custom Action",
          icon: "rotate_ccw",
          color: "amber",
        };
      }

      if (!seenKeys.has(digit)) {
        seenKeys.set(digit, resolved);
      }
    }

    const dtmfNodes = Array.from(seenKeys.values()).sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
    return {
      dtmfNodes,
      greeting,
      start_node_id: raw?.start_node_id,
      version: raw?.version != null ? String(raw.version) : undefined,
    };
  };

  const toggleExpand = async (flowId: string) => {
    const willExpand = !expandedFlowIds[flowId];
    setExpandedFlowIds((prev) => ({
      ...prev,
      [flowId]: willExpand,
    }));

    if (willExpand && !flowDetailsCache[flowId] && !loadingFlowIds[flowId]) {
      setLoadingFlowIds((prev) => ({ ...prev, [flowId]: true }));
      try {
        const [fullFlow, graph] = await Promise.all([
          api.flows.get(flowId).catch(() => null),
          api.flows.getNodes(flowId),
        ]);
        const details = extractGraphDetails({
          ...(fullFlow || {}),
          nodes: graph?.nodes || fullFlow?.nodes || [],
          edges: graph?.edges || fullFlow?.edges || [],
        });
        setFlowDetailsCache((prev) => ({ ...prev, [flowId]: details }));
      } catch {
        // leave fallback if flow details fail to load
      } finally {
        setLoadingFlowIds((prev) => ({ ...prev, [flowId]: false }));
      }
    }
  };

  // Close modals on focus loss or Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpandedFlowIds({});
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const archivedFlows: FlowItem[] = businessFlows
    .filter((f: any) => f.status === "archived")
    .map((f: any) => ({
      id: String(f.id),
      businessId: String(f.businessId || f.business_id || ""),
      name: f.name,
      version: String(f.version ?? "1"),
      status: "archived",
      start_node_id: f.start_node_id ?? null,
      published_at: f.published_at ?? null,
      updated_at: f.updated_at ?? null,
      description: f.description || f.greetingText || "IVR order confirmation flow",
      isDefault: false,
      dialyraId: String(f.flowNumber || f.id),
      rule: "Archived Flow",
      greeting: f.greetingText || "Press 1 to confirm, 2 to cancel.",
      dtmfNodes: [],
    }));

  const [showArchivedFlows, setShowArchivedFlows] = useState(false);

  const currentFlows: FlowItem[] = businessFlows
    .filter((f: any) => f.status !== "archived")
    .sort((a: any, b: any) => Number(a.id) - Number(b.id))
    .map((f: any) => {
    const cached = flowDetailsCache[String(f.id)];
    return {
      id: String(f.id),
      businessId: String(f.businessId || f.business_id || ""),
      name: f.name,
      version: cached?.version ?? String(f.version ?? "1"),
      status: f.status || "draft",
      start_node_id: cached?.start_node_id ?? f.start_node_id ?? null,
      published_at: f.published_at ?? null,
      updated_at: f.updated_at ?? null,
      description: f.description || f.greetingText || "IVR order confirmation flow",
      isDefault: f.isDefault || defaultFlow?.id === f.id,
      dialyraId: String(f.flowNumber || f.id),
      rule: f.isDefault || defaultFlow?.id === f.id ? "Default Store Flow" : "Product-Mapped Flow",
      greeting: cached?.greeting || f.greetingText || "IVR greeting audio",
      dtmfNodes: cached
        ? cached.dtmfNodes
        : (f.dtmfMappings || []).map((m: any) => ({
            key: m.key,
            label: m.label || m.action,
            action: m.targetName || m.action,
            icon: m.action === "CONFIRM" ? "check_circle" : m.action === "CANCEL" ? "cancel" : "headset_mic",
            color: m.action === "CONFIRM" ? "emerald" : m.action === "CANCEL" ? "rose" : "purple",
          })),
    };
  });

  const getNodeColorClass = (color: DtmfNode["color"]) => {
    switch (color) {
      case "emerald":
        return {
          bg: "bg-emerald-500/10",
          border: "border-emerald-500/30",
          badge: "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-500/30",
          icon: "text-emerald-600 dark:text-emerald-400",
        };
      case "rose":
        return {
          bg: "bg-rose-500/10",
          border: "border-rose-500/30",
          badge: "bg-rose-500/20 text-rose-800 dark:text-rose-300 border-rose-500/30",
          icon: "text-rose-600 dark:text-rose-400",
        };
      case "purple":
        return {
          bg: "bg-purple-500/10",
          border: "border-purple-500/30",
          badge: "bg-purple-500/20 text-[#9a55ff] border-purple-500/30",
          icon: "text-[#9a55ff]",
        };
      case "amber":
        return {
          bg: "bg-amber-500/10",
          border: "border-amber-500/30",
          badge: "bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/30",
          icon: "text-amber-600 dark:text-amber-400",
        };
      default:
        return {
          bg: "bg-sky-500/10",
          border: "border-sky-500/30",
          badge: "bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-500/30",
          icon: "text-sky-600 dark:text-sky-400",
        };
    }
  };

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* 1. Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <GitBranch size={20} />
          </span>
          Call Flows
        </h1>
        <div className="flex items-center gap-2.5">
          <Link
            href="/flows/builder/new"
            className="btn-gradient-primary text-white text-xs sm:text-sm px-4 py-2 rounded-full flex items-center gap-2 shadow-md hover:shadow-lg transition-all font-bold active:scale-95 cursor-pointer"
          >
            <Plus size={16} />
            <span>New Flow</span>
          </Link>
        </div>
      </div>

      {/* 2. Call Flows Table */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "750px" }}>
            <thead>
              <tr className="bg-surface-container-low/80 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                <th className="w-12 px-4 py-3 text-center"></th>
                <th className="px-5 py-3">Flow Name</th>
                <th className="px-5 py-3">Flow Number</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Rule</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {currentFlows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-[#9a55ff] flex items-center justify-center">
                        <GitBranch size={24} />
                      </div>
                      <div>
                        <p className="font-bold text-sm text-on-surface">No Call Flows Yet</p>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          Create your first IVR flow in the Main Engine to start routing calls.
                        </p>
                      </div>
                      <Link
                        href="/flows/builder/new"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full btn-gradient-primary text-white text-xs font-bold shadow-md hover:shadow-lg transition-all active:scale-95"
                      >
                        <Plus size={15} />
                        <span>Create Flow</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                currentFlows.map((flow) => {
                  const isExpanded = !!expandedFlowIds[flow.id];
                  return (
                    <React.Fragment key={flow.id}>
                      {/* Main Summary Row */}
                      <tr
                        onClick={() => toggleExpand(flow.id)}
                        className="hover:bg-purple-500/[0.04] transition-colors cursor-pointer group"
                      >
                        <td className="px-4 py-3.5 text-center">
                          <button
                            className="w-6 h-6 rounded-full bg-surface-container-low text-on-surface-variant hover:text-[#9a55ff] flex items-center justify-center transition-transform"
                            type="button"
                            aria-label="Toggle details"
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
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-[#9a55ff] flex items-center justify-center shrink-0">
                              <GitBranch size={16} />
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-on-surface group-hover:text-[#9a55ff] transition-colors">
                                {flow.name}
                              </span>
                              {flow.isDefault && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                                  Default
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="font-mono text-xs sm:text-sm font-bold text-[#9a55ff] dark:text-[#da8cff]">
                            #{flow.dialyraId}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                (flow as any).status === "published"
                                  ? "bg-emerald-500"
                                  : (flow as any).status === "archived"
                                    ? "bg-zinc-400"
                                    : "bg-amber-500"
                              }`}
                              aria-hidden="true"
                            />
                            <span className="capitalize">{(flow as any).status || "draft"}</span>
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="text-xs text-on-surface-variant font-medium">
                            {flow.rule}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center justify-end gap-2">
                            <Link
                              href={`/flows/builder/${flow.id}`}
                              title="Edit flow"
                              aria-label={`Edit ${flow.name}`}
                              className="p-1.5 text-[#9a55ff] hover:text-[#7c3aed] transition-colors cursor-pointer"
                            >
                              <Edit3 size={16} />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                if (flow.isDefault) {
                                  showToast("Cannot delete the active default flow. Change default flow in Settings first.", "warning");
                                  return;
                                }
                                setFlowToDelete(flow);
                              }}
                              disabled={flow.isDefault || isDeleting}
                              title={flow.isDefault ? "Default flow cannot be deleted" : "Delete flow"}
                              aria-label={`Delete ${flow.name}`}
                              className="p-1.5 text-rose-600 dark:text-rose-400 hover:text-rose-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Details Row */}
                      {isExpanded && (
                        <tr className="bg-surface-container-low/40">
                          <td colSpan={6} className="px-6 py-4 border-t border-outline-variant/15">
                            <div className="space-y-3.5 max-w-4xl">
                              {/* Flow Metadata Grid */}
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800/80 shadow-2xs text-xs">
                                <div>
                                  <span className="text-on-surface-variant block">Version</span>
                                  <span className="font-mono font-bold text-on-surface">{flow.version || "1"}</span>
                                </div>
                                <div>
                                  <span className="text-on-surface-variant block">Start Node ID</span>
                                  <span className="font-mono font-bold text-on-surface">{(flow as any).start_node_id ?? "—"}</span>
                                </div>
                                <div>
                                  <span className="text-on-surface-variant block">Published At</span>
                                  <span className="font-mono text-on-surface">
                                    {(flow as any).published_at ? new Date((flow as any).published_at).toLocaleString() : "—"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-on-surface-variant block">Updated At</span>
                                  <span className="font-mono text-on-surface">
                                    {(flow as any).updated_at ? new Date((flow as any).updated_at).toLocaleString() : "—"}
                                  </span>
                                </div>
                                {(flow as any).description && (
                                  <div className="col-span-2 sm:col-span-4 pt-1 border-t border-outline-variant/15">
                                    <span className="text-on-surface-variant block">Description</span>
                                    <span className="text-on-surface">{(flow as any).description}</span>
                                  </div>
                                )}
                              </div>
                              {/* Flow Greeting Audio */}
                              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800/80 shadow-2xs">
                                <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-[#9a55ff] flex items-center justify-center shrink-0">
                                  <Volume2 size={16} />
                                </div>
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold text-on-surface-variant block">
                                    Audio greeting
                                  </span>
                                  <span className="text-xs sm:text-sm font-medium text-on-surface">
                                    &quot;{flow.greeting}&quot;
                                  </span>
                                </div>
                              </div>

                              {/* DTMF Nodes Grid */}
                              <div>
                                <span className="text-xs font-semibold text-on-surface-variant block mb-2">
                                  Keypad actions (DTMF)
                                </span>
                                {loadingFlowIds[flow.id] ? (
                                  <div className="text-xs text-on-surface-variant py-2">
                                    Loading actual keypad actions...
                                  </div>
                                ) : flow.dtmfNodes.length === 0 ? (
                                  <div className="text-xs text-on-surface-variant py-2">
                                    No keypad actions configured in this flow.
                                  </div>
                                ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                                  {flow.dtmfNodes.map((node) => {
                                    const colors = getNodeColorClass(node.color);
                                    return (
                                      <div
                                        key={node.key}
                                        className={`p-3 rounded-xl border shadow-2xs transition-all flex flex-col justify-between ${colors.bg} ${colors.border}`}
                                      >
                                        <div className="flex items-center justify-between gap-1.5 mb-1.5">
                                          <span
                                            className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold border shadow-2xs ${colors.badge}`}
                                          >
                                            {node.key.startsWith("Key") ? node.key : `Key ${node.key}`}
                                          </span>
                                          {node.color === "emerald" ? (
                                            <CheckCircle2 size={15} className={colors.icon} />
                                          ) : node.color === "rose" ? (
                                            <XCircle size={15} className={colors.icon} />
                                          ) : node.color === "purple" ? (
                                            <Headphones size={15} className={colors.icon} />
                                          ) : (
                                            <RotateCcw size={15} className={colors.icon} />
                                          )}
                                        </div>
                                        <div>
                                          <span className="text-xs font-bold text-on-surface block leading-tight">
                                            {node.label}
                                          </span>
                                          <span className="text-[11px] text-on-surface-variant font-medium mt-0.5 block truncate">
                                            {node.action}
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                )}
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
      </div>

      {/* 3. Archived Flows Toggle & Table */}
      {archivedFlows.length > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowArchivedFlows((prev) => !prev)}
            className="text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:underline underline-offset-4 transition-colors cursor-pointer"
          >
            <span>
              {showArchivedFlows
                ? `Hide Archived Flows (${archivedFlows.length})`
                : `Show Archived Flows (${archivedFlows.length})`}
            </span>
          </button>

          {showArchivedFlows && (
            <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant/20 bg-surface-container-low/50 flex items-center justify-between">
            <h2 className="text-sm font-bold text-on-surface">
              Archived Flows ({archivedFlows.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" style={{ minWidth: "650px" }}>
              <thead>
                <tr className="bg-surface-container-low/80 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                  <th className="px-5 py-3">Flow Name</th>
                  <th className="px-5 py-3">Flow Number</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
                {archivedFlows.map((flow: any) => (
                  <tr key={flow.id} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-on-surface">{flow.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-on-surface-variant">#{flow.dialyraId}</td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                        <span className="w-2 h-2 rounded-full bg-zinc-400" aria-hidden="true" />
                        <span>Archived</span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-on-surface-variant">
                      {flow.updated_at ? new Date(flow.updated_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/flows/builder/${flow.id}`}
                        title="Edit flow"
                        aria-label={`Edit ${flow.name}`}
                        className="inline-flex p-1.5 text-[#9a55ff] hover:text-[#7c3aed] transition-colors cursor-pointer"
                      >
                        <Edit3 size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={!!flowToDelete}
        onClose={() => !isDeleting && setFlowToDelete(null)}
        onConfirm={handleConfirmDeleteFlow}
        title="Delete IVR Flow"
        description={`Are you sure you want to permanently delete "${flowToDelete?.name}" (Flow #${flowToDelete?.dialyraId}) from Main Engine? This action cannot be undone.`}
        confirmText={isDeleting ? "Deleting..." : "Delete Flow"}
        variant="danger"
        icon="delete"
        isLoading={isDeleting}
      />
    </div>
  );
}
