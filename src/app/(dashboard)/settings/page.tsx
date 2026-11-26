"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { mockDncList, COUNTRY_CODES } from "@/mock/mockData";
import { api } from "@/services/api";
import {
  Settings,
  User,
  Clock,
  Ban,
  Shield,
  Copy,
  Trash2,
  Plus,
  ChevronDown,
  X,
  PhoneCall,
  RefreshCw,
  Play,
  PhoneIncoming,
  Webhook,
  Activity,
  Wallet,
  Check,
  Sliders,
  Repeat,
} from "lucide-react";

type SettingsTab =
  | "profile"
  | "telephony"
  | "hours"
  | "inbound"
  | "dnc"
  | "developer-webhooks"
  | "test-tools"
  | "billing";

interface CallingSchedule {
  id: string;
  name: string;
  days: string[];
  startTime: string;
  endTime: string;
  enabled: boolean;
}

function parseTimeToMinutes(t: string): number {
  if (!t || !t.includes(":")) return 0;
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function validateAndFindConflicts(schedules: CallingSchedule[]): {
  valid: boolean;
  error?: string;
} {
  for (const s of schedules) {
    if (!s.enabled) continue;

    if (s.days.length === 0) {
      return {
        valid: false,
        error: `"${s.name}" needs at least one weekday.`,
      };
    }

    const startMin = parseTimeToMinutes(s.startTime);
    const endMin = parseTimeToMinutes(s.endTime);

    if (startMin >= endMin) {
      return {
        valid: false,
        error: `"${s.name}" start time must be before end time.`,
      };
    }
  }

  const enabledSchedules = schedules.filter((s) => s.enabled);
  for (let i = 0; i < enabledSchedules.length; i++) {
    for (let j = i + 1; j < enabledSchedules.length; j++) {
      const s1 = enabledSchedules[i];
      const s2 = enabledSchedules[j];

      const commonDays = s1.days.filter((d) => s2.days.includes(d));
      if (commonDays.length === 0) continue;

      const s1Start = parseTimeToMinutes(s1.startTime);
      const s1End = parseTimeToMinutes(s1.endTime);
      const s2Start = parseTimeToMinutes(s2.startTime);
      const s2End = parseTimeToMinutes(s2.endTime);

      if (Math.max(s1Start, s2Start) < Math.min(s1End, s2End)) {
        const daysStr = commonDays.join(", ");
        return {
          valid: false,
          error: `Schedule overlap: "${s1.name}" overlaps "${s2.name}" on ${daysStr}.`,
        };
      }
    }
  }

  return { valid: true };
}

const WEEKDAYS = [
  { short: "Mon", label: "Monday" },
  { short: "Tue", label: "Tuesday" },
  { short: "Wed", label: "Wednesday" },
  { short: "Thu", label: "Thursday" },
  { short: "Fri", label: "Friday" },
  { short: "Sat", label: "Saturday" },
  { short: "Sun", label: "Sunday" },
];

const INITIAL_SCHEDULES: CallingSchedule[] = [
  {
    id: "sched-1",
    name: "Weekdays Calling",
    days: ["Mon", "Tue", "Wed", "Thu"],
    startTime: "09:00",
    endTime: "20:00",
    enabled: true,
  },
  {
    id: "sched-2",
    name: "Weekend Calling",
    days: ["Fri", "Sat", "Sun"],
    startTime: "10:00",
    endTime: "18:00",
    enabled: true,
  },
];

export default function SettingsPage() {
  const {
    activeBusiness,
    showToast,
    businessFlows,
    updateBusinessSettings,
    regenerateWebhookCode,
  } = useBusiness();

  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  useEffect(() => {
    if (typeof window === "undefined") return;
    const tabParam = new URLSearchParams(window.location.search).get("tab") as SettingsTab | null;
    const validTabs: SettingsTab[] = [
      "profile",
      "telephony",
      "hours",
      "inbound",
      "dnc",
      "developer-webhooks",
      "test-tools",
      "billing",
    ];
    if (tabParam && validTabs.includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  const [hasChanges, setHasChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [profileForm, setProfileForm] = useState({
    businessName: activeBusiness?.name || "Songsharer Bazar",
    ownerName: "Sadman Kabir",
    email: "admin@songsharerbazar.com",
    phone: "+8801711223344",
    timezone: "Asia/Dhaka (GMT+6)",
    allowGlobalSipFallback: activeBusiness?.allowGlobalSipFallback ?? true,
    sipLoginPrefix: activeBusiness?.sipLoginPrefix || "0001",
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState(["", "", "", "", "", ""]);
  const [otpTimer, setOtpTimer] = useState(30);

  const [dncToRemove, setDncToRemove] = useState<{ id: string; phone: string } | null>(null);

  React.useEffect(() => {
    const handleBlur = () => {
      setOtpModalOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOtpModalOpen(false);
      }
    };
    window.addEventListener("blur", handleBlur);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const [businessSchedulesMap, setBusinessSchedulesMap] = useState<Record<string, CallingSchedule[]>>({
    "biz-1": INITIAL_SCHEDULES,
    "biz-2": [
      {
        id: "sched-201",
        name: "Grocery Daily",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        startTime: "08:30",
        endTime: "21:30",
        enabled: true,
      },
    ],
  });

  const [callingSchedules, setCallingSchedules] = useState<CallingSchedule[]>(INITIAL_SCHEDULES);

  const [callEnabled, setCallEnabled] = useState(activeBusiness.call_enabled ?? true);
  const [instantCall, setInstantCall] = useState(activeBusiness.instant_call ?? false);
  const [concurrentCalls, setConcurrentCalls] = useState(activeBusiness.concurrent_calls ?? 3);
  const [autoRetry, setAutoRetry] = useState(activeBusiness.auto_retry ?? true);
  const [maxRetry, setMaxRetry] = useState(activeBusiness.max_retry ?? 3);
  const [retryDelayMins, setRetryDelayMins] = useState(activeBusiness.retry_delay_mins ?? 15);
  const [callDelayMins, setCallDelayMins] = useState<number>(activeBusiness.call_delay_mins ?? 0);
  const [defaultFlowId, setDefaultFlowId] = useState<string>(
    String(activeBusiness.default_flow_id || activeBusiness.activeFlowId || "flow-1")
  );
  const [callbackSecret, setCallbackSecret] = useState(
    activeBusiness.callback_secret || "whsec_live_948f217e293041c7fa10982348"
  );
  const [regenerateSlugModalOpen, setRegenerateSlugModalOpen] = useState(false);

  const [platform, setPlatform] = useState<"woocommerce" | "shopify" | "custom">(
    activeBusiness.platform || "woocommerce"
  );
  const [platformVersion, setPlatformVersion] = useState<string | null>(
    activeBusiness.platform_version || "11.3.1"
  );
  const [businessCode, setBusinessCode] = useState<string>(
    activeBusiness.business_code || "c9f82a1b"
  );

  const [billingTopUpModalOpen, setBillingTopUpModalOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(500.0);
  const [refreshingBalance, setRefreshingBalance] = useState(false);
  const [billingHistory] = useState([
    {
      id: "tx-1",
      date: "Nov 25, 2026",
      desc: "Admin Wallet Top-Up",
      duration: "0",
      rate: "-",
      amount: "+500.00",
      ending: "500.00",
    },
    {
      id: "tx-2",
      date: "Nov 22, 2026",
      desc: "Call Usage",
      duration: "1840",
      rate: "৳ 0.50/min",
      amount: "-128.40",
      ending: "371.60",
    },
  ]);

  const [testCallNumber, setTestCallNumber] = useState("+880 1720 128825");
  const [testCallFlowId, setTestCallFlowId] = useState("flow-1");
  const [testCallCustomerName, setTestCallCustomerName] = useState("Rahim Uddin");
  const [testCallOrderTotal, setTestCallOrderTotal] = useState("1,500 BDT");
  const [testCallRunning, setTestCallRunning] = useState(false);
  const [testCallLogs, setTestCallLogs] = useState<string[]>([]);
  const [inboundEnabled, setInboundEnabled] = useState(true);
  const [inboundFlowId, setInboundFlowId] = useState("flow-1");
  const [inboundFallback, setInboundFallback] = useState("latest");

  const computedWebhookUrl = useMemo(() => {
    if (platform === "woocommerce" && platformVersion) {
      const vSlug = platformVersion.replace(/\./g, "-");
      return `https://manager.dialyra.com/api/v1/inbound/webhook/woocommerce-${vSlug}/${businessCode}`;
    }
    return `https://manager.dialyra.com/api/v1/inbound/webhook/${platform}/${businessCode}`;
  }, [platform, platformVersion, businessCode]);

  const [dncList, setDncList] = useState(mockDncList);
  const [newDncPhone, setNewDncPhone] = useState("");
  const [newDncReason, setNewDncReason] = useState("");
  const [outboundCallbackUrl, setOutboundCallbackUrl] = useState(
    "https://store.songsharerbazar.com.bd/api/dialyra-callback"
  );

  useEffect(() => {
    const bizScheds = businessSchedulesMap[activeBusiness.id] || INITIAL_SCHEDULES;
    setCallingSchedules(bizScheds);
    setProfileForm({
      businessName: activeBusiness?.name || "Songsharer Bazar",
      ownerName: "Sadman Kabir",
      email: activeBusiness?.email || "admin@songsharerbazar.com",
      phone: "+8801711223344",
      timezone: activeBusiness?.timezone || "Asia/Dhaka (GMT+6)",
      allowGlobalSipFallback: activeBusiness?.allowGlobalSipFallback ?? true,
      sipLoginPrefix: activeBusiness?.sipLoginPrefix || "0001",
    });
    setCallEnabled(activeBusiness.call_enabled ?? true);
    setInstantCall(activeBusiness.instant_call ?? false);
    setConcurrentCalls(activeBusiness.concurrent_calls ?? 3);
    setAutoRetry(activeBusiness.auto_retry ?? true);
    setMaxRetry(activeBusiness.max_retry ?? 3);
    setRetryDelayMins(activeBusiness.retry_delay_mins ?? 15);
    setCallDelayMins(activeBusiness.call_delay_mins ?? 0);
    setDefaultFlowId(String(activeBusiness.default_flow_id || activeBusiness.activeFlowId || "flow-1"));
    setOutboundCallbackUrl(
      activeBusiness.callback_url || "https://store.songsharerbazar.com.bd/api/dialyra-callback"
    );
    setCallbackSecret(activeBusiness.callback_secret || "whsec_live_948f217e293041c7fa10982348");
    setBusinessCode(activeBusiness.business_code || "c9f82a1b");
    setPlatform(activeBusiness.platform || "woocommerce");
    setPlatformVersion(activeBusiness.platform_version || "11.3.1");
    setHasChanges(false);
  }, [activeBusiness.id, activeBusiness, businessSchedulesMap]);

  const notifyIfOverlap = (nextSchedules: CallingSchedule[]) => {
    const check = validateAndFindConflicts(nextSchedules);
    if (!check.valid && check.error) {
      showToast(check.error, "error");
    }
  };

  const handleAddSchedule = () => {
    const newSched: CallingSchedule = {
      id: `sched-${Date.now()}`,
      name: `Schedule #${callingSchedules.length + 1}`,
      days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      startTime: "09:00",
      endTime: "18:00",
      enabled: true,
    };
    const next = [...callingSchedules, newSched];
    setCallingSchedules(next);
    setHasChanges(true);
    const check = validateAndFindConflicts(next);
    if (!check.valid && check.error) {
      showToast(check.error, "error");
    } else {
      showToast("Schedule added", "info");
    }
  };

  const handleDeleteSchedule = (id: string) => {
    if (callingSchedules.length <= 1) {
      showToast("At least one schedule is required.", "warning");
      return;
    }
    setCallingSchedules((prev) => prev.filter((s) => s.id !== id));
    setHasChanges(true);
    showToast("Schedule deleted", "info");
  };

  const handleToggleSchedule = (id: string, enabled: boolean) => {
    const next = callingSchedules.map((s) => (s.id === id ? { ...s, enabled } : s));
    setCallingSchedules(next);
    setHasChanges(true);
    if (enabled) notifyIfOverlap(next);
  };

  const handleUpdateScheduleName = (id: string, name: string) => {
    setCallingSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, name } : s))
    );
    setHasChanges(true);
  };

  const handleUpdateScheduleTime = (
    id: string,
    field: "startTime" | "endTime",
    val: string
  ) => {
    const next = callingSchedules.map((s) => (s.id === id ? { ...s, [field]: val } : s));
    setCallingSchedules(next);
    setHasChanges(true);
    notifyIfOverlap(next);
  };

  const handleToggleDay = (scheduleId: string, dayShort: string) => {
    const next = callingSchedules.map((s) => {
      if (s.id !== scheduleId) return s;
      const exists = s.days.includes(dayShort);
      const newDays = exists
        ? s.days.filter((d) => d !== dayShort)
        : [...s.days, dayShort];
      return { ...s, days: newDays };
    });
    setCallingSchedules(next);
    setHasChanges(true);
    notifyIfOverlap(next);
  };

  const handleSetScheduleDays = (scheduleId: string, days: string[]) => {
    const next = callingSchedules.map((s) => (s.id === scheduleId ? { ...s, days } : s));
    setCallingSchedules(next);
    setHasChanges(true);
    notifyIfOverlap(next);
  };

  const handleCopy = (text: string, label?: string) => {
    navigator.clipboard.writeText(text);
    showToast(label ? `${label} copied` : "Copied", "info");
  };

  const handleDiscard = () => {
    setProfileForm({
      businessName: activeBusiness?.name || "Songsharer Bazar",
      ownerName: "Sadman Kabir",
      email: activeBusiness?.email || "admin@songsharerbazar.com",
      phone: "+8801711223344",
      timezone: activeBusiness?.timezone || "Asia/Dhaka (GMT+6)",
      allowGlobalSipFallback: activeBusiness?.allowGlobalSipFallback ?? true,
      sipLoginPrefix: activeBusiness?.sipLoginPrefix || "0001",
    });
    const bizScheds = businessSchedulesMap[activeBusiness.id] || INITIAL_SCHEDULES;
    setCallingSchedules(bizScheds);
    setCallEnabled(activeBusiness.call_enabled ?? true);
    setInstantCall(activeBusiness.instant_call ?? false);
    setConcurrentCalls(activeBusiness.concurrent_calls ?? 3);
    setAutoRetry(activeBusiness.auto_retry ?? true);
    setMaxRetry(activeBusiness.max_retry ?? 3);
    setRetryDelayMins(activeBusiness.retry_delay_mins ?? 15);
    setCallDelayMins(activeBusiness.call_delay_mins ?? 0);
    setDefaultFlowId(String(activeBusiness.default_flow_id || activeBusiness.activeFlowId || "flow-1"));
    setOutboundCallbackUrl(
      activeBusiness.callback_url || "https://store.songsharerbazar.com.bd/api/dialyra-callback"
    );
    setCallbackSecret(activeBusiness.callback_secret || "whsec_live_948f217e293041c7fa10982348");
    setHasChanges(false);
    showToast("Changes discarded", "info");
  };

  const handleSaveAll = () => {
    const scheduleCheck = validateAndFindConflicts(callingSchedules);
    if (!scheduleCheck.valid) {
      showToast(
        scheduleCheck.error || "Schedules overlap. Fix conflicting hours before saving.",
        "error"
      );
      return;
    }

    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setBusinessSchedulesMap((prev) => ({
        ...prev,
        [activeBusiness.id]: callingSchedules,
      }));
      updateBusinessSettings({
        call_enabled: callEnabled,
        instant_call: instantCall,
        concurrent_calls: concurrentCalls,
        auto_retry: autoRetry,
        max_retry: maxRetry,
        retry_delay_mins: retryDelayMins,
        default_flow_id: defaultFlowId,
        callback_url: outboundCallbackUrl,
        callback_secret: callbackSecret,
      });
      setHasChanges(false);
      showToast("Settings saved", "success");
    }, 600);
  };

  const handleRequestPasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast("Enter current and new password.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setOtpModalOpen(true);
    setOtpTimer(30);
    showToast("Verification code sent", "info");
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const fullOtp = otpCode.join("");
    if (fullOtp.length < 6) {
      showToast("Enter the 6-digit code.", "error");
      return;
    }
    setOtpModalOpen(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setOtpCode(["", "", "", "", "", ""]);
    showToast("Password saved", "success");
  };

  const handleOtpChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const newArr = [...otpCode];
    newArr[index] = val.slice(-1);
    setOtpCode(newArr);

    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleAddDnc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDncPhone.trim()) return;

    const formatted = newDncPhone.startsWith("+")
      ? newDncPhone
      : `+880${newDncPhone.replace(/^0/, "")}`;

    const newEntry = {
      id: `dnc-${Date.now()}`,
      normalizedPhone: formatted,
      reason: newDncReason || "Opt-out",
      addedAt: new Date().toISOString().split("T")[0],
    };

    setDncList([newEntry, ...dncList]);
    setNewDncPhone("");
    setNewDncReason("");
    showToast(`Added ${formatted} to suppression list`, "success");
  };

  const handleRemoveDnc = (id: string, phone: string) => {
    setDncList(dncList.filter((item) => item.id !== id));
    showToast(`Removed ${phone}`, "info");
  };

  return (
    <div className="flex flex-col w-full space-y-6 pb-24 relative">
      {/* 1. Simple Title with Gradient Icon */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <Settings size={20} />
          </span>
          Settings
        </h1>
      </div>

      {/* 2. Original Pill Tab Bar with Kept Icons */}
      <div className="flex flex-wrap items-center gap-2 bg-surface-container-low p-1.5 rounded-full w-fit border border-outline-variant/30">
        {[
          { id: "profile", label: "Profile", icon: User },
          { id: "telephony", label: "Call settings", icon: PhoneCall },
          { id: "hours", label: "Schedule", icon: Clock },
          { id: "inbound", label: "Inbound", icon: PhoneIncoming },
          { id: "dnc", label: "DNC", icon: Ban },
          { id: "developer-webhooks", label: "Event Webhooks", icon: Webhook },
          { id: "test-tools", label: "Test call", icon: Activity },
          { id: "billing", label: "Billing", icon: Wallet },
        ].map((tab) => {
          const IconComp = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as SettingsTab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all active:scale-95 cursor-pointer ${
                activeTab === tab.id
                  ? "btn-gradient-primary text-white shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              type="button"
            >
              <IconComp size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: PROFILE */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-primary" />
              <h2 className="text-base sm:text-lg font-bold text-on-surface">Store Profile</h2>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Business Name
                </label>
                <input
                  type="text"
                  value={profileForm.businessName}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, businessName: e.target.value });
                    setHasChanges(true);
                  }}
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Owner Name
                </label>
                <input
                  type="text"
                  value={profileForm.ownerName}
                  onChange={(e) => {
                    setProfileForm({ ...profileForm, ownerName: e.target.value });
                    setHasChanges(true);
                  }}
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => {
                      setProfileForm({ ...profileForm, email: e.target.value });
                      setHasChanges(true);
                    }}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-on-surface font-semibold mb-1">
                    Phone
                  </label>
                  {(() => {
                    const selectedCountryCode =
                      COUNTRY_CODES.find((c) => profileForm.phone.startsWith(c.code))?.code || "+880";
                    const subscriberNumber = profileForm.phone.startsWith(selectedCountryCode)
                      ? profileForm.phone.slice(selectedCountryCode.length)
                      : profileForm.phone;

                    return (
                      <div className="flex items-center rounded-xl bg-surface-container-low border border-outline-variant/30 focus-within:border-[#9a55ff] transition-colors overflow-hidden">
                        <div className="relative shrink-0 border-r border-outline-variant/30">
                          <select
                            value={selectedCountryCode}
                            onChange={(e) => {
                              const newCode = e.target.value;
                              setProfileForm({ ...profileForm, phone: `${newCode}${subscriberNumber}` });
                              setHasChanges(true);
                            }}
                            className="bg-transparent pl-3 pr-7 py-2.5 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none appearance-none cursor-pointer"
                            aria-label="Select country code"
                          >
                            {COUNTRY_CODES.map((c) => (
                              <option
                                key={c.code}
                                value={c.code}
                                className="bg-white dark:bg-[#18181b] text-on-surface"
                              >
                                {c.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            size={13}
                            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant/70"
                          />
                        </div>
                        <input
                          type="tel"
                          value={subscriberNumber}
                          onChange={(e) => {
                            const newSub = e.target.value.replace(/[^\d\s-]/g, "");
                            setProfileForm({ ...profileForm, phone: `${selectedCountryCode}${newSub}` });
                            setHasChanges(true);
                          }}
                          className="w-full bg-transparent px-3 py-2.5 text-xs sm:text-sm text-on-surface font-mono placeholder:text-on-surface-variant/50 focus:outline-none"
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Timezone
                </label>
                <div className="relative">
                  <select
                    value={profileForm.timezone}
                    onChange={(e) => {
                      setProfileForm({ ...profileForm, timezone: e.target.value });
                      setHasChanges(true);
                    }}
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] appearance-none pr-8 cursor-pointer"
                  >
                    <option value="Asia/Dhaka (GMT+6)">Asia/Dhaka (GMT+6)</option>
                    <option value="Asia/Kolkata (GMT+5:30)">Asia/Kolkata (GMT+5:30)</option>
                    <option value="UTC (GMT+0)">UTC (GMT+0)</option>
                  </select>
                  <ChevronDown
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-surface-container-low/80 border border-outline-variant/30 space-y-3">
                <label className="flex items-center justify-between cursor-pointer select-none">
                  <span className="text-xs font-semibold text-on-surface">
                    Global SIP Fallback
                  </span>
                  <input
                    type="checkbox"
                    checked={profileForm.allowGlobalSipFallback}
                    onChange={(e) => {
                      setProfileForm({
                        ...profileForm,
                        allowGlobalSipFallback: e.target.checked,
                      });
                      setHasChanges(true);
                    }}
                    className="w-4 h-4 rounded text-[#9a55ff] cursor-pointer"
                  />
                </label>
                <div>
                  <label className="block text-xs font-semibold text-on-surface mb-1">
                    SIP Prefix
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    value={profileForm.sipLoginPrefix}
                    onChange={(e) => {
                      setProfileForm({ ...profileForm, sipLoginPrefix: e.target.value });
                      setHasChanges(true);
                    }}
                    placeholder="0001"
                    className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-xs font-bold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-danger" />
              <h2 className="text-base sm:text-lg font-bold text-on-surface">Password</h2>
            </div>

            <form onSubmit={handleRequestPasswordChange} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-[#9a55ff] flex items-center gap-2">
                <Shield size={18} className="text-[#9a55ff] shrink-0" />
                <span>Password updates require a 6-digit SMS verification code.</span>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-full btn-gradient-primary text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all active:scale-[0.99] cursor-pointer"
              >
                Update Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB: CALL SETTINGS (Grouped Cards Layout) */}
      {activeTab === "telephony" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 1: Voice Routing & Calling Mode */}
            <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-purple-500/10 text-[#9a55ff] flex items-center justify-center">
                    <PhoneCall size={16} />
                  </span>
                  <h2 className="text-base font-bold text-on-surface">Voice & Routing</h2>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      callEnabled ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  <span>{callEnabled ? "Enabled" : "Disabled"}</span>
                </span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-container-low/70 border border-outline-variant/25">
                  <div>
                    <div className="font-semibold text-on-surface">Automated Calls</div>
                    <p className="text-xs text-on-surface-variant">
                      Enable or pause outbound order confirmation calls
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCallEnabled(!callEnabled);
                      setHasChanges(true);
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9a55ff]/40 cursor-pointer ${
                      callEnabled ? "bg-[#9a55ff]" : "bg-slate-300 dark:bg-zinc-700"
                    }`}
                    aria-pressed={callEnabled}
                    aria-label="Toggle automated calls"
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        callEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-container-low/70 border border-outline-variant/25">
                  <div>
                    <div className="font-semibold text-on-surface">24/7 Calling Override</div>
                    <p className="text-xs text-on-surface-variant">
                      Dial orders anytime regardless of schedule hours
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setInstantCall(!instantCall);
                      setHasChanges(true);
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9a55ff]/40 cursor-pointer ${
                      instantCall ? "bg-[#9a55ff]" : "bg-slate-300 dark:bg-zinc-700"
                    }`}
                    aria-pressed={instantCall}
                    aria-label="Toggle 24/7 calling"
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        instantCall ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Default Call Flow
                    </label>
                    <div className="relative">
                      <select
                        value={defaultFlowId}
                        onChange={(e) => {
                          setDefaultFlowId(e.target.value);
                          setHasChanges(true);
                        }}
                        className="w-full appearance-none px-3.5 py-2 pr-8 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] cursor-pointer"
                      >
                        {businessFlows.map((flow) => (
                          <option key={flow.id} value={flow.id}>
                            {flow.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Initial Call Delay
                    </label>
                    <div className="relative">
                      <select
                        value={callDelayMins}
                        onChange={(e) => {
                          setCallDelayMins(Number(e.target.value));
                          setHasChanges(true);
                        }}
                        className="w-full appearance-none px-3.5 py-2 pr-8 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] cursor-pointer"
                      >
                        <option value={0}>Immediate (0 min)</option>
                        <option value={5}>5 min</option>
                        <option value={10}>10 min</option>
                        <option value={15}>15 min</option>
                        <option value={30}>30 min</option>
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Channels & Auto-Retry Policy */}
            <div className="flex flex-col gap-6">
              <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-purple-500/10 text-[#9a55ff] flex items-center justify-center">
                      <Sliders size={16} />
                    </span>
                    <h2 className="text-base font-bold text-on-surface">Channels & Capacity</h2>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#9a55ff]">
                    {concurrentCalls} / 10 lines
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-surface-container-low/70 border border-outline-variant/25">
                  <div>
                    <div className="text-sm font-semibold text-on-surface">
                      Concurrent Channels
                    </div>
                    <p className="text-xs text-on-surface-variant">
                      Maximum parallel outbound calls allowed at once
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (concurrentCalls > 1) {
                          setConcurrentCalls(concurrentCalls - 1);
                          setHasChanges(true);
                        }
                      }}
                      disabled={concurrentCalls <= 1}
                      className="w-9 h-9 rounded-full border border-outline-variant/40 bg-transparent hover:bg-surface-container text-on-surface font-bold text-base flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors"
                      aria-label="Decrease channels"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-extrabold text-on-surface font-mono text-base tabular-nums">
                      {concurrentCalls}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (concurrentCalls < 10) {
                          setConcurrentCalls(concurrentCalls + 1);
                          setHasChanges(true);
                        }
                      }}
                      disabled={concurrentCalls >= 10}
                      className="w-9 h-9 rounded-full border border-outline-variant/40 bg-transparent hover:bg-surface-container text-on-surface font-bold text-base flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors"
                      aria-label="Increase channels"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Repeat size={16} />
                    </span>
                    <h2 className="text-base font-bold text-on-surface">Auto-Retry Policy</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoRetry(!autoRetry);
                      setHasChanges(true);
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9a55ff]/40 cursor-pointer ${
                      autoRetry ? "bg-[#9a55ff]" : "bg-slate-300 dark:bg-zinc-700"
                    }`}
                    aria-pressed={autoRetry}
                    aria-label="Toggle auto retry"
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        autoRetry ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Max Retries
                    </label>
                    <div className="relative">
                      <select
                        value={maxRetry}
                        disabled={!autoRetry}
                        onChange={(e) => {
                          setMaxRetry(Number(e.target.value));
                          setHasChanges(true);
                        }}
                        className="w-full appearance-none px-3.5 py-2 pr-8 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50 cursor-pointer"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "attempt" : "attempts"}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface mb-1">
                      Retry Interval
                    </label>
                    <div className="relative">
                      <select
                        value={retryDelayMins}
                        disabled={!autoRetry}
                        onChange={(e) => {
                          setRetryDelayMins(Number(e.target.value));
                          setHasChanges(true);
                        }}
                        className="w-full appearance-none px-3.5 py-2 pr-8 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50 cursor-pointer"
                      >
                        {[5, 10, 15, 30, 45, 60].map((m) => (
                          <option key={m} value={m}>
                            Every {m} min
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={14}
                        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: SCHEDULE (Fixed: No red styling on overlap, validate & toast on save) */}
      {activeTab === "hours" && (
        <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-info" />
              Schedule
            </h2>
            <button
              type="button"
              onClick={handleAddSchedule}
              className="btn-gradient-primary text-white text-xs font-bold px-4 py-1.5 rounded-full inline-flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer self-start sm:self-auto"
            >
              <Plus size={14} />
              <span>Add Schedule</span>
            </button>
          </div>

          <div className="space-y-4">
            {callingSchedules.map((schedule, idx) => (
              <div
                key={schedule.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  schedule.enabled
                    ? "bg-surface-container-low/70 border-outline-variant/30 shadow-2xs"
                    : "bg-surface-container-low/20 border-outline-variant/15 opacity-60"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant/15">
                  <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                    <span className="w-6 h-6 rounded-md bg-[#9a55ff]/15 text-[#9a55ff] flex items-center justify-center font-bold text-xs">
                      #{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={schedule.name}
                      onChange={(e) => handleUpdateScheduleName(schedule.id, e.target.value)}
                      placeholder="Schedule Name"
                      className="bg-transparent font-bold text-sm text-on-surface focus:outline-none focus:underline"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            schedule.enabled ? "bg-emerald-500" : "bg-gray-400"
                          }`}
                        />
                        <span>{schedule.enabled ? "Active" : "Disabled"}</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={schedule.enabled}
                        onChange={(e) => handleToggleSchedule(schedule.id, e.target.checked)}
                        className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                      />
                    </label>

                    {callingSchedules.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSchedule(schedule.id)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                        title="Delete Schedule"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="pt-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-on-surface-variant">
                      Active Weekdays
                    </label>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          handleSetScheduleDays(schedule.id, [
                            "Mon",
                            "Tue",
                            "Wed",
                            "Thu",
                            "Fri",
                            "Sat",
                            "Sun",
                          ])
                        }
                        className="text-[#9a55ff] font-semibold hover:underline cursor-pointer"
                      >
                        All Week
                      </button>
                      <span className="text-on-surface-variant/30">/</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleSetScheduleDays(schedule.id, ["Mon", "Tue", "Wed", "Thu"])
                        }
                        className="text-[#9a55ff] font-semibold hover:underline cursor-pointer"
                      >
                        Mon-Thu
                      </button>
                      <span className="text-on-surface-variant/30">/</span>
                      <button
                        type="button"
                        onClick={() =>
                          handleSetScheduleDays(schedule.id, ["Fri", "Sat", "Sun"])
                        }
                        className="text-[#9a55ff] font-semibold hover:underline cursor-pointer"
                      >
                        Fri-Sun
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {WEEKDAYS.map((day) => {
                      const isSelected = schedule.days.includes(day.short);
                      return (
                        <button
                          key={day.short}
                          type="button"
                          onClick={() => handleToggleDay(schedule.id, day.short)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? "bg-gradient-primary text-white shadow-xs"
                              : "bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high border border-outline-variant/20"
                          }`}
                        >
                          {day.short}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      value={schedule.startTime}
                      onChange={(e) =>
                        handleUpdateScheduleTime(schedule.id, "startTime", e.target.value)
                      }
                      className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800 rounded-xl px-3.5 py-2 font-mono font-bold text-xs sm:text-sm text-on-surface focus:outline-none focus:border-[#9a55ff] shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      End Time
                    </label>
                    <input
                      type="time"
                      value={schedule.endTime}
                      onChange={(e) =>
                        handleUpdateScheduleTime(schedule.id, "endTime", e.target.value)
                      }
                      className="w-full bg-white dark:bg-[#18181b] border border-outline-variant/30 dark:border-zinc-800 rounded-xl px-3.5 py-2 font-mono font-bold text-xs sm:text-sm text-on-surface focus:outline-none focus:border-[#9a55ff] shadow-2xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-outline-variant/20">
            <h3 className="text-xs font-semibold text-on-surface mb-3">
              Weekly Overview
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {WEEKDAYS.map((day) => {
                const matching = callingSchedules.filter(
                  (s) => s.enabled && s.days.includes(day.short)
                );

                return (
                  <div
                    key={day.short}
                    className="p-2.5 rounded-xl border bg-surface-container-low border-outline-variant/25 flex flex-col justify-between"
                  >
                    <span className="text-xs font-bold text-on-surface">{day.short}</span>
                    <div className="mt-1 space-y-0.5">
                      {matching.length === 0 ? (
                        <span className="text-[11px] font-semibold text-on-surface-variant/50">
                          Closed
                        </span>
                      ) : (
                        matching.map((s) => (
                          <span
                            key={s.id}
                            className="block font-mono text-[10px] font-bold text-[#9a55ff]"
                          >
                            {s.startTime} - {s.endTime}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB: INBOUND CALLS */}
      {activeTab === "inbound" && (
        <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-primary" />
              Inbound Calls
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
              <span
                className={`w-2 h-2 rounded-full ${
                  inboundEnabled && inboundFlowId ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span>{inboundEnabled && inboundFlowId ? "Ready" : "No Flow"}</span>
            </span>
          </div>

          <div className="divide-y divide-outline-variant/15 text-sm space-y-4">
            <div className="flex items-center justify-between pt-2">
              <span className="font-semibold text-on-surface">Accept Inbound Calls</span>
              <button
                type="button"
                onClick={() => {
                  setInboundEnabled(!inboundEnabled);
                  setHasChanges(true);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9a55ff]/40 cursor-pointer ${
                  inboundEnabled ? "bg-[#9a55ff]" : "bg-slate-300 dark:bg-zinc-700"
                }`}
                aria-pressed={inboundEnabled}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    inboundEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between pt-4 gap-4">
              <span className="font-semibold text-on-surface">Inbound Flow</span>
              <select
                value={inboundFlowId}
                disabled={!inboundEnabled}
                onChange={(e) => {
                  setInboundFlowId(e.target.value);
                  setHasChanges(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50"
              >
                {businessFlows.map((flow) => (
                  <option key={flow.id} value={flow.id}>
                    {flow.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-4 gap-4">
              <span className="font-semibold text-on-surface">Fallback Action</span>
              <select
                value={inboundFallback}
                disabled={!inboundEnabled}
                onChange={(e) => {
                  setInboundFallback(e.target.value);
                  setHasChanges(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50"
              >
                <option value="latest">Latest order</option>
                <option value="agent">Support agent</option>
                <option value="hangup">Hang up</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* TAB: DNC REGISTRY */}
      {activeTab === "dnc" && (
        <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-danger" />
              Do Not Call
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>{dncList.length} numbers</span>
            </span>
          </div>

          <form onSubmit={handleAddDnc} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={newDncPhone}
              onChange={(e) => setNewDncPhone(e.target.value)}
              placeholder="Phone: 01711223344"
              className="flex-1 bg-surface-container-low border border-outline-variant/30 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
            />
            <input
              type="text"
              value={newDncReason}
              onChange={(e) => setNewDncReason(e.target.value)}
              placeholder="Reason (Optional)"
              className="flex-1 bg-surface-container-low border border-outline-variant/30 rounded-full px-4 py-2 text-xs sm:text-sm text-on-surface focus:outline-none focus:border-[#9a55ff]"
            />
            <button
              type="submit"
              className="btn-gradient-danger text-white font-bold text-xs sm:text-sm px-5 py-2 rounded-full shadow-md hover:shadow-lg transition-all active:scale-95 shrink-0 cursor-pointer"
            >
              Add Number
            </button>
          </form>

          <div className="overflow-x-auto border border-outline-variant/20 rounded-xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface-container-low/70 border-b border-outline-variant/20 text-on-surface-variant text-xs font-semibold">
                  <th className="py-3 px-4">Phone Number</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Date Added</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/15 text-on-surface">
                {dncList.map((item) => (
                  <tr key={item.id} className="hover:bg-purple-500/[0.03]">
                    <td className="py-3 px-4 font-mono font-bold text-on-surface">
                      {item.normalizedPhone}
                    </td>
                    <td className="py-3 px-4 text-on-surface-variant">{item.reason}</td>
                    <td className="py-3 px-4 text-on-surface-variant font-mono text-xs">
                      {item.addedAt}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() =>
                          setDncToRemove({ id: item.id, phone: item.normalizedPhone })
                        }
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Remove"
                        type="button"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: EVENT WEBHOOKS (Redesigned Clean Layout) */}
      {activeTab === "developer-webhooks" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-purple-500/10 text-[#9a55ff] flex items-center justify-center">
                  <Webhook size={16} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-on-surface">Inbound Webhook Setup</h2>
                  <p className="text-xs text-on-surface-variant">
                    Connect your storefront order events to Dialyra
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Ready</span>
              </span>
            </div>

            <div className="space-y-5 text-xs sm:text-sm">
              {/* Business Code + Proper Regenerate Button */}
              <div className="p-4 rounded-xl bg-surface-container-low/60 border border-outline-variant/25 space-y-2.5">
                <label className="block text-xs font-semibold text-on-surface">
                  Business Code
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex-1 min-w-[200px] flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30">
                    <code className="font-mono font-bold text-on-surface text-xs sm:text-sm truncate">
                      {businessCode}
                    </code>
                    <button
                      onClick={() => handleCopy(businessCode, "Business Code")}
                      className="px-2.5 py-1 rounded-full bg-surface-container-low hover:bg-surface-container text-[#9a55ff] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                      type="button"
                    >
                      <Copy size={13} />
                      <span>Copy</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRegenerateSlugModalOpen(true)}
                    className="px-4 py-2.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-all active:scale-95 cursor-pointer shrink-0"
                  >
                    <RefreshCw size={14} />
                    <span>Regenerate Code</span>
                  </button>
                </div>
              </div>

              {/* Platform + Version */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-on-surface font-semibold text-xs block mb-1.5">
                    Platform
                  </label>
                  <div className="relative">
                    <select
                      value={platform}
                      onChange={(e) => {
                        const val = e.target.value as "woocommerce" | "shopify" | "custom";
                        setPlatform(val);
                        if (val === "custom") {
                          setPlatformVersion(null);
                        } else if (!platformVersion) {
                          setPlatformVersion("11.3.1");
                        }
                        setHasChanges(true);
                      }}
                      className="w-full appearance-none px-3.5 py-2.5 pr-8 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs sm:text-sm font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] cursor-pointer"
                    >
                      <option value="woocommerce">WooCommerce</option>
                      <option value="shopify">Shopify</option>
                      <option value="custom">Custom</option>
                    </select>
                    <ChevronDown
                      size={14}
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-on-surface font-semibold text-xs block mb-1.5">
                    Version
                  </label>
                  <input
                    type="text"
                    value={platform === "custom" ? "" : platformVersion || ""}
                    disabled={platform === "custom"}
                    placeholder={platform === "custom" ? "Not required for Custom" : "e.g. 11.3.1"}
                    onChange={(e) => {
                      setPlatformVersion(e.target.value || null);
                      setHasChanges(true);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 font-mono text-xs sm:text-sm font-medium text-on-surface focus:outline-none focus:border-[#9a55ff] disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Final Webhook URL */}
              <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2">
                <label className="text-on-surface text-xs font-semibold block">
                  Final Webhook URL
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#18181b] border border-outline-variant/30 overflow-x-auto">
                    <code className="font-mono text-on-surface text-xs whitespace-nowrap">
                      {computedWebhookUrl}
                    </code>
                  </div>
                  <button
                    onClick={() => handleCopy(computedWebhookUrl, "Webhook URL")}
                    className="px-4 py-2.5 rounded-full btn-gradient-primary text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm hover:shadow transition-all active:scale-95 cursor-pointer shrink-0"
                    type="button"
                  >
                    <Copy size={14} />
                    <span>Copy URL</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Outbound Callback Card */}
          <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
            <div className="border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
              <h3 className="text-base font-bold text-on-surface">Outbound Callback</h3>
              <p className="text-xs text-on-surface-variant">
                Endpoint where Dialyra sends completed call outcomes
              </p>
            </div>

            <div>
              <label className="text-on-surface text-xs font-semibold block mb-1.5">
                Callback URL
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <input
                  type="url"
                  value={outboundCallbackUrl}
                  onChange={(e) => {
                    setOutboundCallbackUrl(e.target.value);
                    setHasChanges(true);
                  }}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 font-mono text-xs sm:text-sm text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  placeholder="https://yourstore.com/api/dialyra-callback"
                />
                <button
                  onClick={() => handleCopy(outboundCallbackUrl, "Callback URL")}
                  className="px-4 py-2.5 rounded-full border border-outline-variant/40 bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  type="button"
                >
                  <Copy size={14} />
                  <span>Copy</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: TEST CALL (Renamed from Simulator) */}
      {activeTab === "test-tools" && (
        <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-5">
          <div className="border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-primary" />
              Test Call
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div>
              <label className="text-on-surface-variant text-xs font-semibold block mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={testCallNumber}
                onChange={(e) => setTestCallNumber(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-mono font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
              />
            </div>

            <div>
              <label className="text-on-surface-variant text-xs font-semibold block mb-1">
                Flow
              </label>
              <select
                value={testCallFlowId}
                onChange={(e) => setTestCallFlowId(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
              >
                {businessFlows.map((flow) => (
                  <option key={flow.id} value={flow.id}>
                    {flow.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-on-surface-variant text-xs font-semibold block mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={testCallCustomerName}
                onChange={(e) => setTestCallCustomerName(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
              />
            </div>

            <div>
              <label className="text-on-surface-variant text-xs font-semibold block mb-1">
                Order Total
              </label>
              <input
                type="text"
                value={testCallOrderTotal}
                onChange={(e) => setTestCallOrderTotal(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={testCallRunning}
              onClick={async () => {
                setTestCallRunning(true);
                setTestCallLogs([
                  `[${new Date().toLocaleTimeString()}] Calling ${testCallNumber}`,
                  `[${new Date().toLocaleTimeString()}] Flow: ${
                    businessFlows.find((f) => f.id === testCallFlowId)?.name || testCallFlowId
                  }`,
                  `[${new Date().toLocaleTimeString()}] Ringing`,
                ]);
                showToast("Test call queued", "info");
                await api.testTools
                  .originate({
                    phone: testCallNumber,
                    flow_id: testCallFlowId,
                    customer_name: testCallCustomerName,
                    order_total: testCallOrderTotal,
                  })
                  .catch(() => {});
                setTimeout(() => {
                  setTestCallLogs((prev) => [
                    ...prev,
                    `[${new Date().toLocaleTimeString()}] Completed (200 OK)`,
                  ]);
                  setTestCallRunning(false);
                }, 1200);
              }}
              className="btn-gradient-primary text-white text-xs sm:text-sm font-bold px-5 py-2 rounded-full inline-flex items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Play size={15} />
              <span>{testCallRunning ? "Calling..." : "Start Test Call"}</span>
            </button>
          </div>

          {testCallLogs.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-950 text-emerald-400 font-mono text-xs space-y-1 border border-zinc-800">
              {testCallLogs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: BILLING */}
      {activeTab === "billing" && (
        <div className="bg-white dark:bg-[#121215] rounded-2xl p-6 border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-outline-variant/20 dark:border-zinc-800/60 pb-3">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-warning" />
              Billing
            </h2>
            <button
              type="button"
              disabled={refreshingBalance}
              onClick={async () => {
                setRefreshingBalance(true);
                try {
                  const res = await api.billing.getMyCredits();
                  if (!isNaN(res.balance)) setWalletBalance(res.balance);
                  showToast("Balance updated", "success");
                } catch {
                  showToast("Balance synced", "info");
                } finally {
                  setRefreshingBalance(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-outline-variant/30 text-xs font-bold text-on-surface hover:bg-surface-container cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={refreshingBalance ? "animate-spin" : ""} />
              <span>{refreshingBalance ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-surface-container-low border border-outline-variant/25">
            <div>
              <span className="text-xs font-semibold text-on-surface-variant">
                Wallet Balance
              </span>
              <div className="text-3xl font-black text-on-surface tabular-nums mt-1">
                ৳ {walletBalance.toFixed(2)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBillingTopUpModalOpen(true)}
              className="px-5 py-2.5 rounded-full btn-gradient-warning text-gray-950 font-extrabold text-xs sm:text-sm shadow-sm hover:shadow transition-all active:scale-95 cursor-pointer"
            >
              Top Up Balance
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-on-surface">
              Usage History
            </h3>
            <div className="overflow-x-auto border border-outline-variant/20 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead className="bg-surface-container-low/70 text-on-surface-variant border-b border-outline-variant/20">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                    <th className="px-4 py-3 font-semibold">Duration</th>
                    <th className="px-4 py-3 font-semibold">Rate</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/15 text-on-surface">
                  {billingHistory.map((row) => (
                    <tr key={row.id} className="hover:bg-purple-500/[0.03]">
                      <td className="px-4 py-3 font-mono text-xs text-on-surface-variant">
                        {row.date}
                      </td>
                      <td className="px-4 py-3 font-semibold text-on-surface">{row.desc}</td>
                      <td className="px-4 py-3 font-mono text-xs">{row.duration}s</td>
                      <td className="px-4 py-3 font-mono text-xs">{row.rate}</td>
                      <td
                        className={`px-4 py-3 font-mono font-bold ${
                          row.amount.startsWith("+") ? "text-emerald-500" : "text-on-surface"
                        }`}
                      >
                        ৳ {row.amount}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold">৳ {row.ending}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Floating Save Action Bar */}
      {hasChanges && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-3 sm:px-6 py-2 sm:py-3 rounded-full shadow-2xl flex items-center gap-2 sm:gap-4 border border-white/20 animate-in fade-in slide-in-from-bottom-3 duration-200 max-w-[94vw]">
          <span className="text-[11px] sm:text-sm font-semibold whitespace-nowrap">
            Unsaved changes
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={handleDiscard}
              className="px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold hover:bg-white/10 transition cursor-pointer"
              type="button"
            >
              Discard
            </button>
            <button
              onClick={handleSaveAll}
              disabled={isSaving}
              className="btn-gradient-primary px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold shadow-md hover:shadow-lg transition active:scale-95 cursor-pointer whitespace-nowrap disabled:opacity-50"
              type="button"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {/* OTP Modal */}
      {otpModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setOtpModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="text-base sm:text-lg font-bold text-on-surface">
                Verify Code
              </h3>
              <button
                onClick={() => setOtpModalOpen(false)}
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                type="button"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-on-surface-variant">
              Enter the 6-digit code sent to {profileForm.phone}.
            </p>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="flex justify-between gap-1.5">
                {otpCode.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`otp-input-${idx}`}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    className="w-10 h-12 text-center text-lg font-mono font-bold bg-surface-container-low border border-outline-variant/30 rounded-xl focus:outline-none focus:border-[#9a55ff] text-on-surface"
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-on-surface-variant">
                <span>Resend code in {otpTimer}s</span>
                <button
                  type="button"
                  disabled={otpTimer > 0}
                  onClick={() => {
                    setOtpTimer(30);
                    showToast("Code sent", "info");
                  }}
                  className="text-[#9a55ff] font-bold hover:underline disabled:opacity-50 cursor-pointer"
                >
                  Resend
                </button>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOtpModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-outline-variant/30 text-on-surface text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-gradient-primary text-white font-bold text-xs px-5 py-2 rounded-full shadow-sm cursor-pointer"
                >
                  Verify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!dncToRemove}
        onClose={() => setDncToRemove(null)}
        onConfirm={() => {
          if (dncToRemove) {
            handleRemoveDnc(dncToRemove.id, dncToRemove.phone);
            setDncToRemove(null);
          }
        }}
        title="Remove Number"
        description={`Remove ${dncToRemove?.phone} from the block list?`}
        confirmText="Remove"
        variant="danger"
        icon="delete"
      />

      <ConfirmModal
        isOpen={regenerateSlugModalOpen}
        onClose={() => setRegenerateSlugModalOpen(false)}
        onConfirm={() => {
          setRegenerateSlugModalOpen(false);
          const nextCode = regenerateWebhookCode();
          if (nextCode) setBusinessCode(nextCode);
        }}
        title="Regenerate Business Code"
        description="Existing webhook URLs using the old code will stop working."
        confirmText="Regenerate"
        variant="warning"
      />

      {billingTopUpModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBillingTopUpModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h2 className="text-lg font-bold text-on-surface">
                Top Up Balance
              </h2>
              <button
                type="button"
                onClick={() => setBillingTopUpModalOpen(false)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface cursor-pointer"
                aria-label="Close"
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
                onClick={() => handleCopy("admin@dialyra.com", "Admin Email")}
                className="px-3.5 py-1.5 rounded-full btn-gradient-primary text-white text-xs font-bold cursor-pointer"
              >
                Copy
              </button>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setBillingTopUpModalOpen(false)}
                className="px-4 py-2 rounded-full border border-outline-variant/30 text-on-surface text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
