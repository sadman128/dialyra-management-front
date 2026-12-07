"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api } from "@/services/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
  PhoneCall,
  Power,
  PowerOff,
  Plus,
  Network,
  Users,
  CheckCircle2,
  Trash2,
  Edit3,
  X,
  ChevronDown,
  Layers,
} from "lucide-react";

interface Extension {
  id: string;
  number: string;
  type: "Agent" | "Department";
  targetName: string;
  protocol: string;
  status: "Active" | "Standby";
}

export default function ExtensionsPage() {
  const { activeBusiness, showToast } = useBusiness();

  const [extensions, setExtensions] = useState<Extension[]>([]);

  const [allAgents, setAllAgents] = useState<Array<{ id: string; name: string }>>([]);

  const loadExtensions = useCallback(async () => {
    if (!activeBusiness?.id) {
      setExtensions([]);
      setAllAgents([]);
      return;
    }
    try {
      const [items, agentItems] = await Promise.all([
        api.extensions.list(),
        api.agents.list().catch(() => []),
      ]);
      setAllAgents(agentItems.map((a: any) => ({ id: String(a.id), name: a.name || `Agent #${a.id}` })));
      setExtensions(
        [...items]
          .sort((a: any, b: any) => Number(a.id) - Number(b.id))
          .map((ex: any) => {
            const matchedAgent = agentItems.find(
              (a: any) =>
                (ex.agent_id && String(a.id) === String(ex.agent_id)) ||
                (ex.user_id && String(a.user_id) === String(ex.user_id))
            );
            return {
              id: String(ex.id),
              number: String(ex.extension_number || ex.extension || ex.id),
              type: "Agent",
              targetName: ex.display_name || ex.sip_username || ex.agent_name || `Extension #${ex.id}`,
              agentId: matchedAgent ? String(matchedAgent.id) : (ex.agent_id ? String(ex.agent_id) : ""),
              protocol: ex.transport ? String(ex.transport).toUpperCase() : "SIP / UDP",
              status: ex.is_active === false || ex.status === "inactive" ? "Standby" : "Active",
            };
          })
      );
    } catch {
      setExtensions([]);
    }
  }, [activeBusiness?.id]);

  const handleBindAgent = async (extId: string, agentIdStr: string) => {
    if (!agentIdStr) return;
    try {
      await api.extensions.bind(extId, Number(agentIdStr));
      setExtensions((prev) =>
        prev.map((ex: any) => (ex.id === extId ? { ...ex, agentId: agentIdStr } : ex))
      );
      showToast("Extension bound to agent.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to bind extension.", "error");
    }
  };

  useEffect(() => {
    loadExtensions();
  }, [loadExtensions]);

  const [filterType, setFilterType] = useState<"all" | "Agent" | "Department">("all");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [extToDelete, setExtToDelete] = useState<Extension | null>(null);

  // Close modals on Escape
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCreateModalOpen(false);
        setExtToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const [editingExtId, setEditingExtId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    number: "104",
    displayName: "",
    password: "",
    transport: "transport-udp",
    dtmfMode: "rfc4733",
  });

  const openCreateExtModal = () => {
    setEditingExtId(null);
    setFormData({
      number: "",
      displayName: "",
      password: "",
      transport: "transport-udp",
      dtmfMode: "rfc4733",
    });
    setCreateModalOpen(true);
  };

  const openEditExtModal = (ext: Extension) => {
    setEditingExtId(ext.id);
    setFormData({
      number: ext.number,
      displayName: ext.targetName || "",
      password: "",
      transport: ext.protocol?.includes("WSS") ? "transport-wss" : ext.protocol?.includes("TCP") ? "transport-tcp" : "transport-udp",
      dtmfMode: "rfc4733",
    });
    setCreateModalOpen(true);
  };

  const [showInactiveExts, setShowInactiveExts] = useState(false);
  const activeExtensions = extensions.filter((e) => e.status === "Active");
  const inactiveExtensions = extensions.filter((e) => e.status !== "Active");

  const handleToggleExtStatus = async (ext: Extension, nextActive: boolean) => {
    try {
      await api.extensions.update(ext.id, { is_active: nextActive } as any);
      await loadExtensions();
      showToast(
        nextActive ? `Extension #${ext.number} activated.` : `Extension #${ext.number} deactivated.`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to update extension status.", "error");
    }
  };

  const filteredExtensions = activeExtensions.filter(
    (e) => filterType === "all" || e.type === filterType
  );

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!/^\d{2,16}$/.test(formData.number)) {
      showToast("Extension number must be 2 to 16 digits.", "error");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload: any = {
        extension: formData.number,
        display_name: formData.displayName.trim() || undefined,
        transport: formData.transport,
        dtmf_mode: formData.dtmfMode,
      };
      if (formData.password.trim()) {
        payload.password = formData.password.trim();
      }
      if (editingExtId) {
        await api.extensions.update(editingExtId, payload);
        showToast(`Extension #${formData.number} updated`, "success");
      } else {
        await api.extensions.create(payload);
        showToast(`Extension #${formData.number} created`, "success");
      }
      await loadExtensions();
      setCreateModalOpen(false);
      setEditingExtId(null);
    } catch (err: any) {
      showToast(err?.message || "Failed to save extension", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, number: string) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await api.extensions.delete(id);
      setExtensions((prev) => prev.filter((e) => e.id !== id));
      showToast(`Extension #${number} unassigned`, "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete extension", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const agentCount = extensions.filter((e) => e.type === "Agent").length;
  const deptCount = extensions.filter((e) => e.type === "Department").length;

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* 1. Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <PhoneCall size={20} />
          </span>
          Extensions
        </h1>

        <button
          onClick={openCreateExtModal}
          className="btn-gradient-primary text-white text-xs sm:text-sm px-4 py-2.5 rounded-full inline-flex items-center gap-2 font-bold shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer"
          type="button"
        >
          <Plus size={16} />
          <span>New Extension</span>
        </button>
      </div>

      {/* 2. Signature Metric Cards (Pure White in Light, Dark Grey in Dark, Purple Half Circle Watermark) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Total extensions
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-purple-500/10 dark:bg-purple-500/20 flex items-center justify-center text-[#9a55ff] dark:text-[#c084fc]">
              <PhoneCall size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              {extensions.length}
            </div>
          </div>
        </div>

        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Agent direct lines
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Users size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              {agentCount}
            </div>
          </div>
        </div>

        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              ACD queue numbers
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-blue-500/10 dark:bg-sky-500/20 flex items-center justify-center text-blue-600 dark:text-sky-400">
              <Network size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              {deptCount}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Extensions Table */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "750px" }}>
            <thead>
              <tr className="bg-surface-container-low/70 border-b border-outline-variant/20 text-on-surface-variant text-xs font-semibold">
                <th className="py-3.5 px-5">Extension</th>
                <th className="py-3.5 px-5">Destination / Owner</th>
                <th className="py-3.5 px-5">Transport Protocol</th>
                <th className="py-3.5 px-5">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {activeExtensions.map((ext) => (
                <tr key={ext.id} className="hover:bg-purple-500/[0.03] transition-colors">
                  <td className="py-4 px-5">
                    <span className="font-mono text-base font-bold text-[#9a55ff] dark:text-[#da8cff]">
                      #{ext.number}
                    </span>
                  </td>
                  <td className="py-4 px-5 font-bold text-on-surface">
                    <div className="flex flex-col gap-1">
                      <span>{ext.targetName}</span>
                      <select
                        value={(ext as any).agentId || ""}
                        onChange={(e) => handleBindAgent(ext.id, e.target.value)}
                        className="w-fit px-2 py-1 rounded-lg bg-surface-container-low border border-outline-variant/30 text-xs font-medium text-on-surface"
                      >
                        <option value="" disabled>Select agent...</option>
                        {allAgents.map((a) => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="py-4 px-5 font-mono text-xs text-on-surface-variant font-semibold">
                    {ext.protocol}
                  </td>
                  <td className="py-4 px-5">
                    <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-500">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>{ext.status}</span>
                    </span>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEditExtModal(ext)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-[#9a55ff] hover:bg-[#9a55ff]/10 transition cursor-pointer"
                        title="Edit Extension"
                        aria-label="Edit Extension"
                        type="button"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        onClick={() => handleToggleExtStatus(ext, false)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-amber-500 hover:bg-amber-500/10 transition cursor-pointer"
                        title="Deactivate Extension"
                        aria-label="Deactivate Extension"
                        type="button"
                      >
                        <PowerOff size={15} />
                      </button>
                      <button
                        onClick={() => setExtToDelete(ext)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                        title="Delete Extension"
                        aria-label="Delete Extension"
                        type="button"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inactive Extensions Toggle & Table */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowInactiveExts((prev) => !prev)}
          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          {showInactiveExts
            ? `Hide Inactive Extensions (${inactiveExtensions.length})`
            : `Show Inactive Extensions (${inactiveExtensions.length})`}
        </button>

        {showInactiveExts && (
          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-outline-variant/20 bg-surface-container-low/50">
              <h2 className="text-sm font-bold text-on-surface">
                Inactive Extensions ({inactiveExtensions.length})
              </h2>
            </div>
            {inactiveExtensions.length === 0 ? (
              <p className="px-5 py-4 text-xs text-on-surface-variant">No inactive extensions.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse" style={{ minWidth: "560px" }}>
                  <thead>
                    <tr className="bg-surface-container-low/80 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                      <th className="px-5 py-3">Extension</th>
                      <th className="px-5 py-3">Display Name</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
                    {inactiveExtensions.map((ext) => (
                      <tr key={ext.id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="px-5 py-3 font-mono font-bold text-[#9a55ff]">#{ext.number}</td>
                        <td className="px-5 py-3 font-bold text-on-surface">{ext.targetName}</td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            <span>Inactive</span>
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleExtStatus(ext, true)}
                            className="p-1.5 rounded-lg text-on-surface-variant hover:text-emerald-500 hover:bg-emerald-500/10 transition cursor-pointer"
                            title="Activate Extension"
                            aria-label="Activate Extension"
                          >
                            <Power size={15} />
                          </button>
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

      {/* Create Extension Modal */}
      {createModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="text-lg font-bold text-on-surface">
                New Extension
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Extension Number
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={16}
                    inputMode="numeric"
                    value={formData.number}
                    onChange={(e) => setFormData({ ...formData, number: e.target.value.replace(/\D/g, "") })}
                    placeholder="e.g. 104"
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    placeholder="e.g. Reception Desk"
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  SIP Password {!editingExtId && <span className="text-rose-500">*</span>}
                </label>
                <input
                  type="password"
                  required={!editingExtId}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={editingExtId ? "Leave blank to keep existing" : "Enter SIP password"}
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Transport
                  </label>
                  <div className="relative">
                    <select
                      value={formData.transport}
                      onChange={(e) => setFormData({ ...formData, transport: e.target.value })}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] appearance-none pr-8 cursor-pointer"
                    >
                      <option value="transport-udp">UDP (transport-udp)</option>
                      <option value="transport-tcp">TCP (transport-tcp)</option>
                      <option value="transport-wss">WSS (transport-wss)</option>
                    </select>
                    <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    DTMF Mode
                  </label>
                  <div className="relative">
                    <select
                      value={formData.dtmfMode}
                      onChange={(e) => setFormData({ ...formData, dtmfMode: e.target.value })}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] appearance-none pr-8 cursor-pointer"
                    >
                      <option value="rfc4733">RFC 4733 (Default)</option>
                      <option value="inband">Inband</option>
                      <option value="info">SIP INFO</option>
                      <option value="auto">Auto</option>
                    </select>
                    <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => { setCreateModalOpen(false); setEditingExtId(null); }}
                  className="px-4 py-2 rounded-full border border-outline-variant/30 text-on-surface hover:bg-surface-container font-semibold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-gradient-primary text-white font-bold text-xs px-5 py-2 rounded-full shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingExtId ? "Save Changes" : "Create Extension"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!extToDelete}
        onClose={() => setExtToDelete(null)}
        onConfirm={() => {
          if (extToDelete) {
            handleDelete(extToDelete.id, extToDelete.number);
            setExtToDelete(null);
          }
        }}
        title="Delete Extension"
        description={`Are you sure you want to unassign Extension #${extToDelete?.number} (${extToDelete?.targetName})? Call routing to this number will stop.`}
        confirmText="Delete Extension"
        variant="danger"
        icon="delete"
      />
    </div>
  );
}
