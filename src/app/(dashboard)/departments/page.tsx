"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api } from "@/services/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
  Network,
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

  const loadDepartments = useCallback(async () => {
    if (!activeBusiness?.id) {
      setDepartments([]);
      return;
    }
    try {
      const items = await api.departments.list();
      setDepartments(
        items.map((d: any) => ({
          id: String(d.id),
          name: d.name || `Department #${d.id}`,
          queueNumber: String(d.metadata?.queue_number || d.queue_number || d.id),
          priority: d.description || "Standard Queue",
          strategy: d.ring_strategy === "ring_all" || d.strategy === "simultaneous" ? "Simultaneous Ring" : "Round Robin",
          strategyDesc: d.ring_strategy === "ring_all" || d.strategy === "simultaneous" ? "Ring all phones together" : "Distribute calls evenly",
          timeout: d.metadata?.timeout ? `${d.metadata.timeout}s` : "30s",
          fallback: d.metadata?.fallback || "Voicemail",
          agentCount: Number(d.agent_count ?? 0),
          status: d.is_active === false || d.status === "inactive" ? "Inactive" : "Active",
        }))
      );
    } catch {
      setDepartments([]);
    }
  }, [activeBusiness?.id]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [deptToDelete, setDeptToDelete] = useState<Department | null>(null);
  const [expandedDeptIds, setExpandedDeptIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (deptId: string) => {
    setExpandedDeptIds((prev) => ({
      ...prev,
      [deptId]: !prev[deptId],
    }));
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

  const handleOpenEdit = (dept: Department) => {
    setSelectedDept(dept);
    setFormData({
      name: dept.name,
      queueNumber: dept.queueNumber,
      strategy: dept.strategy,
      timeout: dept.timeout,
      fallback: dept.fallback,
    });
    setEditModalOpen(true);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !formData.name.trim()) return;
    setIsSubmitting(true);
    try {
      await api.departments.create({
        name: formData.name.trim(),
        strategy: formData.strategy === "Simultaneous Ring" ? "simultaneous" : "round_robin",
        status: "active",
        metadata: {
          queue_number: formData.queueNumber,
          timeout: parseInt(formData.timeout, 10) || 30,
          fallback: formData.fallback,
        },
      });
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
    try {
      await api.departments.update(selectedDept.id, {
        name: formData.name.trim(),
        strategy: formData.strategy === "Simultaneous Ring" ? "simultaneous" : "round_robin",
        metadata: {
          queue_number: formData.queueNumber,
          timeout: parseInt(formData.timeout, 10) || 30,
          fallback: formData.fallback,
        },
      });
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
              {departments.length}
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
              {departments.reduce((acc, d) => acc + d.agentCount, 0)}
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
                <th className="px-5 py-3">Agents</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {departments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-on-surface-variant text-sm font-medium">
                    No departments found.
                  </td>
                </tr>
              ) : (
                departments.map((dept) => {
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
                          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-surface-container-low border border-outline-variant/30 text-on-surface font-medium">
                            {dept.strategy}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 font-medium text-xs sm:text-sm text-on-surface">
                          {dept.agentCount} {dept.agentCount === 1 ? "Agent" : "Agents"}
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
                          <td colSpan={7} className="px-6 py-4 border-t border-outline-variant/15">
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
                    Queue Number
                  </label>
                  <input
                    value={formData.queueNumber}
                    onChange={(e) => setFormData({ ...formData, queueNumber: e.target.value })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm font-mono border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Ring Strategy
                  </label>
                  <select
                    value={formData.strategy}
                    onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option>Round Robin</option>
                    <option>Simultaneous Ring</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Timeout
                  </label>
                  <input
                    value={formData.timeout}
                    onChange={(e) => setFormData({ ...formData, timeout: e.target.value })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    Fallback Action
                  </label>
                  <input
                    value={formData.fallback}
                    onChange={(e) => setFormData({ ...formData, fallback: e.target.value })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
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
                    Queue Number
                  </label>
                  <input
                    value={formData.queueNumber}
                    onChange={(e) => setFormData({ ...formData, queueNumber: e.target.value })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm font-mono border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Ring Strategy
                  </label>
                  <select
                    value={formData.strategy}
                    onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
                    className="w-full bg-surface-container-low px-3 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  >
                    <option>Round Robin</option>
                    <option>Simultaneous Ring</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Timeout
                  </label>
                  <input
                    value={formData.timeout}
                    onChange={(e) => setFormData({ ...formData, timeout: e.target.value })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Fallback Action
                  </label>
                  <input
                    value={formData.fallback}
                    onChange={(e) => setFormData({ ...formData, fallback: e.target.value })}
                    className="w-full bg-surface-container-low px-3.5 py-2 rounded-xl text-sm border border-outline-variant/30 focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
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
