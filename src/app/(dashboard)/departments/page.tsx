"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api } from "@/services/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
  Network,
  Power,
  PowerOff,
  Plus,
  Edit3,
  Trash2,
  Users,
  Clock,
  ChevronDown,
  PhoneCall,
  RotateCw,
  BellRing,
  X,
  CheckCircle2,
} from "lucide-react";

interface Department {
  id: string;
  name: string;
  queueNumber: string;
  priority: string;
  strategy: string;
  strategyDesc: string;
  timeout: string;
  fallback: string;
  agentCount: number;
  status: string;
}

export default function DepartmentsPage() {
  const { activeBusiness, showToast } = useBusiness();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [allAgents, setAllAgents] = useState<Array<{ id: string; name: string }>>([]);
  const [deptAgentsMap, setDeptAgentsMap] = useState<Record<string, Array<{ agent_id: number; name: string }>>>({});
  const [assignAgentId, setAssignAgentId] = useState<Record<string, string>>({});

  const loadDepartments = useCallback(async () => {
    if (!activeBusiness?.id) {
      setDepartments([]);
      setAllAgents([]);
      return;
    }
    try {
      const [items, agentItems] = await Promise.all([
        api.departments.list(),
        api.agents.list().catch(() => []),
      ]);
      setAllAgents(agentItems.map((a: any) => ({ id: String(a.id), name: a.name || `Agent #${a.id}` })));
      const strategyLabels: Record<string, { label: string; desc: string }> = {
        least_busy: { label: "Least Busy", desc: "Route to agent with fewest active calls" },
        round_robin: { label: "Round Robin", desc: "Distribute calls evenly" },
        priority: { label: "Priority", desc: "Ring highest priority agents first" },
        random: { label: "Random", desc: "Distribute calls randomly" },
        skill_based: { label: "Skill Based", desc: "Match caller requirements to agent skills" },
      };
      const agentCountsByDept: Record<string, number> = {};
      await Promise.all(
        items.map(async (d: any) => {
          try {
            const rows = await api.departments.listAgents(String(d.id));
            agentCountsByDept[String(d.id)] = Array.isArray(rows) ? rows.length : 0;
          } catch {
            agentCountsByDept[String(d.id)] = Number(d.agent_count ?? 0);
          }
        })
      );
      setDepartments(
        [...items]
          .sort((a: any, b: any) => Number(a.id) - Number(b.id))
          .map((d: any) => {
            const rawStrat = String(d.strategy || d.ring_strategy || "least_busy").toLowerCase();
            const stratInfo = strategyLabels[rawStrat] || { label: rawStrat, desc: "Custom routing strategy" };
            const rawStatus = String(d.status || (d.is_active === false ? "inactive" : "active")).toLowerCase();
            return {
              id: String(d.id),
              name: d.name || `Department #${d.id}`,
              queueNumber: String(d.id),
              priority: d.description || "Standard Queue",
              rawStrategy: rawStrat,
              strategy: stratInfo.label,
              strategyDesc: stratInfo.desc,
              timeout: d.metadata?.timeout ? `${d.metadata.timeout}s` : "30s",
              fallback: d.metadata?.timeout_action || d.metadata?.fallback || "voicemail",
              primaryLanguage: d.metadata?.primary_language || "bn",
              agentCount: agentCountsByDept[String(d.id)] ?? Number(d.agent_count ?? 0),
              status: rawStatus === "archived" ? "Archived" : rawStatus === "inactive" ? "Inactive" : "Active",
            } as any;
          })
      );
    } catch {
      setDepartments([]);
    }
  }, [activeBusiness?.id]);

  const loadDeptAgents = async (deptId: string) => {
    try {
      const rows = await api.departments.listAgents(deptId);
      setDeptAgentsMap((prev) => ({
        ...prev,
        [deptId]: rows.map((r: any) => ({
          agent_id: Number(r.agent_id ?? r.agent?.id ?? r.id),
          name: r.agent?.name || r.name || `Agent #${r.agent_id ?? r.id}`,
        })),
      }));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [deptToDelete, setDeptToDelete] = useState<Department | null>(null);
  const [expandedDeptIds, setExpandedDeptIds] = useState<Record<string, boolean>>({});
  const [showNonActiveDepts, setShowNonActiveDepts] = useState(false);

  const activeDepartments = departments.filter((d) => d.status === "Active");
  const nonActiveDepartments = departments.filter((d) => d.status !== "Active");

  const handleToggleDeptStatus = async (dept: Department, nextStatus: "active" | "inactive") => {
    try {
      await api.departments.update(dept.id, { status: nextStatus });
      await loadDepartments();
      showToast(
        nextStatus === "inactive" ? `Department "${dept.name}" deactivated.` : `Department "${dept.name}" activated.`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to update department status.", "error");
    }
  };

  const toggleExpand = (deptId: string) => {
    const next = !expandedDeptIds[deptId];
    setExpandedDeptIds((prev) => ({ ...prev, [deptId]: next }));
    if (next) loadDeptAgents(deptId);
  };

  const handleAssignAgent = async (deptId: string) => {
    const aid = Number(assignAgentId[deptId]);
    if (!aid) return;
    try {
      await api.departments.addAgent(deptId, aid);
      await loadDeptAgents(deptId);
      await loadDepartments();
      setAssignAgentId((prev) => ({ ...prev, [deptId]: "" }));
      showToast("Agent assigned to department.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to assign agent.", "error");
    }
  };

  const handleRemoveDeptAgent = async (deptId: string, agentId: number) => {
    try {
      await api.departments.removeAgent(deptId, agentId);
      await loadDeptAgents(deptId);
      await loadDepartments();
      showToast("Agent removed from department.", "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to remove agent.", "error");
    }
  };

  // Close modals on Escape
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAddModalOpen(false);
        setEditModalOpen(false);
        setDeptToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    queueNumber: "4003",
    strategy: "Round Robin",
    timeout: "30s",
    fallback: "Voicemail",
  });

  const handleOpenAdd = () => {
    setFormData({
      name: "",
      queueNumber: `400${departments.length + 1}`,
      strategy: "Round Robin",
      timeout: "30s",
      fallback: "Voicemail",
    });
    setAddModalOpen(true);
  };

  const handleOpenEdit = (dept: any) => {
    setSelectedDept(dept);
    setFormData({
      name: dept.name,
      description: dept.priority && dept.priority !== "Standard Queue" ? dept.priority : "",
      strategy: dept.rawStrategy || "least_busy",
      status: dept.status ? dept.status.toLowerCase() : "active",
      timeout: String(parseInt(dept.timeout, 10) || 30),
      fallback: dept.fallback || "voicemail",
      primary_language: dept.primaryLanguage || "bn",
    } as any);
    setEditModalOpen(true);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !formData.name.trim()) return;
    setIsSubmitting(true);
    const fd = formData as any;
    try {
      await api.departments.create({
        name: formData.name.trim(),
        description: fd.description?.trim() || undefined,
        strategy: fd.strategy || "least_busy",
        status: fd.status || "active",
        metadata: {
          timeout: Math.max(5, Math.min(600, parseInt(fd.timeout, 10) || 30)),
          timeout_action: fd.fallback || "voicemail",
          primary_language: fd.primary_language || "bn",
        },
      } as any);
      await loadDepartments();
      setAddModalOpen(false);
      showToast(`Department "${formData.name}" created`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to create department", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !selectedDept || !formData.name.trim()) return;
    setIsSubmitting(true);
    const fd = formData as any;
    try {
      await api.departments.update(selectedDept.id, {
        name: formData.name.trim(),
        description: fd.description?.trim() || undefined,
        strategy: fd.strategy || "least_busy",
        status: fd.status || "active",
        metadata: {
          timeout: Math.max(5, Math.min(600, parseInt(fd.timeout, 10) || 30)),
          timeout_action: fd.fallback || "voicemail",
          primary_language: fd.primary_language || "bn",
        },
      } as any);
      await loadDepartments();
      setEditModalOpen(false);
      showToast(`Department "${formData.name}" updated`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to update department", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      await api.departments.delete(id);
      setDepartments((prev) => prev.filter((d) => d.id !== id));
      showToast(`Department "${name}" deleted`, "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete department", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* 1. Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <Network size={20} />
          </span>
          Departments
        </h1>

        <button
          onClick={handleOpenAdd}
          className="btn-gradient-primary text-white text-xs sm:text-sm px-4 py-2.5 rounded-full inline-flex items-center gap-2 font-bold shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer"
          type="button"
        >
          <Plus size={16} />
          <span>Add Department</span>
        </button>
      </div>

      {/* 2. Signature Metric Cards (Pure White in Light, Dark Grey in Dark, Purple Half Circle Watermark) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        {/* Metric 1 */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Active queues
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-purple-500/10 dark:bg-purple-500/20 flex items-center justify-center text-[#9a55ff] dark:text-[#c084fc]">
              <Network size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              {activeDepartments.length}
            </div>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Total agents
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Users size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              {allAgents.length}
            </div>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Average timeout
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-blue-500/10 dark:bg-sky-500/20 flex items-center justify-center text-blue-600 dark:text-sky-400">
              <Clock size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              {departments.length > 0
                ? `${Math.round(
                    departments.reduce(
                      (sum, d) => sum + (parseInt(String(d.timeout), 10) || 0),
                      0
                    ) / departments.length
                  )}s`
                : "0s"}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Departments Table with Expandable Details */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "750px" }}>
            <thead>
              <tr className="bg-surface-container-low/80 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                <th className="w-12 px-4 py-3 text-center"></th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Queue Number</th>
                <th className="px-5 py-3">Strategy</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {departments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-on-surface-variant text-sm font-medium">
                    No departments found.
                  </td>
                </tr>
              ) : (
                activeDepartments.map((dept) => {
                  const isExpanded = !!expandedDeptIds[dept.id];
                  return (
                    <React.Fragment key={dept.id}>
                      {/* Summary Row */}
                      <tr
                        onClick={() => toggleExpand(dept.id)}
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
                              {dept.strategy === "Round Robin" ? (
                                <RotateCw size={16} />
                              ) : (
                                <BellRing size={16} />
                              )}
                            </div>
                            <span className="font-bold text-sm text-on-surface group-hover:text-[#9a55ff] transition-colors">
                              {dept.name}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="font-mono text-xs sm:text-sm font-bold text-[#9a55ff] dark:text-[#da8cff]">
                            #{dept.queueNumber}
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-950 dark:text-zinc-100">
                            {dept.strategy === "Round Robin" ? (
                              <RotateCw size={14} className="text-[#9a55ff] shrink-0" />
                            ) : (
                              <BellRing size={14} className="text-[#9a55ff] shrink-0" />
                            )}
                            <span>{dept.strategy}</span>
                          </span>
                        </td>

                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-500 select-none">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>{dept.status}</span>
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(dept)}
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-[#9a55ff] hover:bg-surface-container transition cursor-pointer"
                              title="Edit Department"
                              aria-label="Edit Department"
                              type="button"
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              onClick={() => handleToggleDeptStatus(dept, "inactive")}
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-amber-500 hover:bg-amber-500/10 transition cursor-pointer"
                              title="Deactivate Department"
                              aria-label="Deactivate Department"
                              type="button"
                            >
                              <PowerOff size={15} />
                            </button>
                            <button
                              onClick={() => setDeptToDelete(dept)}
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                              title="Delete Department"
                              aria-label="Delete Department"
                              type="button"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Details Row */}
                      {isExpanded && (
                        <tr className="bg-surface-container-low/40">
                          <td colSpan={6} className="px-6 py-4 border-t border-outline-variant/15">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-4xl">
                              <div className="p-3 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800/80 shadow-2xs">
                                <span className="text-xs font-semibold text-on-surface-variant block">
                                  Strategy details
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-on-surface block mt-0.5">
                                  {dept.strategy}
                                </span>
                                <span className="text-xs text-on-surface-variant block mt-0.5">
                                  {dept.strategyDesc}
                                </span>
                              </div>

                              <div className="p-3 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800/80 shadow-2xs">
                                <span className="text-xs font-semibold text-on-surface-variant block">
                                  Timeout &amp; fallback
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-on-surface block mt-0.5">
                                  {dept.timeout} Timeout
                                </span>
                                <span className="text-xs text-on-surface-variant block mt-0.5">
                                  Fallback: {dept.fallback}
                                </span>
                              </div>

                              <div className="p-3 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800/80 shadow-2xs">
                                <span className="text-xs font-semibold text-on-surface-variant block">
                                  Priority &amp; queue
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-on-surface block mt-0.5">
                                  {dept.priority}
                                </span>
                                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold block mt-0.5">
                                  Queue Active ({dept.agentCount} Agents Assigned)
                                </span>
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

      {/* Non-Active Departments Toggle & Table */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowNonActiveDepts((prev) => !prev)}
          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          {showNonActiveDepts
            ? `Hide Non-Active Departments (${nonActiveDepartments.length})`
            : `Show Non-Active Departments (${nonActiveDepartments.length})`}
        </button>

        {showNonActiveDepts && (
          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-outline-variant/20 bg-surface-container-low/50">
              <h2 className="text-sm font-bold text-on-surface">
                Non-Active Departments ({nonActiveDepartments.length})
              </h2>
            </div>
            {nonActiveDepartments.length === 0 ? (
              <p className="px-5 py-4 text-xs text-on-surface-variant">No inactive or archived departments.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse" style={{ minWidth: "560px" }}>
                  <thead>
                    <tr className="bg-surface-container-low/80 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Strategy</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
                    {nonActiveDepartments.map((dept) => (
                      <tr key={dept.id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="px-5 py-3 font-bold text-on-surface">{dept.name}</td>
                        <td className="px-5 py-3 text-xs text-on-surface-variant">{dept.strategy}</td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                dept.status === "Inactive" ? "bg-amber-500" : "bg-zinc-400"
                              }`}
                            />
                            <span>{dept.status}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {dept.status === "Inactive" ? (
                            <button
                              type="button"
                              onClick={() => handleToggleDeptStatus(dept, "active")}
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-emerald-500 hover:bg-emerald-500/10 transition cursor-pointer"
                              title="Activate Department"
                              aria-label="Activate Department"
                            >
                              <Power size={15} />
                            </button>
                          ) : (
                            <span className="text-xs text-on-surface-variant">Archived</span>
                          )}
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

      {/* Add Department Modal */}
      {addModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="text-lg font-bold text-on-surface">
                Add Department
              </h3>
              <button
                onClick={() => setAddModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Department Name
                </label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Billing & Returns"
                  required
                  className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Ring Strategy
                  </label>
                  <select
                    value={(formData as any).strategy || "least_busy"}
                    onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option value="least_busy">Least Busy (Default)</option>
                    <option value="round_robin">Round Robin</option>
                    <option value="priority">Priority</option>
                    <option value="random">Random</option>
                    <option value="skill_based">Skill Based</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Primary Language
                  </label>
                  <select
                    value={(formData as any).primary_language || "bn"}
                    onChange={(e) => setFormData({ ...formData, primary_language: e.target.value } as any)}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option value="bn">Bangla (bn)</option>
                    <option value="en">English (en)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Timeout (seconds)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={600}
                    value={String(formData.timeout || "30").replace(/\D/g, "")}
                    onChange={(e) => setFormData({ ...formData, timeout: e.target.value.replace(/\D/g, "") })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm font-mono border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Timeout Action (Fallback)
                  </label>
                  <select
                    value={formData.fallback || "voicemail"}
                    onChange={(e) => setFormData({ ...formData, fallback: e.target.value })}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option value="voicemail">Voicemail</option>
                    <option value="hangup">Hangup</option>
                    <option value="callback_request">Callback Request</option>
                    <option value="external_transfer">External Transfer</option>
                    <option value="fallback_node">Fallback Node</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface mb-1">
                  Description (Optional)
                </label>
                <input
                  value={(formData as any).description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value } as any)}
                  placeholder="Primary support queue"
                  className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-gradient-primary px-5 py-2 rounded-full text-xs font-bold text-white shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Department Modal */}
      {editModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="text-lg font-bold text-on-surface">
                Edit Department
              </h3>
              <button
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Department Name
                </label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Ring Strategy
                  </label>
                  <select
                    value={(formData as any).strategy || "least_busy"}
                    onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option value="least_busy">Least Busy (Default)</option>
                    <option value="round_robin">Round Robin</option>
                    <option value="priority">Priority</option>
                    <option value="random">Random</option>
                    <option value="skill_based">Skill Based</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Primary Language
                  </label>
                  <select
                    value={(formData as any).primary_language || "bn"}
                    onChange={(e) => setFormData({ ...formData, primary_language: e.target.value } as any)}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option value="bn">Bangla (bn)</option>
                    <option value="en">English (en)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Timeout (seconds)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={600}
                    value={String(formData.timeout || "30").replace(/\D/g, "")}
                    onChange={(e) => setFormData({ ...formData, timeout: e.target.value.replace(/\D/g, "") })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm font-mono border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Timeout Action (Fallback)
                  </label>
                  <select
                    value={formData.fallback || "voicemail"}
                    onChange={(e) => setFormData({ ...formData, fallback: e.target.value })}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option value="voicemail">Voicemail</option>
                    <option value="hangup">Hangup</option>
                    <option value="callback_request">Callback Request</option>
                    <option value="external_transfer">External Transfer</option>
                    <option value="fallback_node">Fallback Node</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Description (Optional)
                </label>
                <input
                  value={(formData as any).description || ""}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value } as any)}
                  placeholder="Primary support queue"
                  className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-on-surface-variant hover:bg-surface-container transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-gradient-primary px-5 py-2 rounded-full text-xs font-bold text-white shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!deptToDelete}
        onClose={() => setDeptToDelete(null)}
        onConfirm={() => {
          if (deptToDelete) {
            handleDelete(deptToDelete.id, deptToDelete.name);
            setDeptToDelete(null);
          }
        }}
        title="Delete Department"
        description={`Are you sure you want to delete "${deptToDelete?.name}"? Calls to Queue #${deptToDelete?.queueNumber} will no longer be routed.`}
        confirmText="Delete Department"
        variant="danger"
        icon="delete"
      />
    </div>
  );
}
