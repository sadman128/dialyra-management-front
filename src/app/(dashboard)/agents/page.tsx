"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api } from "@/services/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import ExtensionsPage from "../extensions/page";
import {
  Users,
  Plus,
  CheckCircle2,
  PhoneCall,
  Key,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  X,
  ChevronDown,
  Edit3,
  Power,
  PowerOff,
} from "lucide-react";

interface Agent {
  id: string;
  name: string;
  role: string;
  initials: string;
  email: string;
  department: string;
  extension: string;
  status: "Available" | "Busy" | "Offline";
  sipUser: string;
  sipSecret: string;
}

export default function AgentsPage() {
  const { activeBusiness, showToast } = useBusiness();

  const [activeTab, setActiveTab] = useState<"agents" | "extensions">("agents");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [availableExtensions, setAvailableExtensions] = useState<
    Array<{ id: string; number: string; displayName: string; isBound: boolean }>
  >([]);
  const [showCreateExt, setShowCreateExt] = useState(false);
  const [newExtForm, setNewExtForm] = useState({
    number: "",
    displayName: "",
    password: "",
    transport: "transport-udp",
    dtmfMode: "rfc4733",
  });
  const [departmentOptions, setDepartmentOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [eligibleUsers, setEligibleUsers] = useState<
    Array<{ id: number; full_name: string; email: string; already_agent: boolean; agent_id: number | null }>
  >([]);
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState({ fullName: "", email: "", password: "" });
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  const loadAgents = useCallback(async () => {
    if (!activeBusiness?.id) {
      setAgents([]);
      setDepartmentOptions([]);
      setEligibleUsers([]);
      return;
    }
    try {
      const [items, deptItems, userItems, extItems] = await Promise.all([
        api.agents.list(),
        api.departments.list().catch(() => []),
        api.agents.eligibleUsers().catch(() => []),
        api.extensions.list().catch(() => []),
      ]);
      setEligibleUsers(userItems);
      setAvailableExtensions(
        (Array.isArray(extItems) ? extItems : [])
          .filter((ex: any) => ex.is_active !== false)
          .map((ex: any) => ({
            id: String(ex.id),
            number: String(ex.extension_number || ex.extension || ex.id),
            displayName: String(ex.display_name || ex.sip_username || ""),
            isBound: Boolean(ex.agent_id || ex.user_id),
          }))
      );
      const depts = Array.isArray(deptItems)
        ? deptItems.map((d: any) => ({ id: String(d.id), name: String(d.name || `Department #${d.id}`).trim() }))
        : [];
      setDepartmentOptions(depts);
      const agentDeptMap = new Map<string, { id: string; name: string }>();
      await Promise.all(
        depts.map(async (dept) => {
          try {
            const rows = await api.departments.listAgents(dept.id);
            for (const r of Array.isArray(rows) ? rows : []) {
              const aid = String(r.agent_id ?? r.agent?.id ?? r.id ?? "");
              if (aid && !agentDeptMap.has(aid)) {
                agentDeptMap.set(aid, dept);
              }
            }
          } catch {
            // ignore
          }
        })
      );
      if (depts.length > 0) {
        setAgentForm((prev) =>
          depts.some((d) => d.id === prev.department) ? prev : { ...prev, department: depts[0].id }
        );
      }
      setAgents(
        [...items]
          .sort((a: any, b: any) => Number(a.id) - Number(b.id))
          .map((a: any) => {
            const name = String(a.name || `Agent #${a.id}`);
            const initials = name
              .split(" ")
              .map((n: string) => n[0])
              .join("")
              .toUpperCase()
              .substring(0, 2) || "AG";
            const rawAvail = String(a.availability_status || a.availability || "available").toLowerCase();
            const status: Agent["status"] =
              rawAvail === "busy" ? "Busy" : rawAvail === "offline" || rawAvail === "paused" ? "Offline" : "Available";
            const boundExts = (Array.isArray(extItems) ? extItems : [])
              .filter(
                (ex: any) =>
                  ex.is_active !== false &&
                  ((ex.agent_id && String(ex.agent_id) === String(a.id)) ||
                    (ex.user_id && a.user_id && String(ex.user_id) === String(a.user_id)))
              )
              .map((ex: any) => String(ex.extension || ex.extension_number || ""))
              .filter(Boolean);
            const fallbackExts = Array.isArray(a.extensions)
              ? a.extensions
                  .filter((ex: any) => ex.is_active !== false)
                  .map((ex: any) => String(ex.extension || ""))
                  .filter(Boolean)
              : [];
            const allBoundExts = boundExts.length > 0 ? boundExts : fallbackExts;
            return {
              id: String(a.id),
              name,
              role: a.metadata?.role || "Support Agent",
              initials,
              email: a.email || "",
              phone: a.phone || "",
              maxConcurrentCalls: Number(a.max_concurrent_calls ?? 1),
              accountStatus: String(a.status || "active").toLowerCase(),
              rawAvailability: rawAvail,
              departmentId: agentDeptMap.get(String(a.id))?.id || "",
              department: agentDeptMap.get(String(a.id))?.name || a.metadata?.department || "General",
              extension: allBoundExts.length > 0 ? allBoundExts.join(", ") : String(a.sip_extension || a.extension_id || "—"),
            status,
            sipUser: a.sip_username || `agent_${a.id}`,
            sipSecret: a.sip_secret || "Managed by Main Engine",
          };
        })
      );
    } catch {
      setAgents([]);
    }
  }, [activeBusiness?.id]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const [filterStatus, setFilterStatus] = useState<"all" | "Available" | "Busy" | "Offline">("all");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [sipModalOpen, setSipModalOpen] = useState(false);
  const [selectedAgentSip, setSelectedAgentSip] = useState<Agent | null>(null);
  const [pwdVisible, setPwdVisible] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState<Agent | null>(null);

  // Close modals on Escape
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAddModalOpen(false);
        setSipModalOpen(false);
        setAgentToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // New Agent Form
  const [agentForm, setAgentForm] = useState({
    userId: "",
    name: "",
    email: "",
    phone: "",
    role: "Support Agent",
    department: "Customer Support",
    extension: "",
    maxConcurrentCalls: 1,
  });

  const [showNonActiveAgents, setShowNonActiveAgents] = useState(false);
  const activeAgents = agents.filter((a: any) => (a.accountStatus || "active") === "active");
  const nonActiveAgents = agents.filter((a: any) => (a.accountStatus || "active") !== "active");

  const filteredAgents = activeAgents.filter(
    (a) => filterStatus === "all" || a.status === filterStatus
  );

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`Copied ${label}`, "info");
  };

  const handleOpenSipModal = (agent: Agent) => {
    setSelectedAgentSip(agent);
    setPwdVisible(false);
    setSipModalOpen(true);
  };

  const [busyAgentId, setBusyAgentId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChangeAvailability = async (
    id: string,
    apiStatus: "available" | "busy" | "offline" | "paused" | "after_call_work"
  ) => {
    if (busyAgentId === id) return;
    const current = agents.find((a) => a.id === id);
    if (!current) return;
    const uiStatus: Agent["status"] =
      apiStatus === "busy" ? "Busy" : apiStatus === "offline" || apiStatus === "paused" ? "Offline" : "Available";
    setBusyAgentId(id);
    try {
      await api.agents.setAvailability(id, apiStatus);
      setAgents((prev) =>
        prev.map((a: any) => (a.id === id ? { ...a, status: uiStatus, rawAvailability: apiStatus } : a))
      );
      showToast(`${current.name} is now ${apiStatus.replace(/_/g, " ")}`, "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to update agent availability", "error");
    } finally {
      setBusyAgentId(null);
    }
  };

  const handleToggleAccountStatus = async (ag: any, nextStatus: "active" | "inactive") => {
    try {
      await api.agents.update(ag.id, { status: nextStatus });
      await loadAgents();
      showToast(
        nextStatus === "inactive" ? `Agent "${ag.name}" deactivated.` : `Agent "${ag.name}" activated.`,
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Failed to update agent status.", "error");
    }
  };

  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [initialDeptId, setInitialDeptId] = useState<string>("");

  const openCreateAgentModal = () => {
    setEditingAgentId(null);
    setInitialDeptId("");
    setShowCreateUser(false);
    setShowCreateExt(false);
    setNewExtForm({ number: "", displayName: "", password: "", transport: "transport-udp", dtmfMode: "rfc4733" });
    setNewUserForm({ fullName: "", email: "", password: "" });
    const firstAvailable = eligibleUsers.find((u) => !u.already_agent);
    setAgentForm({
      userId: firstAvailable ? String(firstAvailable.id) : "",
      name: firstAvailable?.full_name || "",
      email: firstAvailable?.email || "",
      phone: "",
      role: "Support Agent",
      department: departmentOptions[0]?.id || "",
      extension: "",
      maxConcurrentCalls: 1,
    });
    setAddModalOpen(true);
  };

  const openEditAgentModal = (ag: Agent) => {
    setEditingAgentId(ag.id);
    const currentDeptId = String((ag as any).departmentId || "");
    setInitialDeptId(currentDeptId);
    setShowCreateUser(false);
    setAgentForm({
      userId: "",
      name: ag.name,
      email: ag.email,
      phone: (ag as any).phone || "",
      role: ag.role,
      department: currentDeptId,
      extension: ag.extension === "—" ? "" : ag.extension,
      maxConcurrentCalls: Number((ag as any).maxConcurrentCalls || 1),
    });
    setAddModalOpen(true);
  };

  const handleCreateAgentUser = async () => {
    if (isCreatingUser) return;
    if (!newUserForm.fullName.trim() || !newUserForm.email.trim() || !newUserForm.password) {
      showToast("Enter full name, email, and password for the new agent user.", "error");
      return;
    }
    setIsCreatingUser(true);
    try {
      const res = await api.agents.createUser({
        full_name: newUserForm.fullName.trim(),
        email: newUserForm.email.trim(),
        password: newUserForm.password,
      });
      const updatedUsers = await api.agents.eligibleUsers().catch(() => []);
      setEligibleUsers(updatedUsers);
      const createdId = res?.user?.id ? String(res.user.id) : "";
      setAgentForm((prev) => ({
        ...prev,
        userId: createdId || prev.userId,
        name: res?.user?.full_name || newUserForm.fullName.trim(),
        email: res?.user?.email || newUserForm.email.trim(),
      }));
      setShowCreateUser(false);
      setNewUserForm({ fullName: "", email: "", password: "" });
      showToast("Agent user account created and selected.", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to create agent user", "error");
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleAddAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !agentForm.name.trim()) return;
    if (!editingAgentId) {
      if (!agentForm.userId) {
        showToast("Please select an eligible agent user (or create one).", "error");
        return;
      }
      if (showCreateExt && !/^\d{2,16}$/.test(newExtForm.number.trim())) {
        showToast("New SIP Extension number must be 2 to 16 digits.", "error");
        return;
      }
      if (showCreateExt && !newExtForm.password.trim()) {
        showToast("SIP Password is required for the new extension.", "error");
        return;
      }
    }
    setIsSubmitting(true);
    try {
      if (editingAgentId) {
        await api.agents.update(editingAgentId, {
          name: agentForm.name.trim(),
          phone: agentForm.phone.trim() || undefined,
          max_concurrent_calls: Math.min(20, Math.max(1, Number(agentForm.maxConcurrentCalls) || 1)),
        } as any);
        if (agentForm.department !== initialDeptId) {
          if (initialDeptId) {
            await api.departments.removeAgent(initialDeptId, Number(editingAgentId)).catch(() => {});
          }
          if (agentForm.department) {
            await api.departments.addAgent(agentForm.department, Number(editingAgentId));
          }
        }
        showToast(`Agent "${agentForm.name.trim()}" updated`, "success");
      } else {
        let createdExtId: string | null = null;
        let sipExtNumber: string | undefined = undefined;

        if (showCreateExt) {
          const extNum = newExtForm.number.trim();
          const extRes: any = await api.extensions.create({
            extension: extNum,
            display_name: newExtForm.displayName.trim() || agentForm.name.trim(),
            ...(newExtForm.password.trim() ? { password: newExtForm.password.trim() } : {}),
            transport: newExtForm.transport,
            dtmf_mode: newExtForm.dtmfMode,
          } as any);
          createdExtId = extRes?.id ? String(extRes.id) : null;
          sipExtNumber = extNum;
        } else if (agentForm.extension) {
          const selectedExt = availableExtensions.find((ex) => ex.id === agentForm.extension);
          if (selectedExt) {
            createdExtId = selectedExt.id;
            sipExtNumber = selectedExt.number;
          }
        }

        const created: any = await api.agents.create({
          user_id: Number(agentForm.userId),
          name: agentForm.name.trim(),
          email: agentForm.email.trim() || undefined,
          phone: agentForm.phone.trim() || undefined,
          ...(sipExtNumber ? { sip_extension: sipExtNumber } : {}),
          max_concurrent_calls: Math.min(20, Math.max(1, Number(agentForm.maxConcurrentCalls) || 1)),
          availability_status: "offline",
          metadata: {
            role: agentForm.role,
            department: departmentOptions.find((d) => d.id === agentForm.department)?.name || "",
          },
        } as any);
        const createdAgentId = Number(created?.id || created?.agent_id);
        if (createdExtId && createdAgentId) {
          await api.extensions.bind(createdExtId, createdAgentId).catch(() => {});
        }
        if (agentForm.department && createdAgentId) {
          await api.departments.addAgent(agentForm.department, createdAgentId);
        }
        showToast(`Agent "${agentForm.name.trim()}" registered`, "success");
      }
      await loadAgents();
      setAddModalOpen(false);
      setEditingAgentId(null);
    } catch (err: any) {
      showToast(err?.message || "Failed to save agent", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAgent = async (id: string, name: string) => {
    if (busyAgentId === id) return;
    setBusyAgentId(id);
    try {
      await api.agents.delete(id);
      setAgents((prev) => prev.filter((a) => a.id !== id));
      showToast(`Agent "${name}" removed`, "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete agent", "error");
    } finally {
      setBusyAgentId(null);
    }
  };

  const availableCount = agents.filter((a) => a.status === "Available").length;

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* Top Tabs: Agents | Extensions */}
      <div className="flex items-center gap-1.5 bg-surface-container-low p-1.5 rounded-full w-fit border border-outline-variant/30">
        <button
          type="button"
          onClick={() => setActiveTab("agents")}
          className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === "agents"
              ? "btn-gradient-primary text-white shadow-xs"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          Agents
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("extensions")}
          className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeTab === "extensions"
              ? "btn-gradient-primary text-white shadow-xs"
              : "text-on-surface-variant hover:text-on-surface"
          }`}
        >
          Extensions
        </button>
      </div>

      {activeTab === "extensions" ? (
        <ExtensionsPage />
      ) : (
        <>
      {/* 1. Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <Users size={20} />
          </span>
          Agents
        </h1>

        <button
          onClick={openCreateAgentModal}
          className="btn-gradient-primary text-white text-xs sm:text-sm px-4 py-2.5 rounded-full inline-flex items-center gap-2 font-bold shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer"
          type="button"
        >
          <Plus size={16} />
          <span>Add Agent</span>
        </button>
      </div>

      {/* 2. Signature Metric Cards (Pure White Light, Dark Grey #141417, Purple Watermark) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1">
        {/* Metric 1: Total Agents */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Total agents
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#9a55ff]/10 dark:bg-[#9a55ff]/20 flex items-center justify-center text-[#9a55ff]">
              <Users size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              {agents.length}
            </div>
          </div>
        </div>

        {/* Metric 2: Available Now */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Available now
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              {availableCount}
            </div>
          </div>
        </div>

        {/* Metric 3: Active Extensions */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Active extensions
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-blue-500/10 dark:bg-sky-500/20 flex items-center justify-center text-blue-600 dark:text-sky-400">
              <PhoneCall size={14} />
            </span>
          </div>
          <div className="mt-1 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              {agents.length}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 bg-surface-container-low p-1.5 rounded-full w-fit border border-outline-variant/30">
        {(["all", "Available", "Busy", "Offline"] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
              filterStatus === st
                ? "btn-gradient-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            type="button"
          >
            {st === "all" ? `All (${agents.length})` : st}
          </button>
        ))}
      </div>

      {/* 4. Agents Table */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "750px" }}>
            <thead>
              <tr className="bg-surface-container-low/70 border-b border-outline-variant/20 text-on-surface-variant text-xs font-semibold">
                <th className="py-3 px-5">Agent</th>
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5">Extension</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5">Softphone</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {filteredAgents.map((ag) => (
                <tr key={ag.id} className="hover:bg-purple-500/[0.03] transition-colors">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-primary text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                        {ag.initials}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-on-surface">{ag.name}</span>
                        <span className="text-xs text-on-surface-variant font-medium">
                          {ag.email} / {ag.role}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <span className="px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant/30 text-on-surface text-xs font-semibold">
                      {ag.department}
                    </span>
                  </td>
                  <td className="py-4 px-5 font-mono font-bold text-[#9a55ff]">
                    Ext #{ag.extension}
                  </td>
                  <td className="py-4 px-5">
                    <select
                      value={(ag as any).rawAvailability || ag.status.toLowerCase()}
                      disabled={busyAgentId === ag.id}
                      onChange={(e) => handleChangeAvailability(ag.id, e.target.value as any)}
                      className="px-2.5 py-1 rounded-lg bg-surface-container-low border border-outline-variant/30 text-xs font-bold text-on-surface cursor-pointer disabled:opacity-50"
                    >
                      <option value="available">Available</option>
                      <option value="busy">Busy</option>
                      <option value="paused">Paused</option>
                      <option value="after_call_work">After Call Work</option>
                      <option value="offline">Offline</option>
                    </select>
                  </td>
                  <td className="py-4 px-5">
                    <button
                      onClick={() => handleOpenSipModal(ag)}
                      className="btn-gradient-info text-white text-xs px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 font-bold shadow-xs hover:shadow active:scale-95 transition-all cursor-pointer"
                      type="button"
                    >
                      <Key size={13} />
                      <span>Credentials</span>
                    </button>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEditAgentModal(ag)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-[#9a55ff] hover:bg-purple-500/10 transition cursor-pointer"
                        title="Edit Agent"
                        aria-label="Edit Agent"
                        type="button"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        onClick={() => handleToggleAccountStatus(ag, "inactive")}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-amber-500 hover:bg-amber-500/10 transition cursor-pointer"
                        title="Deactivate Agent"
                        aria-label="Deactivate Agent"
                        type="button"
                      >
                        <PowerOff size={15} />
                      </button>
                      <button
                        onClick={() => setAgentToDelete(ag)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                        title="Delete Agent"
                        aria-label="Delete Agent"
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

      {/* Non-Active Agents Toggle & Table */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowNonActiveAgents((prev) => !prev)}
          className="text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:underline underline-offset-4 transition-colors cursor-pointer"
        >
          {showNonActiveAgents
            ? `Hide Non-Active Agents (${nonActiveAgents.length})`
            : `Show Non-Active Agents (${nonActiveAgents.length})`}
        </button>

        {showNonActiveAgents && (
          <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-outline-variant/20 bg-surface-container-low/50">
              <h2 className="text-sm font-bold text-on-surface">
                Non-Active Agents ({nonActiveAgents.length})
              </h2>
            </div>
            {nonActiveAgents.length === 0 ? (
              <p className="px-5 py-4 text-xs text-on-surface-variant">No inactive, suspended, or deleted agents.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse" style={{ minWidth: "560px" }}>
                  <thead>
                    <tr className="bg-surface-container-low/80 text-on-surface-variant text-xs font-semibold border-b border-outline-variant/20">
                      <th className="px-5 py-3">Agent</th>
                      <th className="px-5 py-3">Extension</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
                    {nonActiveAgents.map((ag: any) => (
                      <tr key={ag.id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="px-5 py-3 font-bold text-on-surface">{ag.name}</td>
                        <td className="px-5 py-3 font-mono text-xs text-on-surface-variant">#{ag.extension}</td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface capitalize">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                ag.accountStatus === "inactive" ? "bg-amber-500" : "bg-zinc-400"
                              }`}
                            />
                            <span>{ag.accountStatus}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {ag.accountStatus === "inactive" || ag.accountStatus === "suspended" ? (
                            <button
                              type="button"
                              onClick={() => handleToggleAccountStatus(ag, "active")}
                              className="p-1.5 rounded-lg text-on-surface-variant hover:text-emerald-500 hover:bg-emerald-500/10 transition cursor-pointer"
                              title="Activate Agent"
                              aria-label="Activate Agent"
                            >
                              <Power size={15} />
                            </button>
                          ) : (
                            <span className="text-xs text-on-surface-variant">Deleted</span>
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

      {/* Add Agent Modal */}
      {addModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-5">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="text-lg font-bold text-on-surface">
                {editingAgentId ? "Edit Agent" : "Register Agent"}
              </h3>
              <button
                onClick={() => setAddModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddAgent} className="space-y-4 text-xs sm:text-sm">
              {!editingAgentId && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-on-surface font-semibold">
                      User Account (Agent Member)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCreateUser(!showCreateUser)}
                      className="text-xs font-bold text-[#9a55ff] hover:underline cursor-pointer"
                    >
                      {showCreateUser ? "Select Existing User" : "+ Create New Agent User"}
                    </button>
                  </div>

                  {showCreateUser ? (
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-2.5">
                      <input
                        type="text"
                        value={newUserForm.fullName}
                        onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                        placeholder="User Full Name"
                        className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 rounded-lg p-2 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                      />
                      <input
                        type="email"
                        value={newUserForm.email}
                        onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                        placeholder="user@example.com"
                        className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 rounded-lg p-2 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                      />
                      <input
                        type="password"
                        value={newUserForm.password}
                        onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                        placeholder="Password (min 8 chars, letter + number)"
                        className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 rounded-lg p-2 text-xs font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                      />
                      <button
                        type="button"
                        disabled={isCreatingUser}
                        onClick={handleCreateAgentUser}
                        className="w-full py-1.5 rounded-lg bg-[#9a55ff] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                      >
                        {isCreatingUser ? "Creating User..." : "Create & Select User"}
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <select
                        required
                        value={agentForm.userId}
                        onChange={(e) => {
                          const selected = eligibleUsers.find((u) => String(u.id) === e.target.value);
                          setAgentForm({
                            ...agentForm,
                            userId: e.target.value,
                            name: selected?.full_name || agentForm.name,
                            email: selected?.email || agentForm.email,
                          });
                        }}
                        className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] appearance-none pr-8 cursor-pointer"
                      >
                        <option value="">Select eligible agent user...</option>
                        {eligibleUsers.map((u) => (
                          <option key={u.id} value={String(u.id)} disabled={u.already_agent}>
                            {u.full_name} ({u.email}) — #{u.id}{u.already_agent ? " (Already Bound)" : ""}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={agentForm.name}
                  onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                  placeholder="e.g. Farhan Ali"
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    disabled={!!editingAgentId}
                    value={agentForm.email}
                    onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
                    placeholder="farhan@store.com"
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    maxLength={14}
                    value={agentForm.phone}
                    onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value.replace(/[^\d+]/g, "") })}
                    placeholder="+88017XXXXXXXX"
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-on-surface font-semibold">
                      SIP Extension <span className="text-on-surface-variant font-normal">(optional)</span>
                    </label>
                    {!editingAgentId && (
                      <button
                        type="button"
                        onClick={() => setShowCreateExt(!showCreateExt)}
                        className="text-[11px] font-bold text-[#9a55ff] hover:underline cursor-pointer"
                      >
                        {showCreateExt ? "Select Existing" : "+ Create New"}
                      </button>
                    )}
                  </div>
                  {editingAgentId ? (
                    <input
                      type="text"
                      disabled
                      value={agentForm.extension || "—"}
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface opacity-60"
                    />
                  ) : showCreateExt ? (
                    <input
                      type="text"
                      maxLength={16}
                      inputMode="numeric"
                      value={newExtForm.number}
                      onChange={(e) => setNewExtForm({ ...newExtForm, number: e.target.value.replace(/\D/g, "") })}
                      placeholder="New ext (e.g. 1005)"
                      className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                    />
                  ) : (
                    <div className="relative">
                      <select
                        value={agentForm.extension}
                        onChange={(e) => setAgentForm({ ...agentForm, extension: e.target.value })}
                        className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] appearance-none pr-8 cursor-pointer"
                      >
                        <option value="">None / Assign later</option>
                        {availableExtensions.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            #{ex.number}{ex.displayName ? ` — ${ex.displayName}` : ""}{ex.isBound ? " (Bound)" : ""}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Max Concurrent Calls
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={agentForm.maxConcurrentCalls}
                    onChange={(e) => setAgentForm({ ...agentForm, maxConcurrentCalls: Number(e.target.value) || 1 })}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
              </div>

              {!editingAgentId && showCreateExt && (
                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newExtForm.displayName}
                      onChange={(e) => setNewExtForm({ ...newExtForm, displayName: e.target.value })}
                      placeholder="Display Name (optional)"
                      className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 rounded-lg p-2 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                    />
                    <input
                      type="password"
                      required
                      value={newExtForm.password}
                      onChange={(e) => setNewExtForm({ ...newExtForm, password: e.target.value })}
                      placeholder="SIP Password (required)"
                      className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 rounded-lg p-2 text-xs font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newExtForm.transport}
                      onChange={(e) => setNewExtForm({ ...newExtForm, transport: e.target.value })}
                      className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 rounded-lg p-2 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                    >
                      <option value="transport-udp">UDP (transport-udp)</option>
                      <option value="transport-tcp">TCP (transport-tcp)</option>
                      <option value="transport-wss">WSS (transport-wss)</option>
                    </select>
                    <select
                      value={newExtForm.dtmfMode}
                      onChange={(e) => setNewExtForm({ ...newExtForm, dtmfMode: e.target.value })}
                      className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 rounded-lg p-2 text-xs font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                    >
                      <option value="rfc4733">RFC 4733 (Default)</option>
                      <option value="inband">Inband</option>
                      <option value="info">SIP INFO</option>
                      <option value="auto">Auto</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Department
                </label>
                <div className="relative">
                  <select
                    value={agentForm.department}
                    onChange={(e) => setAgentForm({ ...agentForm, department: e.target.value })}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] appearance-none pr-8 cursor-pointer"
                  >
                    <option value="">Unassigned</option>
                    {departmentOptions.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => { setAddModalOpen(false); setEditingAgentId(null); }}
                  className="px-4 py-2 rounded-full border border-outline-variant/30 text-on-surface hover:bg-surface-container font-semibold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-gradient-primary text-white font-bold text-xs px-5 py-2 rounded-full shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingAgentId ? "Save Changes" : "Register Agent"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SIP Softphone Credentials Modal */}
      {sipModalOpen && selectedAgentSip && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSipModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-5">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <div className="flex items-center gap-2">
                <Key size={18} className="text-[#9a55ff]" />
                <h3 className="text-base sm:text-lg font-bold text-on-surface">
                  SIP Softphone Credentials
                </h3>
              </div>
              <button
                onClick={() => setSipModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-on-surface-variant font-medium">
              Use these SIP WebRTC credentials to connect MicroSIP, ZoiPer, or the Dialyra Agent Softphone.
            </p>

            <div className="space-y-3 bg-surface-container-low p-4 rounded-xl border border-outline-variant/20 text-xs sm:text-sm">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">SIP Server / Proxy</span>
                <div className="flex items-center gap-1.5 font-mono font-bold text-on-surface">
                  <span>{process.env.NEXT_PUBLIC_SIP_SERVER_PROXY || "pbx.dialyra.com:5060"}</span>
                  <button
                    onClick={() => handleCopy(process.env.NEXT_PUBLIC_SIP_SERVER_PROXY || "pbx.dialyra.com:5060", "SIP Server")}
                    className="p-1 hover:text-[#9a55ff]"
                    title="Copy"
                  >
                    <Copy size={13} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">Username / Extension</span>
                <div className="flex items-center gap-1.5 font-mono font-bold text-on-surface">
                  <span>{selectedAgentSip.sipUser}</span>
                  <button
                    onClick={() => handleCopy(selectedAgentSip.sipUser, "SIP Username")}
                    className="p-1 hover:text-[#9a55ff]"
                    title="Copy"
                  >
                    <Copy size={13} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">Secret Password</span>
                <div className="flex items-center gap-1.5 font-mono font-bold text-on-surface">
                  <span>{pwdVisible ? selectedAgentSip.sipSecret : "••••••••••••"}</span>
                  <button
                    onClick={() => setPwdVisible(!pwdVisible)}
                    className="p-1 hover:text-[#9a55ff]"
                    title="Toggle"
                  >
                    {pwdVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  <button
                    onClick={() => handleCopy(selectedAgentSip.sipSecret, "SIP Secret")}
                    className="p-1 hover:text-[#9a55ff]"
                    title="Copy"
                  >
                    <Copy size={13} />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">Transport Protocol</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  WSS / TLS (Secure)
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setSipModalOpen(false)}
                className="btn-gradient-primary text-white font-bold text-xs px-5 py-2 rounded-full shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Agent Confirmation Modal */}
      <ConfirmModal
        isOpen={!!agentToDelete}
        onClose={() => setAgentToDelete(null)}
        onConfirm={() => {
          if (agentToDelete) {
            handleDeleteAgent(agentToDelete.id, agentToDelete.name);
            setAgentToDelete(null);
          }
        }}
        title="Delete Agent"
        description={`Are you sure you want to remove ${agentToDelete?.name}? Extension #${agentToDelete?.extension} will be unassigned and softphone access revoked.`}
        confirmText="Delete Agent"
        variant="danger"
        icon="delete"
      />
        </>
      )}
    </div>
  );
}
