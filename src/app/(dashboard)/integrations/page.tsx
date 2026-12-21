"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useBusiness } from "@/context/BusinessContext";
import { API_BASE_URL } from "@/services/api";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  HelpCircle,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

const INTEGRATION_FAQS = [
  {
    q: "My server is in GMT+6 (Bangladesh time). Should I add +6 hours to X-Dialyra-Timestamp?",
    a: "No! Unix timestamps (Math.floor(Date.now() / 1000) in JS, time() in PHP, int(time.time()) in Python) are always UTC regardless of your server's timezone. Never add +6 hours or you will get EXPIRED_TIMESTAMP (401).",
  },
  {
    q: "Is my raw JSON body encrypted or sent as a hash?",
    a: "Your JSON body is sent normally (encrypted in transit by HTTPS). X-Dialyra-Signature is sent alongside it in a header as a tamper-proof seal. Dialyra recomputes the same hash from your raw body + timestamp using your Dialyra Token and compares them.",
  },
  {
    q: "Why do I have to hash the EXACT raw JSON string instead of the object?",
    a: "Even one extra space, different key order, or 1850.00 turning into 1850 creates a completely different HMAC hash. Always serialize once into rawBody, sign that string, and send that exact string as the HTTP body.",
  },
  {
    q: "Postman keeps returning 401 INVALID_SIGNATURE even with the Pre-request Script. Why?",
    a: "Check two things: (1) Do not put {{variables}} inside Postman's raw JSON body (pm.request.body.raw contains the un-resolved literal text '{{var}}'), and (2) verify your DIALYRA_TOKEN environment variable is selected in the top-right Postman dropdown.",
  },
  {
    q: "What happens if I click 'Regenerate Token' in Settings → Webhooks?",
    a: "The old Dialyra Token stops working immediately. Every store server or WordPress plugin still using the old token will receive HTTP 401 INVALID_SIGNATURE until you update it to the new token.",
  },
  {
    q: "Do I need to call /external-status on every order?",
    a: "No — /external-status (API 6) is a one-time setup call. Only call it again if you add, rename, or remove order statuses in your store. Remember to sign it with HMAC-SHA256 just like all other incoming POST calls.",
  },
  {
    q: "What phone number formats does Dialyra accept?",
    a: "customer_phone must be a valid 11-digit BD mobile number (e.g. '01720128825') or 13 digits with the '880' prefix (e.g. '+8801720128825' or '8801720128825'). Anything else is rejected with 400 INVALID_CUSTOMER_PHONE.",
  },
  {
    q: "What happens if an order references a product_id I haven't synced yet?",
    a: "Dialyra does NOT reject the order. It accepts the order, auto-creates a placeholder product record in the background, and assigns your store's default IVR call flow.",
  },
  {
    q: "What happens if I send action: 'update' for an order_id that doesn't exist in Dialyra yet?",
    a: "Dialyra automatically creates the order record instead of failing.",
  },
  {
    q: "What if I send the exact same order payload twice?",
    a: "Dialyra deduplicates identical payloads within the TTL window and returns HTTP 200 with status: 'unchanged_duplicate' without placing a duplicate call.",
  },
  {
    q: "Are Outbound Callback URL and /order-status required?",
    a: "No, both are optional. If you leave Callback URL blank in Settings → Webhooks, Dialyra skips outgoing callbacks cleanly without raising errors. If you set Callback URL without implementing /order-status, Dialyra only logs a caution on manual dashboard status changes — no errors break your workflow.",
  },
  {
    q: "Why shouldn't my /order-callback handler trigger an order.update webhook back to Dialyra?",
    a: "To prevent an infinite echo loop: Dialyra updates your store → your store fires order.update back to Dialyra → Dialyra processes it again. Always suppress outbound Dialyra webhooks when updating an order from a Dialyra callback.",
  },
  {
    q: "My store uses a different API framework (Laravel, Django, Go, etc.). How do I integrate?",
    a: "All custom frameworks follow the exact same Custom API v1 contract on this page. As long as your backend sends valid JSON with X-Dialyra-Timestamp and X-Dialyra-Signature, it works with any language or framework.",
  },
];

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
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const bizCode = activeBusiness?.business_code || "<your_business_code>";
  const customWebhookUrl = `${API_BASE_URL}/api/v1/inbound/webhook/custom-1-0-0/${bizCode}`;
  const customStatusUrl = `${API_BASE_URL}/api/v1/inbound/webhook/custom-1-0-0/${bizCode}/external-status`;
  const agentCallUrl = `${API_BASE_URL}/api/v1/inbound/${bizCode}/agents/call/originate`;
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

  const handleDownloadMarkdown = () => {
    const storeLabel = activeBusiness?.domain || bizCode;
    const faqMd = INTEGRATION_FAQS.map((f) => `### ${f.q}\n${f.a}`).join("\n\n");

    const customMd = `# Dialyra Custom API v1 — Developer Integration Guide

> **Store:** \`${storeLabel}\`
> **Security Notice:** Never commit or share real secret tokens. Set \`DIALYRA_TOKEN\` and \`DIALYRA_CALLBACK_TOKEN\` in your server \`.env\`.

---

## Endpoints Summary

### Incoming (Your Store -> Dialyra)
- **Orders, Products & Ping (APIs 1–5):** \`POST ${customWebhookUrl}\`
- **Status Sync — One-Time Setup (API 6):** \`POST ${customStatusUrl}\`
- **Agent Click-to-Call Originate (API 9 · Direct REST):** \`POST ${agentCallUrl}\`

### Outgoing (Dialyra -> Your Store)
- **Call Lifecycle & Outcomes (API 7):** \`POST ${callbackUrlExample}\` *(saved in Settings -> Webhooks)*
- **Manual Status Sync — Optional (API 8):** \`POST ${statusCallbackUrlExample}\` *(auto-derived from Callback URL)*

---

## 0. Required Security: Sign Every Incoming Request (HMAC-SHA256)

Every incoming \`POST\` request (APIs 1–6, including \`ping\` and \`/external-status\`) MUST include:
- \`Content-Type: application/json\`
- \`X-Dialyra-Timestamp\`: Current Unix timestamp in **SECONDS** (digits only, UTC — **never add +6 hours** for GMT+6). Must be within ±300 seconds.
- \`X-Dialyra-Signature\`: \`sha256=<64-char-hex>\` computed via \`HMAC-SHA256(timestamp + "." + rawBody, DIALYRA_TOKEN)\`.

### Signing Steps
1. Serialize your JSON payload once into \`rawBody\`. Do NOT modify or re-format it afterwards.
2. Get current Unix time in seconds (\`timestamp\`).
3. Compute \`sha256=\` + hex \`HMAC-SHA256(timestamp + "." + rawBody, DIALYRA_TOKEN)\`.
4. Send that EXACT \`rawBody\` string as the HTTP body with both headers.

### Node.js / Express Example
\`\`\`js
import crypto from "crypto";

async function sendToDialyra(payload, url = "${customWebhookUrl}") {
  const rawBody = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = "sha256=" + crypto
    .createHmac("sha256", process.env.DIALYRA_TOKEN)
    .update(\`\${timestamp}.\${rawBody}\`)
    .digest("hex");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Dialyra-Timestamp": timestamp,
      "X-Dialyra-Signature": signature,
    },
    body: rawBody,
  });
  return res.json();
}
\`\`\`

### PHP / Laravel Example
\`\`\`php
<?php
use Illuminate\\Support\\Facades\\Http;

function sendToDialyra(array $payload, string $url = '${customWebhookUrl}') {
    $rawBody = json_encode($payload, JSON_UNESCAPED_SLASHES);
    $timestamp = (string) time();
    $signature = 'sha256=' . hash_hmac('sha256', $timestamp . '.' . $rawBody, env('DIALYRA_TOKEN'));

    return Http::withHeaders([
        'X-Dialyra-Timestamp' => $timestamp,
        'X-Dialyra-Signature' => $signature,
    ])->withBody($rawBody, 'application/json')->post($url)->json();
}
\`\`\`

### Python Example
\`\`\`python
import hashlib, hmac, json, os, time, requests

def send_to_dialyra(payload, url="${customWebhookUrl}"):
    raw_body = json.dumps(payload, separators=(",", ":"))
    timestamp = str(int(time.time()))
    sig = hmac.new(
        os.environ["DIALYRA_TOKEN"].encode("utf-8"),
        f"{timestamp}.{raw_body}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    return requests.post(
        url,
        data=raw_body.encode("utf-8"),  # NOT json=payload!
        headers={
            "Content-Type": "application/json",
            "X-Dialyra-Timestamp": timestamp,
            "X-Dialyra-Signature": f"sha256={sig}",
        },
        timeout=10,
    ).json()
\`\`\`

### Postman Pre-request Script
\`\`\`js
// Set env variable: DIALYRA_TOKEN (make sure environment is selected!)
// Use static JSON in Body (no {{vars}} inside raw JSON!)
// Headers:
//   X-Dialyra-Timestamp: {{dialyra_timestamp}}
//   X-Dialyra-Signature: {{dialyra_signature}}
const secret = pm.environment.get("DIALYRA_TOKEN");
const rawBody = pm.request.body ? pm.request.body.raw : "";
const timestamp = String(Math.floor(Date.now() / 1000));
const hash = CryptoJS.HmacSHA256(timestamp + "." + rawBody, secret).toString(CryptoJS.enc.Hex);
pm.variables.set("dialyra_timestamp", timestamp);
pm.variables.set("dialyra_signature", "sha256=" + hash);
\`\`\`

### HTTP 401 Errors
| Error Code | Cause & Fix |
|---|---|
| \`MISSING_SIGNING_SECRET\` | Generate a Dialyra Token in Settings -> Webhooks. |
| \`MISSING_SIGNATURE_HEADERS\` | Send both \`X-Dialyra-Timestamp\` and \`X-Dialyra-Signature\`. |
| \`INVALID_TIMESTAMP\` | Send Unix seconds digits only (no ISO dates or floats). |
| \`EXPIRED_TIMESTAMP\` | Outside ±300s window (check for ms instead of seconds or clock drift). |
| \`INVALID_SIGNATURE\` | Check \`sha256=\` prefix, token value, and exact raw body bytes. |

---

## 1. Order Create / Update
\`POST ${customWebhookUrl}\`

\`\`\`json
{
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
}
\`\`\`
- **Required:** \`entity\` (\`"order"\`), \`action\` (\`"create"\` | \`"update"\`; auto-creates if missing), \`order_id\`, \`order_status\`, \`customer_name\`, \`customer_phone\` (11-digit BD number \`01XXXXXXXXX\` or 13 digits with \`880\` prefix), \`items\` (non-empty array with \`product_id\`).
- **Optional:** \`delivery_address\`, \`order_total\`, \`items[].quantity\`, \`items[].name\`, \`items[].unit_price\`, \`items[].subtotal\`. Unknown \`product_id\`s are auto-created with the default flow.

## 2. Order Delete / Restore
\`POST ${customWebhookUrl}\`
\`\`\`json
{ "entity": "order", "action": "delete", "order_id": "ORD-1042" }
\`\`\`
Use \`"action": "restore"\` to restore a deleted order.

## 3. Product Create / Update
\`POST ${customWebhookUrl}\`
\`\`\`json
{
  "entity": "product",
  "action": "create",
  "product_id": "PRD-501",
  "name": "Denim Jacket Classic",
  "sku": "DJ-501",
  "price": 1850,
  "is_active": true
}
\`\`\`

## 4. Product Delete / Restore
\`POST ${customWebhookUrl}\`
\`\`\`json
{ "entity": "product", "action": "delete", "product_id": "PRD-501" }
\`\`\`
Use \`"action": "restore"\` to re-activate (\`is_active = true\`).

## 5. Handshake Ping
\`POST ${customWebhookUrl}\`
\`\`\`json
{ "entity": "ping" }
\`\`\`
Response: \`200 OK { "ok": true }\`

## 6. Store Order Status Sync (One-Time Setup)
\`POST ${customStatusUrl}\`
\`\`\`json
{
  "statuses": [
    { "key": "pending", "label": "Pending Confirmation" },
    { "key": "processing", "label": "Processing" },
    { "key": "confirmed", "label": "Confirmed" },
    { "key": "cancelled", "label": "Cancelled" }
  ]
}
\`\`\`

---

## Expected Responses (APIs 1–6)
- **200 OK (Accepted):** \`{ "code": "order_received", "status": "accepted", "entity": "order", "action": "create", "id": "ORD-1042", "message": "order create accepted for processing." }\`
- **200 OK (Duplicate):** \`{ "code": "order_received", "status": "unchanged_duplicate", "entity": "order", "action": "create", "id": "ORD-1042", "note": "Identical payload already processed within TTL." }\`
- **400 Validation Error:** \`{ "success": false, "error": "INVALID_CUSTOMER_PHONE", "field": "customer_phone", "message": "..." }\`
- **404 Not Found:** \`{ "success": false, "error": "BUSINESS_NOT_FOUND", "message": "no business found" }\`

---

## 7. Outgoing Callback: Call Lifecycle & Outcomes
\`POST ${callbackUrlExample}\`

**Auth Header Sent by Dialyra:** \`X-Dialyra-Callback-Token: <YOUR_CALLBACK_TOKEN>\`

### Verify in Node.js / Express
\`\`\`js
import crypto from "crypto";
app.use(express.json()); // required so req.body is parsed

app.post("/api/dialyra/order-callback", (req, res) => {
  const expected = process.env.DIALYRA_CALLBACK_TOKEN || "";
  const received = String(req.headers["x-dialyra-callback-token"] || "");
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }
  const { order_id, call_status, event } = req.body;
  // Update your DB (do NOT fire order.update back to Dialyra!)
  return res.status(200).json({ ok: true });
});
\`\`\`

### Verify in PHP / Laravel
\`\`\`php
<?php
Route::post('/api/dialyra/order-callback', function (Request $request) {
    $expected = (string) env('DIALYRA_CALLBACK_TOKEN', '');
    $received = (string) $request->header('X-Dialyra-Callback-Token', '');
    if ($expected === '' || !hash_equals($expected, $received)) {
        return response()->json(['success' => false], 401);
    }
    $orderId = $request->input('order_id');
    $callStatus = $request->input('call_status');
    // Update your DB (do NOT fire order.update back to Dialyra!)
    return response()->json(['ok' => true], 200);
});
\`\`\`

### Sample Payload Sent by Dialyra
\`\`\`json
{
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
}
\`\`\`

## 8. Outgoing Callback: Manual Status Update (Optional)
\`POST ${statusCallbackUrlExample}\` *(auto-derived from your saved Callback URL)*
\`\`\`json
{
  "order_id": "ORD-1042",
  "status": "confirmed",
  "note": "Status updated from Dialyra Management."
}
\`\`\`

---

## 9. Agent Click-to-Call Originate (Direct REST API)
\`POST ${agentCallUrl}\`

*(Bypasses payload modules. Requires the exact same \`X-Dialyra-Timestamp\` and \`X-Dialyra-Signature\` HMAC-SHA256 headers as APIs 1–6.)*

\`\`\`json
{
  "extension": "101",
  "phone": "01720128825"
}
\`\`\`
- **\`extension\`** *(required, string)*: Agent's Dialyra SIP extension (e.g. \`"101"\`).
- **\`phone\`** *(required, string)*: Customer's 11-digit BD mobile number (or 13 digits with \`880\` prefix).
- **Response (200 OK):** \`{ "success": true, "message": "Call initiated from Ext 101 to 01720128825.", "from_extension": "101", "to": "01720128825", "data": { ... } }\`

---

## Important Implementation Rules
1. **Prevent Echo Loops:** Do NOT fire \`order.update\` back to Dialyra when handling \`/order-callback\` or \`/order-status\`.
2. **Verify Token:** Always check \`X-Dialyra-Callback-Token\` with constant-time comparison.
3. **Respond Fast:** Return HTTP \`200\` within **5 seconds**.

---

## Frequently Asked Questions (FAQ)

${faqMd}
`;

    const wooMd = `# Dialyra WooCommerce Integration Guide

> **Store:** \`${storeLabel}\`
> **Security Notice:** Copy your real **Dialyra Token** directly from **Dialyra -> Settings -> Webhooks** (never commit tokens to git).

## Inbound Webhook URL
\`${wooWebhookUrl}\`

## 4-Step Setup Checklist
1. Download and install the latest **Dialyra Connector** plugin ZIP in **WordPress Admin -> Plugins -> Add New -> Upload Plugin**, then activate it.
2. Open **Dialyra Connector** in WordPress Admin, paste the **Webhook URL** above and your **Dialyra Token (Signing Secret)** from **Dialyra -> Settings -> Webhooks**.
3. Copy the **Store Callback URL** and **Callback Token** from WordPress back into **Dialyra -> Settings -> Webhooks** and click **Save**.
4. Click **Save & Test** in WordPress. A green \`Ping 200 OK · Statuses synced\` message confirms your store is connected and HMAC-secured.

## How It Works
The plugin automatically signs every outbound request with \`X-Dialyra-Timestamp\` and \`X-Dialyra-Signature\` (HMAC-SHA256) using your **Dialyra Token**, and handles:
- \`order.created\`, \`order.updated\`, \`order.deleted\`, \`order.restored\`
- \`product.created\`, \`product.updated\`, \`product.deleted\`, \`product.restored\`
- One-time \`/external-status\` sync
- \`/wp-json/dialyra/v1/order-callback\` (verified via \`X-Dialyra-Callback-Token\`)
- \`/wp-json/dialyra/v1/order-status\` (with built-in echo suppression)

## Notes
- Regenerating your **Dialyra Token** in Settings immediately requires updating the Signing Secret in WordPress Admin (otherwise requests return \`401\`).
- Outgoing callbacks from Dialyra include \`X-Dialyra-Callback-Token\` only.
`;

    const content = tab === "custom" ? customMd : wooMd;
    const filename =
      tab === "custom"
        ? "dialyra-custom-v1-integration-guide.md"
        : "dialyra-woocommerce-integration-guide.md";

    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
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

        {/* Platform Switcher + Download .md */}
        <div className="flex flex-wrap items-center gap-2.5 self-start shrink-0">
          <div className="inline-flex p-1 rounded-full bg-surface-container-low dark:bg-zinc-900 border border-outline-variant/30 dark:border-zinc-800">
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

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-outline-variant/40 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-surface-container text-xs font-bold text-on-surface whitespace-nowrap transition-colors cursor-pointer shadow-2xs"
          >
            <Download size={14} className="text-[#411264] dark:text-[#f0a60a]" />
            <span>Download .md</span>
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
                  <li>
                    <strong className="text-on-surface">API 9 (REST):</strong> Agent Click-to-Call →{" "}
                    <code className="text-[#411264] dark:text-purple-300">.../{bizCode}/agents/call/originate</code>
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

          {/* Section 0: REQUIRED HMAC-SHA256 Request Signing */}
          <ApiCard
            number="0"
            title="Required Security: Sign Every Incoming Request (HMAC-SHA256)"
            badge="Mandatory · APIs 1–6"
            badgeTone="setup"
            description="Every incoming POST request (Orders, Products, Ping, and Status Sync) MUST include a valid HMAC-SHA256 signature. Unsigned, tampered, or expired requests are immediately rejected with HTTP 401. You never send your secret token directly — you use it to stamp a tamper-proof hash header."
          >
            {/* 1. Required Headers */}
            <FieldTable
              descriptionHeader="Exact Format & Rules"
              rows={[
                {
                  field: "Content-Type",
                  type: "header",
                  required: "Yes",
                  desc: "Must be application/json.",
                },
                {
                  field: "X-Dialyra-Timestamp",
                  type: "header",
                  required: "Yes",
                  desc: "Current Unix timestamp in SECONDS (digits only, e.g. 1766231327). Unix timestamps are always UTC — NEVER add +6 hours for GMT+6! Do NOT send milliseconds. Must be within ±300 seconds (5 minutes) of UTC.",
                },
                {
                  field: "X-Dialyra-Signature",
                  type: "header",
                  required: "Yes",
                  desc: 'Exact format: "sha256=<64-char-hex-digest>". Computed with HMAC-SHA256 using your Dialyra Token (from Settings → Webhooks) over: timestamp + "." + rawJsonBody.',
                },
              ]}
            />

            {/* 2. Step-by-Step Formula */}
            <div className="p-4 sm:p-5 rounded-xl bg-purple-500/5 border border-purple-500/20 space-y-2.5 text-sm">
              <div className="font-extrabold text-[#411264] dark:text-purple-300">
                Exact 6-Step Signing Recipe (Follow Exactly)
              </div>
              <ol className="list-decimal pl-5 space-y-1.5 text-[13px] text-on-surface-variant leading-relaxed">
                <li>
                  Copy your <strong className="text-on-surface">Dialyra Token</strong> from{" "}
                  <strong>Settings → Webhooks</strong> and save it in your backend{" "}
                  <code>.env</code> as <code>DIALYRA_TOKEN</code>.{" "}
                  <strong>Never expose it in frontend / browser code.</strong>
                </li>
                <li>
                  Serialize your JSON payload into a single string once:{" "}
                  <code>rawBody</code>. <strong>Do not modify, pretty-print, or re-serialize it after this step.</strong>
                </li>
                <li>
                  Get the current Unix time in <strong>seconds</strong>:{" "}
                  <code>timestamp</code> (integer string, e.g. <code>&quot;1766231327&quot;</code>).
                </li>
                <li>
                  Join them with a single dot (<code>.</code>):{" "}
                  <code>signingString = timestamp + &quot;.&quot; + rawBody</code>
                </li>
                <li>
                  Hash with HMAC-SHA256 using <code>DIALYRA_TOKEN</code> and output{" "}
                  <strong>hex</strong>, then prefix with <code>sha256=</code>.
                </li>
                <li>
                  Send <strong>that exact same <code>rawBody</code> string</strong> as the HTTP POST body with both headers attached.
                </li>
              </ol>
            </div>

            {/* 3. Working Code Snippets */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CodeBlock
                id="hmac-node"
                title="Node.js / Express Example"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`import crypto from "crypto";

const DIALYRA_URL = "${customWebhookUrl}";
const DIALYRA_TOKEN = process.env.DIALYRA_TOKEN;

async function sendToDialyra(payload, url = DIALYRA_URL) {
  const rawBody = JSON.stringify(payload); // serialize ONCE
  const timestamp = String(Math.floor(Date.now() / 1000)); // seconds
  const signature =
    "sha256=" +
    crypto
      .createHmac("sha256", DIALYRA_TOKEN)
      .update(\`\${timestamp}.\${rawBody}\`)
      .digest("hex");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Dialyra-Timestamp": timestamp,
      "X-Dialyra-Signature": signature,
    },
    body: rawBody, // send the EXACT rawBody you signed!
  });

  return res.json();
}`}
              />

              <CodeBlock
                id="hmac-php"
                title="PHP / Laravel Example"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`<?php
use Illuminate\\Support\\Facades\\Http;

function sendToDialyra(array $payload, ?string $url = null) {
    $url = $url ?? '${customWebhookUrl}';
    $secret = env('DIALYRA_TOKEN');

    $rawBody = json_encode($payload, JSON_UNESCAPED_SLASHES);
    $timestamp = (string) time(); // Unix seconds
    $signature = 'sha256=' . hash_hmac(
        'sha256',
        $timestamp . '.' . $rawBody,
        $secret
    );

    return Http::withHeaders([
        'X-Dialyra-Timestamp' => $timestamp,
        'X-Dialyra-Signature' => $signature,
    ])->withBody($rawBody, 'application/json')
      ->post($url)
      ->json();
}`}
              />

              <CodeBlock
                id="hmac-python"
                title="Python Example"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`import hashlib, hmac, json, os, time, requests

DIALYRA_URL = "${customWebhookUrl}"
DIALYRA_TOKEN = os.environ["DIALYRA_TOKEN"]

def send_to_dialyra(payload, url=DIALYRA_URL):
    raw_body = json.dumps(payload, separators=(",", ":"))
    timestamp = str(int(time.time()))  # Unix seconds
    sig = hmac.new(
        DIALYRA_TOKEN.encode("utf-8"),
        f"{timestamp}.{raw_body}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    res = requests.post(
        url,
        data=raw_body.encode("utf-8"),  # NOT json=payload!
        headers={
            "Content-Type": "application/json",
            "X-Dialyra-Timestamp": timestamp,
            "X-Dialyra-Signature": f"sha256={sig}",
        },
        timeout=10,
    )
    return res.json()`}
              />

              <CodeBlock
                id="hmac-postman"
                title="Postman Pre-request Script (Auto-Sign)"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`// 1. Set env variable: DIALYRA_TOKEN (make sure environment is selected!)
// 2. Use static JSON values in Body (do NOT put {{vars}} inside raw JSON!)
// 3. Add headers in Postman:
//    X-Dialyra-Timestamp : {{dialyra_timestamp}}
//    X-Dialyra-Signature : {{dialyra_signature}}
// 4. Paste this in the request's "Scripts -> Pre-request" tab:

const secret = pm.environment.get("DIALYRA_TOKEN");
const rawBody = pm.request.body ? pm.request.body.raw : "";
const timestamp = String(Math.floor(Date.now() / 1000));
const signingString = timestamp + "." + rawBody;
const hash = CryptoJS.HmacSHA256(signingString, secret).toString(CryptoJS.enc.Hex);

pm.variables.set("dialyra_timestamp", timestamp);
pm.variables.set("dialyra_signature", "sha256=" + hash);`}
              />
            </div>

            {/* 4. 401 Error Codes Table */}
            <div className="space-y-2">
              <div className="text-sm font-bold text-on-surface">
                Authentication Errors (HTTP 401) &amp; How to Fix
              </div>
              <FieldTable
                descriptionHeader="What Caused It & Exact Fix"
                rows={[
                  {
                    field: "MISSING_SIGNING_SECRET",
                    type: "401",
                    required: "Yes",
                    desc: "This store has no Dialyra Token yet. Go to Settings → Webhooks and click Generate Token.",
                  },
                  {
                    field: "MISSING_SIGNATURE_HEADERS",
                    type: "401",
                    required: "Yes",
                    desc: "One or both headers (X-Dialyra-Timestamp, X-Dialyra-Signature) are missing or empty.",
                  },
                  {
                    field: "INVALID_TIMESTAMP",
                    type: "401",
                    required: "Yes",
                    desc: "Timestamp is not a digits-only integer (e.g. you sent an ISO date string or float).",
                  },
                  {
                    field: "EXPIRED_TIMESTAMP",
                    type: "401",
                    required: "Yes",
                    desc: "Timestamp is more than 5 minutes off UTC — usually caused by sending milliseconds (Date.now()) instead of seconds (Math.floor(Date.now() / 1000)), or server clock drift.",
                  },
                  {
                    field: "INVALID_SIGNATURE",
                    type: "401",
                    required: "Yes",
                    desc: "Hash mismatch. Check: (1) sha256= prefix included, (2) wrong DIALYRA_TOKEN, (3) you signed a different string than the exact raw body sent (extra spaces/newlines or re-serialized JSON).",
                  },
                ]}
              />
            </div>

            {/* 5. Common Mistakes */}
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[13px] text-amber-950 dark:text-amber-200 space-y-1.5">
              <div className="font-bold">Top 5 Mistakes to Avoid</div>
              <ul className="list-disc pl-5 space-y-1">
                <li>Sending <strong>milliseconds</strong> (13 digits) instead of <strong>seconds</strong> (10 digits) in <code>X-Dialyra-Timestamp</code>.</li>
                <li>Forgetting the <code>sha256=</code> prefix on <code>X-Dialyra-Signature</code>.</li>
                <li>Using Python <code>requests.post(..., json=payload)</code> or Axios object auto-serialization after signing a different string — always send the <strong>exact <code>rawBody</code> string</strong> you hashed.</li>
                <li>Forgetting to sign <code>ping</code> (API 5) and <code>/external-status</code> (API 6) — <strong>every</strong> incoming POST requires both headers.</li>
                <li>Regenerating <code>DIALYRA_TOKEN</code> in Settings without updating your server&apos;s <code>.env</code> right away.</li>
              </ul>
            </div>
          </ApiCard>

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
                { field: "action", type: "string", required: "Yes", desc: '"create" for new orders, or "update" to modify an existing order (auto-creates if the order does not exist yet).' },
                { field: "order_id", type: "string | number", required: "Yes", desc: "Your store's unique order ID (used for deduplication, updates, and matching outbound callbacks)." },
                { field: "order_status", type: "string", required: "Yes", desc: 'Your store status key (e.g. "pending", "processing"). Should match the keys sent in API 6 to trigger do_call / dont_call rules.' },
                { field: "customer_name", type: "string", required: "Yes", desc: "Customer's full name shown on the dashboard and call context." },
                { field: "customer_phone", type: "string", required: "Yes", desc: 'Strictly an 11-digit BD mobile number (e.g. "01720128825") or 13 digits with 880 prefix ("+8801720128825"). Normalized and checked against your DNC list.' },
                { field: "delivery_address", type: "string", required: "No", desc: "Single combined delivery address string (recommended for fulfillment, null/empty allowed)." },
                { field: "order_total", type: "number | string", required: "No", desc: "Final payable / COD amount (if provided, must be non-negative; 0 is valid)." },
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

          {/* Expected Incoming Responses Reference */}
          <section className="bg-white dark:bg-[#121215] p-6 sm:p-7 rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-on-surface border-b border-outline-variant/20 dark:border-zinc-800 pb-3">
              Expected Responses (APIs 1–6)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CodeBlock
                id="res-accepted"
                title="HTTP 200 OK — Accepted"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "code": "order_received",
  "status": "accepted",
  "entity": "order",
  "action": "create",
  "id": "ORD-1042",
  "message": "order create accepted for processing."
}`}
              />
              <CodeBlock
                id="res-duplicate"
                title="HTTP 200 OK — Unchanged Duplicate"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "code": "order_received",
  "status": "unchanged_duplicate",
  "entity": "order",
  "action": "create",
  "id": "ORD-1042",
  "note": "Identical payload already processed within TTL."
}`}
              />
              <CodeBlock
                id="res-400"
                title="HTTP 400 — Validation Error"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "success": false,
  "error": "INVALID_CUSTOMER_PHONE",
  "field": "customer_phone",
  "message": "Validation failed: '12345' must be an 11-digit phone number."
}`}
              />
              <CodeBlock
                id="res-404"
                title="HTTP 404 — Unknown Business Code"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "success": false,
  "error": "BUSINESS_NOT_FOUND",
  "message": "no business found"
}`}
              />
            </div>
          </section>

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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CodeBlock
                id="cb-verify-node"
                title="Verify Callback in Node.js / Express"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`import crypto from "crypto";
app.use(express.json()); // required so req.body is parsed

app.post("/api/dialyra/order-callback", (req, res) => {
  const expected = process.env.DIALYRA_CALLBACK_TOKEN || "";
  const received = String(req.headers["x-dialyra-callback-token"] || "");

  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (!expected || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ success: false, message: "Unauthorized" });
  }

  const { order_id, call_status, event } = req.body;
  // TODO: Update your DB (do NOT fire order.update back to Dialyra!)
  return res.status(200).json({ ok: true });
});`}
              />
              <CodeBlock
                id="cb-verify-php"
                title="Verify Callback in PHP / Laravel"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`<?php
Route::post('/api/dialyra/order-callback', function (Request $request) {
    $expected = (string) env('DIALYRA_CALLBACK_TOKEN', '');
    $received = (string) $request->header('X-Dialyra-Callback-Token', '');

    if ($expected === '' || !hash_equals($expected, $received)) {
        return response()->json(['success' => false], 401);
    }

    $orderId = $request->input('order_id');
    $callStatus = $request->input('call_status');
    // TODO: Update your DB (do NOT fire order.update back to Dialyra!)
    return response()->json(['ok' => true], 200);
});`}
              />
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

          {/* API 9: Agent Click-to-Call Originate */}
          <ApiCard
            number="9"
            title="Agent Click-to-Call Originate (Direct REST API)"
            badge="Incoming · REST · HMAC Required"
            description="Initiate a direct call from an agent's SIP extension to a customer phone number right from your own admin panel. This endpoint bypasses payload modules (direct REST API) and requires the exact same X-Dialyra-Timestamp and X-Dialyra-Signature HMAC-SHA256 headers as APIs 1–6. Dialyra forwards the call to Main Engine using your store's X-Dialyra-Access-Token."
          >
            <EndpointBar
              id="ep-agent-call"
              direction="Incoming"
              url={agentCallUrl}
              onCopy={handleCopy}
              copiedKey={copiedKey}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CodeBlock
                id="agent-call-req"
                title="Request Body (JSON)"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "extension": "101",
  "phone": "01720128825"
}`}
              />
              <CodeBlock
                id="agent-call-res"
                title="Response (HTTP 200 OK)"
                copiedKey={copiedKey}
                onCopy={handleCopy}
                code={`{
  "success": true,
  "message": "Call initiated from Ext 101 to 01720128825.",
  "from_extension": "101",
  "to": "01720128825",
  "data": {}
}`}
              />
            </div>
            <FieldTable
              rows={[
                { field: "extension", type: "string", required: "Yes", desc: 'Agent SIP extension assigned in Dialyra (e.g. "101"). Also accepts alias "from_extension".' },
                { field: "phone", type: "string", required: "Yes", desc: 'Customer 11-digit BD mobile number (e.g. "01720128825") or 13 digits with 880 prefix. Also accepts alias "to".' },
                { field: "timeout_seconds", type: "number", required: "No", desc: "Ring timeout in seconds (10–120, defaults to 30)." },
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
          badge="Plugin · Two-Way HMAC Sync"
          description="Follow these 4 simple steps to connect your WooCommerce store with automatic HMAC-SHA256 signing."
        >
          <EndpointBar
            id="ep-woo-webhook"
            direction="Incoming"
            url={wooWebhookUrl}
            onCopy={handleCopy}
            copiedKey={copiedKey}
          />
          <ol className="list-decimal pl-5 space-y-2 text-sm text-on-surface-variant leading-relaxed">
            <li>
              Download and install the latest <strong className="text-on-surface">Dialyra Connector</strong> plugin ZIP in{" "}
              <strong>WordPress Admin → Plugins → Add New → Upload Plugin</strong>, then activate it.
            </li>
            <li>
              Open <strong className="text-on-surface">Dialyra Connector</strong> in WordPress Admin, paste the{" "}
              <strong className="text-on-surface">Webhook URL</strong> above and your{" "}
              <strong className="text-on-surface">Dialyra Token (Signing Secret)</strong> from{" "}
              <strong>Dialyra → Settings → Webhooks</strong>.
            </li>
            <li>
              Copy the <strong className="text-on-surface">Store Callback URL</strong> and{" "}
              <strong className="text-on-surface">Callback Token</strong> from WordPress back into{" "}
              <strong>Dialyra → Settings → Webhooks</strong> and click Save.
            </li>
            <li>
              Click <strong className="text-on-surface">Save &amp; Test</strong> in WordPress. A green{" "}
              <code>Ping 200 OK · Statuses synced</code> message confirms your store is connected and HMAC-secured.
            </li>
            <li>
              <em>(Optional — Agent Click-to-Call)</em> In <strong className="text-on-surface">Dialyra Connector → 3. Agent Extensions</strong>{" "}
              (Admins only), assign a Dialyra SIP extension to each WordPress user and click <strong>Save Extensions</strong>. A phone icon will appear beside each order in WooCommerce Orders (HPOS &amp; legacy).
            </li>
          </ol>
          <p className="text-xs text-on-surface-variant leading-relaxed pt-1">
            The plugin automatically signs every outbound request with{" "}
            <code>X-Dialyra-Timestamp</code> and <code>X-Dialyra-Signature</code> (HMAC-SHA256) and handles{" "}
            <code>order.*</code>, <code>product.*</code>, one-time <code>/external-status</code> sync,{" "}
            <code>/wp-json/dialyra/v1/order-callback</code>, and <code>/wp-json/dialyra/v1/order-status</code>{" "}
            with built-in echo suppression.
          </p>
        </ApiCard>
      )}

      {/* Frequently Asked Questions (Dropdown Accordion) */}
      <section className="bg-white dark:bg-[#121215] p-6 sm:p-7 rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 border-b border-outline-variant/20 dark:border-zinc-800 pb-3.5">
          <HelpCircle size={20} className="text-[#411264] dark:text-[#f0a60a]" />
          <h2 className="text-lg sm:text-xl font-extrabold text-on-surface">
            Frequently Asked Questions (FAQ)
          </h2>
        </div>

        <div className="divide-y divide-outline-variant/20 dark:divide-zinc-800">
          {INTEGRATION_FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-3 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left py-1.5 cursor-pointer group"
                >
                  <span className="text-sm font-bold text-on-surface group-hover:text-[#9a55ff] transition-colors">
                    {item.q}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-on-surface-variant transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#9a55ff]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-1.5 pb-1 pr-8 text-[13px] text-on-surface-variant leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
