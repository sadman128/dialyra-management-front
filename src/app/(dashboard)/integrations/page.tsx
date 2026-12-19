"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useBusiness } from "@/context/BusinessContext";
import { API_BASE_URL } from "@/services/api";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Code2,
  Copy,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

type PlatformTab = "custom" | "woocommerce";

interface FieldRow {
  field: string;
  type: string;
  required: "Yes" | "No";
  desc: string;
}

function CodeBlock({
  title,
  code,
  onCopy,
  copiedKey,
  id,
}: {
  title: string;
  code: string;
  onCopy: (text: string, key: string) => void;
  copiedKey: string | null;
  id: string;
}) {
  const isCopied = copiedKey === id;
  return (
    <div className="rounded-xl overflow-hidden border border-zinc-800 bg-[#09090b]">
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900 border-b border-zinc-800">
        <span className="text-xs font-mono font-semibold text-zinc-200">{title}</span>
        <button
          type="button"
          onClick={() => onCopy(code, id)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-bold transition-colors cursor-pointer"
        >
          {isCopied ? <Check size={13} /> : <Copy size={13} />}
          <span>{isCopied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="p-4 text-[13px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
        {code}
      </pre>
    </div>
  );
}

function EndpointBar({
  method = "POST",
  url,
  direction,
  onCopy,
  copiedKey,
  id,
}: {
  method?: string;
  url: string;
  direction: "Incoming" | "Outgoing";
  onCopy: (text: string, key: string) => void;
  copiedKey: string | null;
  id: string;
}) {
  const isCopied = copiedKey === id;
  const isIncoming = direction === "Incoming";
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border ${
        isIncoming
          ? "bg-purple-500/5 border-purple-500/25"
          : "bg-blue-500/5 border-blue-500/25"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <span
          className={`px-2.5 py-0.5 rounded-md text-xs font-bold font-mono shrink-0 ${
            isIncoming
              ? "bg-[#411264] text-white"
              : "bg-blue-600 text-white"
          }`}
        >
          {method}
        </span>
        <span className="font-mono text-xs sm:text-sm font-semibold text-on-surface break-all">
          {url}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onCopy(url, id)}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-outline-variant/40 dark:border-zinc-700 text-xs font-bold text-on-surface hover:bg-surface-container transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
      >
        {isCopied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
        <span>{isCopied ? "Copied URL" : "Copy URL"}</span>
      </button>
    </div>
  );
}

function FieldTable({
  rows,
  descriptionHeader = "Allowed Values / Description",
}: {
  rows: FieldRow[];
  descriptionHeader?: string;
}) {
  return (
    <div className="overflow-x-auto border border-outline-variant/30 dark:border-zinc-800 rounded-xl bg-white dark:bg-[#141417]">
      <table className="w-full text-left border-collapse text-sm">
        <thead className="bg-surface-container-low/80 dark:bg-zinc-900/80 text-on-surface-variant border-b border-outline-variant/25 dark:border-zinc-800">
          <tr>
            <th className="px-4 py-3 font-bold">Field</th>
            <th className="px-4 py-3 font-bold">Type</th>
            <th className="px-4 py-3 font-bold">Required</th>
            <th className="px-4 py-3 font-bold">{descriptionHeader}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/15 dark:divide-zinc-800/80 text-on-surface">
          {rows.map((r) => (
            <tr key={r.field} className="hover:bg-surface-container-low/30 dark:hover:bg-zinc-900/40">
              <td className="px-4 py-3 font-mono text-[13px] font-bold text-[#411264] dark:text-purple-300 whitespace-nowrap">
                {r.field}
              </td>
              <td className="px-4 py-3 font-mono text-[13px] text-on-surface-variant whitespace-nowrap">
                {r.type}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    r.required === "Yes"
                      ? "bg-purple-500/15 text-[#7c3aed] dark:text-purple-300"
                      : "bg-zinc-500/15 text-on-surface-variant"
                  }`}
                >
                  {r.required}
                </span>
              </td>
              <td className="px-4 py-3 text-[13px] text-on-surface-variant leading-relaxed">
                {r.desc}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ApiCard({
  number,
  title,
  badge,
  badgeTone = "incoming",
  description,
  children,
}: {
  number: string;
  title: string;
  badge: string;
  badgeTone?: "incoming" | "outgoing" | "setup";
  description: string;
  children: React.ReactNode;
}) {
  const toneClass =
    badgeTone === "outgoing"
      ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20"
      : badgeTone === "setup"
      ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25"
      : "bg-purple-500/10 text-[#6d28d9] dark:text-purple-300 border-purple-500/20";

  return (
    <section className="bg-white dark:bg-[#121215] p-6 sm:p-7 rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-outline-variant/20 dark:border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 rounded-lg bg-[#411264] text-white text-sm font-extrabold flex items-center justify-center shrink-0">
            {number}
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-on-surface">{title}</h2>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-auto ${toneClass}`}>
          {badge}
        </span>
      </div>
      <p className="text-sm text-on-surface-variant leading-relaxed">{description}</p>
      {children}
    </section>
  );
}

export default function IntegrationsDocsPage() {
  const { activeBusiness } = useBusiness();
  const [tab, setTab] = useState<PlatformTab>("custom");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const bizCode = activeBusiness?.business_code || "<your_business_code>";
  const customWebhookUrl = `${API_BASE_URL}/api/v1/inbound/webhook/custom-1-0-0/${bizCode}`;
  const customStatusUrl = `${API_BASE_URL}/api/v1/inbound/webhook/custom-1-0-0/${bizCode}/external-status`;
  const wooWebhookUrl = `${API_BASE_URL}/api/v1/inbound/webhook/woocommerce-11-3-1/${bizCode}`;

  const callbackUrlExample =
    activeBusiness?.callback_url || "https://your-store.com/api/dialyra/order-callback";
  const statusCallbackUrlExample = activeBusiness?.callback_url
    ? activeBusiness.callback_url.replace(/\/order-callback(\?.*)?$/i, "/order-status$1") ===
      activeBusiness.callback_url
      ? `${activeBusiness.callback_url.replace(/\/+$/, "")}/order-status`
      : activeBusiness.callback_url.replace(/\/order-callback(\?.*)?$/i, "/order-status$1")
    : "https://your-store.com/api/dialyra/order-status";

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#121215] p-6 sm:p-7 rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm">
        <div className="space-y-1.5">
          <Link
            href="/settings?tab=webhooks"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9a55ff] hover:underline mb-1"
          >
            <ArrowLeft size={15} />
            <span>Back to Settings → Webhooks</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface flex items-center gap-2.5">
            <Code2 className="text-[#411264] dark:text-[#f0a60a]" size={28} />
            <span>Developer Integration Docs</span>
          </h1>
          <p className="text-sm text-on-surface-variant">
            Complete API reference for{" "}
            <span className="font-mono font-bold text-on-surface">
              {activeBusiness?.domain || bizCode}
            </span>{" "}
            — every endpoint, payload field, allowed value, and callback format.
          </p>
        </div>

        {/* Platform Switcher */}
        <div className="inline-flex p-1 rounded-full bg-surface-container-low dark:bg-zinc-900 border border-outline-variant/30 dark:border-zinc-800 self-start shrink-0">
          <button
            type="button"
            onClick={() => setTab("custom")}
            className={`px-6 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              tab === "custom"
                ? "bg-gradient-primary text-white shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Custom (customV1)
          </button>
          <button
            type="button"
            onClick={() => setTab("woocommerce")}
            className={`px-6 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              tab === "woocommerce"
                ? "bg-gradient-primary text-white shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            WooCommerce
          </button>
        </div>
      </div>

      {/* End-to-End Flow */}
      <div className="bg-white dark:bg-[#121215] p-5 sm:p-6 rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-3">
          End-to-End Integration Flow
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold">
          <span className="px-3.5 py-2 rounded-lg bg-purple-500/10 text-[#411264] dark:text-purple-300 border border-purple-500/20">
            1. Sync Statuses (Once)
          </span>
          <ArrowRight size={16} className="text-on-surface-variant" />
          <span className="px-3.5 py-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
            2. Send Orders &amp; Products
          </span>
          <ArrowRight size={16} className="text-on-surface-variant" />
          <span className="px-3.5 py-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            3. AI Voice Call &amp; DTMF
          </span>
          <ArrowRight size={16} className="text-on-surface-variant" />
          <span className="px-3.5 py-2 rounded-lg bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
            4. Receive Callback Updates
          </span>
        </div>
      </div>

      {tab === "custom" ? (
        <div className="space-y-6">
          {/* Quick Index */}
          <section className="bg-white dark:bg-[#121215] p-6 rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-on-surface">Endpoints Summary</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2">
                <div className="font-bold text-[#411264] dark:text-purple-300">
                  Incoming (Your Store → Dialyra)
                </div>
                <ul className="space-y-1.5 text-[13px] text-on-surface-variant">
                  <li>
                    <strong className="text-on-surface">API 1–5:</strong> Orders, Products &amp; Ping →{" "}
                    <code className="text-[#411264] dark:text-purple-300">.../webhook/custom-1-0-0/{bizCode}</code>
                  </li>
                  <li>
                    <strong className="text-on-surface">API 6 (One-time):</strong> Status Sync →{" "}
                    <code className="text-[#411264] dark:text-purple-300">.../external-status</code>
                  </li>
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/20 space-y-2">
                <div className="font-bold text-blue-700 dark:text-blue-300">
                  Outgoing (Dialyra → Your Store)
                </div>
                <ul className="space-y-1.5 text-[13px] text-on-surface-variant">
                  <li>
                    <strong className="text-on-surface">API 7:</strong> Call Lifecycle &amp; Outcomes →{" "}
                    <code className="text-blue-600 dark:text-blue-300">/order-callback</code>
                  </li>
                  <li>
                    <strong className="text-on-surface">API 8 (Optional):</strong> Manual Status Sync →{" "}
                    <code className="text-blue-600 dark:text-blue-300">/order-status</code>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* API 1: Order Create / Update */}
          <ApiCard
            number="1"
            title="Order Create / Update"
            badge="Incoming · Store → Dialyra"
            description="Send this request whenever a new order is placed or an existing order is edited in your store. Dialyra validates the required fields synchronously, responds HTTP 200 immediately, and queues the AI confirmation call according to your calling rules."
          >
            <EndpointBar
              id="ep-order-create"
              direction="Incoming"
              url={customWebhookUrl}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <CodeBlock
              id="custom-order-create"
              title="Request Body (JSON)"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              code={`{
  "entity": "order",
  "action": "create",
  "order_id": "ORD-1042",
  "order_status": "pending",
  "customer_name": "Rahim Uddin",
  "customer_phone": "+8801720128825",
  "delivery_address": "House 12, Road 5, Dhanmondi, Dhaka 1205",
  "order_total": 2250,
  "items": [
    {
      "product_id": "PRD-501",
      "name": "Denim Jacket Classic",
      "quantity": 1,
      "unit_price": 1850,
      "subtotal": 1850
    }
  ]
}`}
            />
            <FieldTable
              rows={[
                { field: "entity", type: "string", required: "Yes", desc: 'Must be "order". Tells Dialyra this payload describes an order.' },
                { field: "action", type: "string", required: "Yes", desc: '"create" for new orders, or "update" to modify an existing order.' },
                { field: "order_id", type: "string | number", required: "Yes", desc: "Your store's unique order ID (used for deduplication, updates, and matching outbound callbacks)." },
                { field: "order_status", type: "string", required: "Yes", desc: 'Your store status key (e.g. "pending", "processing"). Must match the keys sent in API 6 to trigger do_call / dont_call rules.' },
                { field: "customer_name", type: "string", required: "Yes", desc: "Customer's full name shown on the dashboard and call context." },
                { field: "customer_phone", type: "string", required: "Yes", desc: 'Recipient phone number (7–15 digits). Accepts local (e.g. "01720128825") or E.164 ("+8801720128825"). Automatically normalized and checked against your DNC list.' },
                { field: "delivery_address", type: "string", required: "Yes", desc: "Single combined delivery address string (minimum 3 characters)." },
                { field: "order_total", type: "number | string", required: "Yes", desc: "Final payable / COD amount (0 is valid)." },
                { field: "items", type: "array", required: "Yes", desc: "Non-empty array of ordered products." },
                { field: "items[].product_id", type: "string | number", required: "Yes", desc: "Your store's unique product ID. Used to match product-specific IVR flows. If unknown, Dialyra auto-creates it in the background with your default flow." },
                { field: "items[].quantity", type: "number", required: "Yes", desc: "Quantity ordered (must be greater than 0)." },
                { field: "items[].name", type: "string", required: "No", desc: 'Product title stored in order_items (defaults to "Product #<id>" if omitted).' },
                { field: "items[].unit_price", type: "number | string", required: "No", desc: "Unit price per item (defaults to 0)." },
                { field: "items[].subtotal", type: "number | string", required: "No", desc: "Line item subtotal (defaults to unit_price × quantity)." },
              ]}
            />
          </ApiCard>

          {/* API 2: Order Delete / Restore */}
          <ApiCard
            number="2"
            title="Order Delete / Restore"
            badge="Incoming · Store → Dialyra"
            description="Soft-delete an order (marks it as deleted and removes it from the call queue) or restore a previously deleted order back into Dialyra."
          >
            <EndpointBar
              id="ep-order-delete"
              direction="Incoming"
              url={customWebhookUrl}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <CodeBlock
              id="custom-order-delete"
              title="Request Body (JSON)"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              code={`{
  "entity": "order",
  "action": "delete",
  "order_id": "ORD-1042"
}`}
            />
            <FieldTable
              rows={[
                { field: "entity", type: "string", required: "Yes", desc: 'Must be "order".' },
                { field: "action", type: "string", required: "Yes", desc: '"delete" (soft-deletes & dequeues call) or "restore" (re-activates the order).' },
                { field: "order_id", type: "string | number", required: "Yes", desc: "The order ID to delete or restore." },
              ]}
            />
          </ApiCard>

          {/* API 3: Product Create / Update */}
          <ApiCard
            number="3"
            title="Product Create / Update"
            badge="Incoming · Store → Dialyra"
            description="Sync your product catalog into Dialyra so you can assign custom IVR voice flows to specific products before orders arrive."
          >
            <EndpointBar
              id="ep-product-create"
              direction="Incoming"
              url={customWebhookUrl}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <CodeBlock
              id="custom-product-create"
              title="Request Body (JSON)"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              code={`{
  "entity": "product",
  "action": "create",
  "product_id": "PRD-501",
  "name": "Denim Jacket Classic",
  "sku": "DJ-501",
  "price": 1850,
  "is_active": true
}`}
            />
            <FieldTable
              rows={[
                { field: "entity", type: "string", required: "Yes", desc: 'Must be "product".' },
                { field: "action", type: "string", required: "Yes", desc: '"create" for a new product, or "update" to edit an existing product.' },
                { field: "product_id", type: "string | number", required: "Yes", desc: "Your store's unique product ID. Matched against items[].product_id in orders." },
                { field: "name", type: "string", required: "Yes", desc: "Product name shown in your Dialyra catalog and flow assignment screen." },
                { field: "sku", type: "string | null", required: "No", desc: "Optional SKU reference code (null if omitted)." },
                { field: "price", type: "number | string", required: "No", desc: "Product price (defaults to 0)." },
                { field: "is_active", type: "boolean", required: "No", desc: "Whether the product is active in your store (defaults to true)." },
              ]}
            />
          </ApiCard>

          {/* API 4: Product Delete / Restore */}
          <ApiCard
            number="4"
            title="Product Delete / Restore"
            badge="Incoming · Store → Dialyra"
            description="Mark a product inactive (is_active = false) when deleted in your store, or restore it back to active (is_active = true)."
          >
            <EndpointBar
              id="ep-product-delete"
              direction="Incoming"
              url={customWebhookUrl}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <CodeBlock
              id="custom-product-delete"
              title="Request Body (JSON)"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              code={`{
  "entity": "product",
  "action": "delete",
  "product_id": "PRD-501"
}`}
            />
            <FieldTable
              rows={[
                { field: "entity", type: "string", required: "Yes", desc: 'Must be "product".' },
                { field: "action", type: "string", required: "Yes", desc: '"delete" (sets is_active = false) or "restore" (sets is_active = true).' },
                { field: "product_id", type: "string | number", required: "Yes", desc: "The product ID to deactivate or restore." },
              ]}
            />
          </ApiCard>

          {/* API 5: Handshake Ping */}
          <ApiCard
            number="5"
            title="Handshake Ping (Connection Test)"
            badge="Incoming · Store → Dialyra"
            description='Use this lightweight payload to verify your webhook URL and business code are configured correctly without creating any order or product records. Dialyra responds with HTTP 200 { "ok": true }.'
          >
            <EndpointBar
              id="ep-ping"
              direction="Incoming"
              url={customWebhookUrl}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CodeBlock
                id="custom-ping-req"
                title="Request Body (JSON)"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "entity": "ping"
}`}
              />
              <CodeBlock
                id="custom-ping-res"
                title="Response (HTTP 200 OK)"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "ok": true
}`}
              />
            </div>
          </ApiCard>

          {/* API 6: Store Status Sync (One-Time Setup) */}
          <ApiCard
            number="6"
            title="Store Order Status Sync"
            badge="One-Time Setup · Store → Dialyra"
            badgeTone="setup"
            description="Call this endpoint once during initial integration to register your store's order statuses in Dialyra. Inside Settings → Webhooks you can then map each status to do_call (queue call), dont_call (suppress call), or no_action. You only need to call this again if you add, rename, or remove statuses in your store."
          >
            <EndpointBar
              id="ep-status-sync"
              direction="Incoming"
              url={customStatusUrl}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <CodeBlock
              id="custom-status-sync"
              title="Request Body (JSON)"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              code={`{
  "statuses": [
    { "key": "pending", "label": "Pending Confirmation" },
    { "key": "processing", "label": "Processing" },
    { "key": "confirmed", "label": "Confirmed" },
    { "key": "cancelled", "label": "Cancelled" }
  ]
}`}
            />
            <FieldTable
              rows={[
                { field: "statuses", type: "array | object", required: "Yes", desc: 'Array of { key, label } objects (or a key-value map like { "pending": "Pending" }).' },
                { field: "statuses[].key", type: "string", required: "Yes", desc: "Exact status slug/key your store sends in order_status on API 1." },
                { field: "statuses[].label", type: "string", required: "Yes", desc: "Human-readable label shown inside the Dialyra Settings mapping UI." },
              ]}
            />
          </ApiCard>

          {/* API 7: Outgoing Call Lifecycle Callback */}
          <ApiCard
            number="7"
            title="Outgoing Callback: Call Lifecycle & Outcomes"
            badge="Outgoing · Dialyra → Your Store"
            badgeTone="outgoing"
            description="You only need to save this one Callback URL in Settings → Webhooks → Outbound Callback URL. Dialyra automatically sends call lifecycle & outcome events here (and auto-derives the /order-status URL for API 8). Respond with HTTP 200 within 5 seconds."
          >
            <EndpointBar
              id="ep-callback"
              direction="Outgoing"
              url={callbackUrlExample}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <div className="p-4 rounded-xl bg-surface-container-low/70 dark:bg-zinc-900/60 border border-outline-variant/25 dark:border-zinc-800 text-sm flex items-start gap-3">
              <ShieldCheck size={20} className="text-emerald-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-on-surface">Request Authentication Header</div>
                <p className="text-on-surface-variant text-[13px]">
                  Every outgoing request includes{" "}
                  <code className="font-mono font-bold text-on-surface">
                    X-Dialyra-Callback-Token
                  </code>{" "}
                  containing the exact Callback Token you entered in{" "}
                  <strong>Settings → Webhooks</strong>. Reject requests with a missing or mismatched token using HTTP <code>401</code>.
                </p>
              </div>
            </div>
            <CodeBlock
              id="custom-order-callback"
              title="Payload Sent by Dialyra (JSON)"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              code={`{
  "event": "dialyra.call_confirmed",
  "order_id": "ORD-1042",
  "dialyra_order_id": 88,
  "call_session_id": "sess_9f8a7b6c",
  "customer_phone": "+8801720128825",
  "call_status": "confirmed",
  "customer_response": "confirmed",
  "dtmf_key": "1",
  "attempt_number": 1,
  "should_retry": false,
  "retry_delay_mins": null,
  "duration_seconds": 18,
  "billsec": 16,
  "recording_url": null,
  "message": "Call attempt #1 finished: confirmed (response: confirmed, DTMF: 1, duration: 18s).",
  "timestamp": "2026-12-17T19:35:00+06:00"
}`}
            />
            <FieldTable
              descriptionHeader="Expected Values / Description"
              rows={[
                { field: "event", type: "string", required: "Yes", desc: '"dialyra.order_received" | "dialyra.retry_scheduled" | "dialyra.call_confirmed" | "dialyra.call_cancelled" | "dialyra.call_failed" | "dialyra.call_transferred" | "dialyra.order_deleted" | "dialyra.order_restored" | "dialyra.call_completed"' },
                { field: "order_id", type: "string", required: "Yes", desc: "Your store's original order_id so you can look up the order in your database." },
                { field: "dialyra_order_id", type: "number", required: "Yes", desc: "Internal Dialyra order record ID." },
                { field: "call_session_id", type: "string", required: "No", desc: "Unique telephony session ID (present on call outcome events)." },
                { field: "customer_phone", type: "string", required: "Yes", desc: "E.164 normalized customer phone number." },
                { field: "call_status", type: "string", required: "Yes", desc: '"queued" | "no_auto_call" | "dnc" | "call_suppressed" | "retry_scheduled" | "confirmed" | "cancelled" | "transferred" | "no_answer" | "hangup" | "failed" | "deleted"' },
                { field: "customer_response", type: "string", required: "No", desc: 'Raw outcome: "confirmed" | "cancelled" | "transferred" | "no_answer" | "no_input" | "unrecognized" | "hangup" | "busy" | "failed".' },
                { field: "dtmf_key", type: "string | null", required: "No", desc: 'Keypad digit pressed by the customer (e.g. "1", "2"), or null.' },
                { field: "attempt_number", type: "number", required: "No", desc: "Which call attempt this event belongs to (1, 2, 3, ...)." },
                { field: "should_retry", type: "boolean", required: "No", desc: "true if Dialyra automatically scheduled another retry." },
                { field: "retry_delay_mins", type: "number | null", required: "No", desc: "Minutes until the next retry (only set when should_retry is true)." },
                { field: "duration_seconds / billsec", type: "number", required: "No", desc: "Total call duration and answered billable seconds." },
                { field: "recording_url", type: "string | null", required: "No", desc: "Call recording URL when available (currently null)." },
                { field: "message", type: "string", required: "Yes", desc: "Human-readable summary suitable for logging as an order note." },
                { field: "timestamp", type: "string (ISO-8601)", required: "Yes", desc: "Timestamp in Bangladesh Standard Time (+06:00)." },
              ]}
            />
          </ApiCard>

          {/* API 8: Outgoing Manual Status Sync */}
          <ApiCard
            number="8"
            title="Outgoing Callback: Manual Status Update (Optional)"
            badge="Outgoing · Optional · Dialyra → Your Store"
            badgeTone="outgoing"
            description="Only triggered when a staff member manually changes an order's store status from inside the Dialyra Management dashboard. You do not configure a separate URL — Dialyra automatically derives this endpoint from your saved Callback URL (replaces trailing /order-callback with /order-status, or appends /order-status)."
          >
            <EndpointBar
              id="ep-callback-status"
              direction="Outgoing"
              url={statusCallbackUrlExample}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <CodeBlock
              id="custom-order-status"
              title="Payload Sent by Dialyra (JSON)"
              copiedKey={copiedKey}
              onCopy={handleCopy}
              code={`{
  "order_id": "ORD-1042",
  "status": "confirmed",
  "note": "Status updated from Dialyra Management."
}`}
            />
            <FieldTable
              descriptionHeader="Expected Values / Description"
              rows={[
                { field: "order_id", type: "string", required: "Yes", desc: "Your store's original order_id." },
                { field: "status", type: "string", required: "Yes", desc: "The target order status key selected inside Dialyra Management." },
                { field: "note", type: "string", required: "Yes", desc: 'Audit note (e.g. "Status updated from Dialyra Management.").' },
              ]}
            />
          </ApiCard>

          {/* Critical Rules */}
          <div className="p-5 sm:p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-950 dark:text-amber-200 space-y-2.5">
            <div className="font-extrabold flex items-center gap-2 text-base">
              <AlertTriangle size={20} className="text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Important Implementation Rules</span>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-[13px] leading-relaxed">
              <li>
                <strong>Prevent Echo Loops:</strong> When your <code>/order-callback</code> or{" "}
                <code>/order-status</code> handler updates an order in your database,{" "}
                <strong>do not</strong> fire an <code>order.update</code> webhook back to Dialyra for that same change.
              </li>
              <li>
                <strong>Verify Token:</strong> Always check the <code>X-Dialyra-Callback-Token</code> header on both outgoing callback endpoints using constant-time comparison.
              </li>
              <li>
                <strong>Respond Fast:</strong> Return HTTP <code>200</code> within <strong>5 seconds</strong> and run heavy work (emails, SMS, ERP sync) asynchronously.
              </li>
            </ul>
          </div>
        </div>
      ) : (
        /* WooCommerce Tab */
        <ApiCard
          number="1"
          title="WooCommerce Integration (Dialyra Connector Plugin)"
          badge="Plugin · Two-Way Sync"
          description="Install the Dialyra Connector WordPress plugin, paste your Inbound Webhook URL below and your Callback Token in Settings → Webhooks, then click Save & Test."
        >
          <EndpointBar
            id="ep-woo-webhook"
            direction="Incoming"
            url={wooWebhookUrl}
            onCopy={handleCopy}
            copiedKey={copiedKey}
          />
          <p className="text-sm text-on-surface-variant leading-relaxed">
            The plugin automatically handles <code>order.created</code>, <code>order.updated</code>,{" "}
            <code>order.deleted</code>, <code>product.*</code>, one-time <code>/external-status</code> sync,{" "}
            <code>/wp-json/dialyra/v1/order-callback</code>, and <code>/wp-json/dialyra/v1/order-status</code>{" "}
            with built-in echo suppression.
          </p>
        </ApiCard>
      )}
    </div>
  );
}
