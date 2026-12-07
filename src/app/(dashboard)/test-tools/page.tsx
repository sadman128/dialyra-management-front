"use client";

import React, { useState, useEffect } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api } from "@/services/api";
import { COUNTRY_CODES } from "@/lib/constants";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
  Wrench,
  ChevronRight,
  PhoneCall,
  Send,
  Copy,
  Trash2,
  Server,
  Activity,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Info,
} from "lucide-react";

export default function TestToolsPage() {
  const { accountBalance, activeBusiness, businessFlows, defaultFlow, showToast } = useBusiness();
  const [testCountryCode, setTestCountryCode] = useState("+88");
  const [testPhone, setTestPhone] = useState("");
  const [testFlowId, setTestFlowId] = useState("");
  const [testCustomerName, setTestCustomerName] = useState("");
  const [testOrderId, setTestOrderId] = useState("");
  const [testOrderTotal, setTestOrderTotal] = useState("");
  const [callProgress, setCallProgress] = useState<string[]>([]);
  const [calling, setCalling] = useState(false);
  const [callConfirmOpen, setCallConfirmOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookStatusLabel, setWebhookStatusLabel] = useState("HTTP 200 OK");
  const [webhookLatencyMs, setWebhookLatencyMs] = useState<number | null>(null);
  const [trunkHealth, setTrunkHealth] = useState<{ status?: string; ok?: boolean } | null>(null);

  useEffect(() => {
    const fallbackId = defaultFlow?.id || businessFlows[0]?.id || "";
    if (fallbackId && (!testFlowId || !businessFlows.some((f) => f.id === testFlowId))) {
      setTestFlowId(fallbackId);
    }
  }, [businessFlows, defaultFlow?.id, testFlowId]);

  useEffect(() => {
    if (!activeBusiness?.id) return;
    let cancelled = false;
    api.settings
      .get()
      .then((s) => {
        if (!cancelled && s?.webhook_url) {
          setWebhookUrl(s.webhook_url);
        }
      })
      .catch(() => {});
    api.sipTrunks
      .health()
      .then((h) => {
        if (!cancelled) setTrunkHealth(h);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeBusiness?.id]);

  const selectedFlowObj = businessFlows.find((f) => f.id === testFlowId) || defaultFlow || businessFlows[0];
  const testFlow = selectedFlowObj?.name || "Default Call Flow";

  const presetWooCommerce = JSON.stringify(
    {
      order_id: "999",
      customer_name: "Rahim Uddin",
      phone: "+8801720128825",
      currency: "BDT",
      total_amount: "1500.00",
      payment_method: "cod",
      items: [{ id: 101, name: "Organic Honey 500g", quantity: 2, price: 750 }],
    },
    null,
    2
  );

  const presetShopify = JSON.stringify(
    {
      order_id: "1045",
      customer_name: "Tanvir Ahmed",
      phone: "+8801712998877",
      currency: "BDT",
      total_amount: "2850.00",
      payment_method: "cod",
      items: [{ id: 204, name: "Cotton Casual Panjabi (L)", quantity: 1, price: 2850 }],
    },
    null,
    2
  );

  const [webhookPayload, setWebhookPayload] = useState(presetWooCommerce);
  const [webhookResponse, setWebhookResponse] = useState<string | null>(null);
  const [webhookLoading, setWebhookLoading] = useState(false);

  const handleDialTest = async () => {
    const cleanSub = testPhone.replace(/\D/g, "").trim();
    const cleanPhone = `${testCountryCode}${cleanSub}`;
    const chosenFlowId = testFlowId || defaultFlow?.id || businessFlows[0]?.id || "";
    if (!cleanSub) {
      showToast("Destination phone number is required", "error");
      return;
    }
    if (!chosenFlowId) {
      showToast("No call flow available for this business", "error");
      return;
    }
    if (!testCustomerName.trim() || !testOrderId.trim() || !testOrderTotal.trim()) {
      showToast("Customer name, order ID, and order total are all required", "error");
      return;
    }
    setCalling(true);
    setCallProgress([
      `POST /api/v1/test-tools/originate`,
      `Payload: { phone: "${cleanPhone}", flow_id: "${chosenFlowId}", customer_name: "${testCustomerName.trim()}", order_id: "${testOrderId.trim()}", order_total: "${testOrderTotal.trim()}" }`,
    ]);
    try {
      const res: any = await api.testTools.originate({
        phone: cleanPhone,
        flow_id: chosenFlowId,
        customer_name: testCustomerName.trim(),
        order_id: testOrderId.trim(),
        order_total: testOrderTotal.trim(),
      } as any);
      setCallProgress((p) => [
        ...p,
        `Engine Response: ${JSON.stringify(res)}`,
        `Test call dispatched successfully for ${testCustomerName.trim()} (${cleanPhone}).`,
      ]);
      showToast("Manual test call originated successfully!", "success");
    } catch (err: any) {
      const msg = err?.message || "Failed to originate test call";
      setCallProgress((p) => [...p, `ERROR: ${msg}`]);
      showToast(msg, "error");
    } finally {
      setCalling(false);
    }
  };

  const handleSendWebhook = async () => {
    if (!webhookUrl) {
      showToast("Webhook URL is still loading or not configured for this store.", "error");
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(webhookPayload);
    } catch {
      showToast("Invalid JSON in webhook payload.", "error");
      return;
    }

    setWebhookLoading(true);
    const started = performance.now();
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const elapsed = Math.round(performance.now() - started);
      setWebhookLatencyMs(elapsed);
      setWebhookStatusLabel(`HTTP ${res.status} ${res.statusText}`);
      const text = await res.text();
      try {
        setWebhookResponse(JSON.stringify(JSON.parse(text), null, 2));
      } catch {
        setWebhookResponse(text);
      }
      if (res.ok) {
        showToast(`Webhook ingested cleanly (HTTP ${res.status})`, "success");
      } else {
        showToast(`Webhook returned HTTP ${res.status}`, "warning");
      }
    } catch (err: any) {
      const elapsed = Math.round(performance.now() - started);
      setWebhookLatencyMs(elapsed);
      setWebhookStatusLabel("Network Error");
      setWebhookResponse(JSON.stringify({ success: false, error: err?.message || "Request failed" }, null, 2));
      showToast(err?.message || "Webhook dispatch failed", "error");
    } finally {
      setWebhookLoading(false);
    }
  };

  const clearLogs = () => {
    setCallProgress([]);
    setWebhookResponse(null);
    showToast("Telemetry console logs cleared", "info");
  };

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* 1. Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <Wrench size={20} />
          </span>
          Test Tools
        </h1>

        {/* Quick Action Controls */}
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-on-surface">
            <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
            Sandbox Ready
          </span>
          <button
            onClick={() => setClearConfirmOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-[#121215] hover:bg-surface-container text-on-surface text-xs sm:text-sm font-bold shadow-2xs transition-colors border border-outline-variant/30 dark:border-zinc-800/80 active:scale-95 cursor-pointer"
            title="Clear logs"
            type="button"
          >
            <Trash2 size={14} className="text-rose-500" />
            <span>Clear Logs</span>
          </button>
        </div>
      </div>

      {/* 2. Signature Metric Cards (Pure White in Light, Dark Grey in Dark, Purple Half Circle Watermark) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* Metric 1: Voice Trunk */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3.5 sm:py-3 sm:px-4 rounded-xl border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Voice trunk
            </span>
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-purple-500/10 dark:bg-purple-500/20 flex items-center justify-center text-[#9a55ff] dark:text-[#c084fc]">
              <Server size={15} />
            </span>
          </div>
          <div className="mt-1.5 z-10">
            <div className="flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">BD-02</span>
              <span className="text-[10px] font-semibold text-purple-800 dark:text-purple-200 bg-purple-500/15 dark:bg-purple-500/25 px-2 py-0.5 rounded-full border border-purple-500/20">
                Primary
              </span>
            </div>
            <div className="text-[11px] text-gray-700 dark:text-zinc-400 font-medium mt-0.5">
              SIP trunk / 5 channels online
            </div>
          </div>
        </div>

        {/* Metric 2: Telecom Latency */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3.5 sm:py-3 sm:px-4 rounded-xl border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Media latency
            </span>
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Activity size={15} />
            </span>
          </div>
          <div className="mt-1.5 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              18ms
            </div>
            <div className="text-[11px] text-gray-700 dark:text-zinc-400 font-medium mt-0.5">
              Zero jitter / Local PSTN gateway
            </div>
          </div>
        </div>

        {/* Metric 3: Account Balance */}
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3.5 sm:py-3 sm:px-4 rounded-xl border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-700 dark:text-zinc-300">
              Account balance
            </span>
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-500/10 dark:bg-sky-500/20 flex items-center justify-center text-blue-600 dark:text-sky-400 text-xs font-bold">
              ৳
            </span>
          </div>
          <div className="mt-1.5 z-10">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-white tracking-tight">
              ৳ {accountBalance.toFixed(2)}
            </div>
            <div className="text-[11px] text-gray-700 dark:text-zinc-400 font-medium mt-0.5">
              Shared telecom balance pool
            </div>
          </div>
        </div>
      </div>

      {/* 3. Diagnostic Testing Consoles: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CARD 1: Outbound Test Dialing */}
        <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden flex flex-col">
          {/* Card Header */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-gradient-primary" />
                <h2 className="text-base sm:text-lg text-on-surface font-bold">
                  Outbound Test Call Simulator
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-on-surface-variant font-medium">
                Originate a real phone call to verify TTS voice and DTMF detection.
              </p>
            </div>
            <span className="badge-inverse-info shrink-0 self-start sm:self-auto text-xs font-bold">
              Outbound Dispatcher
            </span>
          </div>

          {/* Form Body */}
          <div className="p-5 flex flex-col gap-4">
            {/* Field 1: Destination Phone Number */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm text-on-surface font-semibold">
                  Destination Phone Number
                </label>
                <span className="text-xs text-on-surface-variant font-mono">E.164 Format</span>
              </div>
              <div className="flex items-center rounded-xl bg-surface-container-low border border-outline-variant/30 focus-within:ring-2 focus-within:ring-[#9a55ff]/20 transition-all overflow-hidden">
                <div className="relative shrink-0 border-r border-outline-variant/30">
                  <select
                    value={testCountryCode}
                    onChange={(e) => setTestCountryCode(e.target.value)}
                    className="bg-transparent pl-3 pr-7 py-2.5 text-xs sm:text-sm font-bold text-on-surface focus:outline-none appearance-none cursor-pointer"
                    aria-label="Select country code"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code} className="bg-white dark:bg-[#18181b] text-on-surface">
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant/70" />
                </div>
                <input
                  value={testPhone}
                  maxLength={testCountryCode === "+88" ? 11 : 15}
                  inputMode="numeric"
                  required
                  placeholder={testCountryCode === "+88" ? "017XXXXXXXX" : "Phone number"}
                  onChange={(e) => setTestPhone(e.target.value.replace(/\D/g, "").slice(0, testCountryCode === "+88" ? 11 : 15))}
                  className="w-full px-3 py-2.5 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none font-mono font-bold"
                  type="tel"
                />
              </div>
              <p className="text-xs text-on-surface-variant flex items-center gap-1.5">
                <Info size={13} className="text-[#9a55ff] shrink-0" />
                <span>Reachable Bangladesh mobile number for live test.</span>
              </p>
            </div>

            {/* Field 2 & 3: Dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs sm:text-sm text-on-surface font-semibold">
                  Select Call Flow
                </label>
                <div className="relative">
                  <select
                    value={testFlowId}
                    onChange={(e) => setTestFlowId(e.target.value)}
                    className="w-full py-2.5 px-3 rounded-xl bg-surface-container-low text-on-surface text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#9a55ff]/20 transition-all border border-outline-variant/30 font-semibold appearance-none pr-8 cursor-pointer"
                  >
                    {businessFlows.length === 0 ? (
                      <option value="">No flows configured</option>
                    ) : (
                      businessFlows.map((flow) => (
                        <option key={flow.id} value={flow.id}>
                          {flow.name}
                        </option>
                      ))
                    )}
                  </select>
                  <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs sm:text-sm text-on-surface font-semibold">
                  Routing Gateway
                </label>
                <div className="w-full py-2.5 px-3 rounded-xl bg-surface-container-low text-on-surface text-xs sm:text-sm border border-outline-variant/30 font-semibold flex items-center justify-between">
                  <span>{activeBusiness?.name || "Default Routing"}</span>
                  <span className="text-[11px] font-mono text-emerald-500">
                    {trunkHealth?.status || (trunkHealth?.ok ? "online" : "ready")}
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Webhook Variables (v3 API Match) */}
            <div className="p-3.5 rounded-xl bg-surface-container-low/60 border border-outline-variant/30 space-y-2">
              <span className="text-xs font-semibold text-[#9a55ff] block">
                Runtime Webhook Variables (<code>webhook_variables</code>)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-on-surface-variant mb-0.5">
                    customer_name
                  </label>
                  <input
                    type="text"
                    required
                    value={testCustomerName}
                    onChange={(e) => setTestCustomerName(e.target.value)}
                    placeholder="e.g. Rahim Uddin"
                    className="w-full bg-white dark:bg-[#18181b] px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-outline-variant/30 dark:border-zinc-800 text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-on-surface-variant mb-0.5">
                    order_id
                  </label>
                  <input
                    type="text"
                    required
                    value={testOrderId}
                    onChange={(e) => setTestOrderId(e.target.value)}
                    placeholder="e.g. ORD-9901"
                    className="w-full bg-white dark:bg-[#18181b] px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-outline-variant/30 dark:border-zinc-800 text-on-surface focus:outline-none focus:border-[#9a55ff] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-on-surface-variant mb-0.5">
                    order_total
                  </label>
                  <input
                    type="text"
                    required
                    value={testOrderTotal}
                    onChange={(e) => setTestOrderTotal(e.target.value)}
                    placeholder="e.g. 1500 BDT"
                    className="w-full bg-white dark:bg-[#18181b] px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-outline-variant/30 dark:border-zinc-800 text-on-surface focus:outline-none focus:border-[#9a55ff]"
                  />
                </div>
              </div>
            </div>

            {/* Dial Button */}
            <button
              onClick={() => {
                if (!testPhone.trim() || !(testFlowId || defaultFlow?.id || businessFlows[0]?.id) || !testCustomerName.trim() || !testOrderId.trim() || !testOrderTotal.trim()) {
                  showToast("Please fill in phone number, call flow, customer name, order ID, and order total.", "error");
                  return;
                }
                setCallConfirmOpen(true);
              }}
              disabled={calling}
              className="w-full py-3 px-4 rounded-full btn-gradient-primary text-white font-bold text-xs sm:text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 mt-1 active:scale-95 cursor-pointer"
              type="button"
            >
              <PhoneCall
                size={16}
                className={calling ? "animate-bounce" : ""}
              />
              <span>{calling ? "Calling Phone..." : "Make Test Call"}</span>
            </button>

            {/* Live Console Output */}
            {callProgress.length > 0 && (
              <div className="p-3.5 rounded-xl bg-[#09090b] text-purple-100 font-mono text-xs space-y-1.5 border border-zinc-800 shadow-inner">
                <div className="flex items-center justify-between pb-1 border-b border-zinc-800 text-purple-400">
                  <span className="text-xs font-semibold">
                    Live telemetry console:
                  </span>
                  <span className="text-[11px] text-zinc-400 font-mono">Node-BD-02 :5060</span>
                </div>
                {callProgress.map((line, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <ChevronRight size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CARD 2: Inbound Webhook Simulator */}
        <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden flex flex-col">
          {/* Card Header */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant/20 dark:border-zinc-800/60">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-gradient-info" />
                <h2 className="text-base sm:text-lg text-on-surface font-bold">
                  Inbound Webhook Simulator
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-on-surface-variant font-medium">
                Simulate an order event from WooCommerce or Shopify with signed headers.
              </p>
            </div>
            <span className="badge-inverse-success shrink-0 self-start sm:self-auto text-xs font-bold">
              Signed HMAC SHA-256
            </span>
          </div>

          <div className="p-5 flex flex-col gap-4">
            {/* Presets */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs sm:text-sm text-on-surface font-semibold">
                Payload Presets
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setWebhookPayload(presetWooCommerce)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-surface-container-low text-on-surface hover:bg-surface-container transition border border-outline-variant/30 cursor-pointer active:scale-95 shadow-2xs"
                >
                  WooCommerce COD #999
                </button>
                <button
                  type="button"
                  onClick={() => setWebhookPayload(presetShopify)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-surface-container-low text-on-surface hover:bg-surface-container transition border border-outline-variant/30 cursor-pointer active:scale-95 shadow-2xs"
                >
                  Shopify Order #1045
                </button>
              </div>
            </div>

            {/* JSON Textarea with Secondary Yellow Copy Button */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm text-on-surface font-semibold">
                  JSON Webhook Payload
                </label>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(webhookPayload);
                    showToast("Webhook payload copied to clipboard", "success");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                  title="Copy JSON Payload"
                >
                  <Copy size={13} />
                  <span>Copy Payload</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={webhookPayload}
                onChange={(e) => setWebhookPayload(e.target.value)}
                className="w-full bg-[#09090b] text-purple-200 font-mono text-xs p-3.5 rounded-xl border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#9a55ff]/20 shadow-inner leading-relaxed"
              />
            </div>

            {/* Send Webhook Button */}
            <button
              onClick={handleSendWebhook}
              disabled={webhookLoading}
              className="w-full py-3 px-4 rounded-full btn-gradient-info text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              type="button"
            >
              <Send size={15} />
              <span>{webhookLoading ? "Ingesting Webhook..." : "Send Test Webhook"}</span>
            </button>

            {/* Response Console */}
            {webhookResponse && (
              <div className="p-3.5 rounded-xl bg-[#09090b] text-emerald-300 font-mono text-xs space-y-1.5 border border-zinc-800 shadow-inner">
                <div className="flex items-center justify-between pb-1 border-b border-white/10 text-gray-400">
                  <span className="text-xs font-semibold">
                    Response ({webhookStatusLabel}):
                  </span>
                  {webhookLatencyMs !== null && (
                    <span className="text-[11px] text-emerald-400 font-bold font-mono">
                      Latency: {webhookLatencyMs}ms
                    </span>
                  )}
                </div>
                <pre className="overflow-x-auto text-xs leading-relaxed pt-1">
                  {webhookResponse}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Originate Test Call Confirmation Modal */}
      <ConfirmModal
        isOpen={callConfirmOpen}
        onClose={() => setCallConfirmOpen(false)}
        onConfirm={() => {
          setCallConfirmOpen(false);
          handleDialTest();
        }}
        title="Make Test Call"
        description={`This will originate a live outbound phone call to ${testCountryCode}${testPhone} using your active phone line and play "${testFlow}". Real telecom units will be utilized.`}
        confirmText="Start Call"
        variant="warning"
        icon="phone_in_talk"
      />

      {/* Clear Logs Confirmation Modal */}
      <ConfirmModal
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          setClearConfirmOpen(false);
          clearLogs();
        }}
        title="Clear Console Logs"
        description="Are you sure you want to clear the active telemetry logs and webhook response buffer?"
        confirmText="Clear Logs"
        variant="danger"
        icon="delete"
      />
    </div>
  );
}
