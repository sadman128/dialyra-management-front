/**
 * Dialyra Management API Client
 * Fully typed client implementing Phase 6 REST Endpoints (part-6-management-apis.md & .planning/frontend_update.md)
 * Zero external dependencies: uses native fetch with configurable baseURL.
 * Automatically falls back to mock responses unless NEXT_PUBLIC_USE_MOCK === 'false'.
 */

import {
  mockBusinesses,
  mockCalls,
  mockProducts,
  mockFlows,
  mockAudioAssets,
  ProductItem,
  CallRecord,
  FlowSummary,
  BusinessStore,
  DepartmentItem,
  AgentItem,
  ExtensionItem,
  AudioAssetItem,
} from "@/mock/mockData";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const USE_MOCK =
  process.env.NEXT_PUBLIC_USE_MOCK !== "false";

// ==========================================
// TOKEN & BUSINESS CONTEXT HELPERS
// ==========================================

export function getAccessToken(): string | null {
  return typeof window !== "undefined"
    ? localStorage.getItem("dialyra_access_token") || localStorage.getItem("dialyra_token")
    : null;
}

export function getRefreshToken(): string | null {
  return typeof window !== "undefined"
    ? localStorage.getItem("dialyra_refresh_token")
    : null;
}

export function getActiveBusinessId(): number | string {
  if (typeof window === "undefined") return "biz-1";
  const stored = localStorage.getItem("dialyra_active_business_id");
  return stored || "biz-1";
}

// ==========================================
// TYPE DEFINITIONS
// ==========================================

export interface DashboardMetrics {
  timeframe: string;
  timeframes?: Record<
    string,
    {
      confirmed: number;
      noAnswer: number;
      cancelled: number;
      inQueue: number;
      confirmedRevenueFormatted?: string;
      cancelledRevenueFormatted?: string;
      summaryText?: string;
      queueBadge?: string;
      queueFootnote?: string;
    }
  >;
  metrics: {
    todayCalls: number;
    confirmedOrders: number;
    noAnswerCount: number;
    cancelledCount: number;
    confirmationRate: number;
    waitingQueueCount: number;
    scheduledRetriesCount: number;
    averageDurationSec: number;
  };
  concurrency: {
    activeChannels: number;
    maxChannels: number;
    utilizationPercent: number;
  };
  outcomesDonut: {
    confirmed: number;
    inQueue: number;
    noAnswer: number;
    cancelled: number;
  };
  wallet?: {
    balance: number;
    balanceFormatted: string;
    currency: string;
    averageDailySpend: number;
    estimatedDaysRemaining: number;
  };
}

export interface ProductPayload {
  external_id?: string;
  name: string;
  price: number;
  formatted_price?: string;
  flow_id?: string | number;
  flowId?: string | number;
  sku?: string; // deprecated alias
  active?: boolean;
}

export interface ProductPreviewResponse {
  has_headers: boolean;
  detected_headers: string[];
  has_flow_column: boolean;
  default_flow: {
    id: number | string;
    name: string;
  };
  column_mapping: {
    external_id: string;
    name: string;
    price: string;
    flow: string;
  };
  total_rows: number;
  preview_rows: ProductItem[];
  all_parsed_rows?: ProductItem[];
}

export interface TelephonySettings {
  call_enabled: boolean;
  instant_call: boolean;
  concurrent_calls: number;
  auto_retry: boolean;
  max_retry: number;
  retry_delay_mins: number;
  call_delay_mins: number;
  default_flow_id: string | number;
}

export interface StoreSettings extends TelephonySettings {
  business_id: string | number;
  business_code: string;
  platform: "woocommerce" | "shopify" | "custom";
  platform_version: string | null;
  webhook_url: string;
  domain: string;
  timezone: string;
  callback_url?: string;
  callback_secret?: string;
}

export interface ScheduleItemPayload {
  id?: string;
  name: string;
  days: string[];
  startTime: string;
  endTime: string;
  enabled: boolean;
}

export interface CallHistoryQuery {
  page?: number;
  limit?: number;
  status?: "confirmed" | "cancelled" | "no_answer" | "busy" | "all";
}

export interface PaginatedCallsResponse {
  data: CallRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface CallQueueItem {
  id: string | number;
  order_id: string;
  customer_name: string;
  phone: string;
  flow_name: string;
  attempts: number;
  max_attempts: number;
  next_attempt_at: string;
  status: "queued" | "dialing" | "paused";
}

// ==========================================
// UNIVERSAL API CLIENT INTERCEPTOR
// ==========================================

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken();
  const businessId = getActiveBusinessId();

  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
    "X-Business-ID": String(businessId),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (
    options.body &&
    typeof options.body === "object" &&
    !(options.body instanceof FormData)
  ) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }

  let res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Handle Token Expiration (401) via refresh_token
  if (res.status === 401 && getRefreshToken()) {
    try {
      const refreshRes = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: getRefreshToken() }),
      });

      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        if (typeof window !== "undefined") {
          localStorage.setItem("dialyra_access_token", refreshData.access_token);
          localStorage.setItem("dialyra_token", refreshData.access_token);
          if (refreshData.refresh_token) {
            localStorage.setItem("dialyra_refresh_token", refreshData.refresh_token);
          }
        }

        // Retry original request with fresh token
        headers["Authorization"] = `Bearer ${refreshData.access_token}`;
        res = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          headers,
        });
      } else {
        if (typeof window !== "undefined") {
          localStorage.removeItem("dialyra_access_token");
          localStorage.removeItem("dialyra_token");
          localStorage.removeItem("dialyra_refresh_token");
        }
      }
    } catch (_) {
      // Refresh failed
    }
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Request failed with status ${res.status}`
    );
  }

  return res.json() as Promise<T>;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiClient<T>(path, options);
}

// ==========================================
// MOCK DATA STORES FOR TELEPHONY
// ==========================================

let mockDepartmentsStore: DepartmentItem[] = [
  {
    id: "dept-1",
    name: "Customer Support",
    description: "General order queries and confirmation checks",
    strategy: "round_robin",
    status: "active",
    metadata: {
      queue_number: "4001",
      timeout: 30,
      fallback: "Voicemail",
    },
    agentCount: 3,
  },
  {
    id: "dept-2",
    name: "Order Escalations",
    description: "Urgent delivery modifications and cancellations",
    strategy: "simultaneous",
    status: "active",
    metadata: {
      queue_number: "4002",
      timeout: 20,
      fallback: "Supervisor #103",
    },
    agentCount: 2,
  },
];

let mockAgentsStore: AgentItem[] = [
  {
    id: "ag-1",
    name: "Sadman Kabir",
    email: "sadman@store.com",
    phone: "+8801720128825",
    sip_extension: "101",
    sip_username: "agent_101",
    sip_secret: "dY!89_kLq#2m9",
    status: "active",
    availability_status: "available",
    max_concurrent_calls: 1,
    metadata: {
      role: "Lead Dispatcher",
      department: "Customer Support",
    },
  },
  {
    id: "ag-2",
    name: "Customer Rep B",
    email: "rep2@store.com",
    phone: "+8801822334455",
    sip_extension: "102",
    sip_username: "agent_102",
    sip_secret: "vT!44_wMn#9p1",
    status: "active",
    availability_status: "busy",
    max_concurrent_calls: 1,
    metadata: {
      role: "Tier-1 Support",
      department: "Customer Support",
    },
  },
];

let mockExtensionsStore: ExtensionItem[] = [
  {
    id: "ext-1",
    extension: "101",
    display_name: "Sadman Kabir (Desk 101)",
    transport: "transport-udp",
    context: "dialyra-ivr",
    is_bound: true,
    agent_id: 1,
    status: "active",
    created_at: "2026-11-01",
  },
  {
    id: "ext-2",
    extension: "102",
    display_name: "Rep B (Desk 102)",
    transport: "transport-udp",
    context: "dialyra-ivr",
    is_bound: true,
    agent_id: 2,
    status: "active",
    created_at: "2026-11-01",
  },
];

let mockQueueStore: CallQueueItem[] = [
  {
    id: "q-101",
    order_id: "1047",
    customer_name: "Fahim Shahriar",
    phone: "+8801733445566",
    flow_name: "Order Confirmation Flow",
    attempts: 1,
    max_attempts: 3,
    next_attempt_at: "In 4 mins",
    status: "queued",
  },
  {
    id: "q-102",
    order_id: "1048",
    customer_name: "Nusrat Jahan",
    phone: "+8801811998877",
    flow_name: "High Value Verification Flow",
    attempts: 0,
    max_attempts: 3,
    next_attempt_at: "Immediate",
    status: "queued",
  },
];

// ==========================================
// CSV PARSING ENGINE (RULES A & B)
// ==========================================

export function parseCsvProducts(
  csvText: string,
  defaultFlow: { id: number | string; name: string }
): ProductPreviewResponse {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return {
      has_headers: false,
      detected_headers: [],
      has_flow_column: false,
      default_flow: defaultFlow,
      column_mapping: {
        external_id: "Column A",
        name: "Column B",
        price: "Column C",
        flow: `Auto Default (${defaultFlow.name})`,
      },
      total_rows: 0,
      preview_rows: [],
      all_parsed_rows: [],
    };
  }

  // Parse CSV line taking quotes and thousands separators into account
  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(cur.trim().replace(/^"|"$/g, ""));
        cur = "";
      } else {
        cur += char;
      }
    }
    result.push(cur.trim().replace(/^"|"$/g, ""));
    return result;
  };

  const rawFirstRow = parseLine(lines[0]);
  const lowerRow0 = rawFirstRow.map((c) => c.toLowerCase());

  // Synonym matching for Rule A
  const idSynonyms = ["external_id", "external id", "product_id", "product id", "id", "vendor_id", "code", "item", "sku"];
  const nameSynonyms = ["name", "product_name", "product name", "title", "item_name"];
  const priceSynonyms = ["price", "unit_price", "unit price", "cost", "rate", "amount", "mrp"];
  const flowSynonyms = ["flow", "flow_id", "flow id", "flow_name", "ivr", "assigned_flow"];

  const idColIdx = lowerRow0.findIndex((c) => idSynonyms.some((s) => c === s || c.includes(s)));
  const nameColIdx = lowerRow0.findIndex((c) => nameSynonyms.some((s) => c === s || c.includes(s)));
  const priceColIdx = lowerRow0.findIndex((c) => priceSynonyms.some((s) => c === s || c.includes(s)));
  const flowColIdx = lowerRow0.findIndex((c) => flowSynonyms.some((s) => c === s || c.includes(s)));

  const hasHeaders = idColIdx !== -1 || nameColIdx !== -1 || priceColIdx !== -1;
  const startRow = hasHeaders ? 1 : 0;
  const hasFlowCol = flowColIdx !== -1;

  const parsedItems: ProductItem[] = [];

  for (let i = startRow; i < lines.length; i++) {
    const cols = parseLine(lines[i]);
    if (cols.length < 2) continue;

    let externalId = "";
    let name = "";
    let priceNum = 0;
    let flowId = defaultFlow.id;
    let flowName = defaultFlow.name;

    if (hasHeaders) {
      externalId = idColIdx !== -1 && cols[idColIdx] ? cols[idColIdx] : `EXT-${i + 100}`;
      name = nameColIdx !== -1 && cols[nameColIdx] ? cols[nameColIdx] : `Product ${i}`;
      const rawPrice = priceColIdx !== -1 && cols[priceColIdx] ? cols[priceColIdx] : "0";
      priceNum = parseFloat(rawPrice.replace(/[^0-9.]/g, "")) || 0;

      if (hasFlowCol && cols[flowColIdx]) {
        const query = cols[flowColIdx].toLowerCase();
        const matched = mockFlows.find(
          (f) => String(f.id).toLowerCase() === query || f.name.toLowerCase().includes(query)
        );
        if (matched) {
          flowId = matched.id;
          flowName = matched.name;
        }
      }
    } else {
      // Positional default (Rule B)
      if (cols.length === 3) {
        // Standard 3-column: A: external_id, B: name, C: price
        externalId = cols[0] || `EXT-${i + 100}`;
        name = cols[1] || `Product ${i}`;
        priceNum = parseFloat((cols[2] || "0").replace(/[^0-9.]/g, "")) || 0;
      } else if (cols.length >= 4) {
        // 4-column: A: external_id, B: name, C: flow, D: price
        externalId = cols[0] || `EXT-${i + 100}`;
        name = cols[1] || `Product ${i}`;
        const query = (cols[2] || "").toLowerCase();
        const matched = mockFlows.find(
          (f) => String(f.id).toLowerCase() === query || f.name.toLowerCase().includes(query)
        );
        if (matched) {
          flowId = matched.id;
          flowName = matched.name;
        }
        priceNum = parseFloat((cols[3] || "0").replace(/[^0-9.]/g, "")) || 0;
      } else {
        externalId = cols[0] || `EXT-${i + 100}`;
        name = cols[1] || `Product ${i}`;
      }
    }

    parsedItems.push({
      id: `imp-${Date.now()}-${i}`,
      external_id: externalId,
      productId: externalId,
      name,
      price: priceNum,
      formatted_price: `৳ ${priceNum.toLocaleString("en-BD")}`,
      flow_id: flowId,
      flowId: String(flowId),
      flow_name: flowName,
      flowName,
      is_active: true,
      created_at: new Date().toISOString(),
      createdAt: new Date().toISOString().split("T")[0],
    });
  }

  const colMapping = {
    external_id: hasHeaders && idColIdx !== -1 ? `Column ${String.fromCharCode(65 + idColIdx)} (${rawFirstRow[idColIdx]})` : "Column A (ID)",
    name: hasHeaders && nameColIdx !== -1 ? `Column ${String.fromCharCode(65 + nameColIdx)} (${rawFirstRow[nameColIdx]})` : "Column B (Title)",
    price: hasHeaders && priceColIdx !== -1 ? `Column ${String.fromCharCode(65 + priceColIdx)} (${rawFirstRow[priceColIdx]})` : hasHeaders ? "Not specified" : colsLengthName(lines[0]),
    flow: hasFlowCol
      ? `Column ${String.fromCharCode(65 + flowColIdx)} (${rawFirstRow[flowColIdx]})`
      : `Auto Default (${defaultFlow.name})`,
  };

  return {
    has_headers: hasHeaders,
    detected_headers: hasHeaders ? rawFirstRow : [],
    has_flow_column: hasFlowCol,
    default_flow: defaultFlow,
    column_mapping: colMapping,
    total_rows: parsedItems.length,
    preview_rows: parsedItems.slice(0, 5),
    all_parsed_rows: parsedItems,
  };
}

function colsLengthName(firstLine: string): string {
  const parts = firstLine.split(",");
  return parts.length >= 4 ? "Column D (Cost)" : "Column C (Cost)";
}

// ==========================================
// API CLIENT IMPLEMENTATION
// ==========================================

export const api = {
  // 1. Dashboard Analytics
  dashboard: {
    async getMetrics(timeframe: string = "today"): Promise<DashboardMetrics> {
      if (USE_MOCK) {
        return {
          timeframe,
          metrics: {
            todayCalls: 38,
            confirmedOrders: 18,
            noAnswerCount: 11,
            cancelledCount: 9,
            confirmationRate: 47.4,
            waitingQueueCount: 3,
            scheduledRetriesCount: 2,
            averageDurationSec: 28,
          },
          concurrency: {
            activeChannels: 2,
            maxChannels: 5,
            utilizationPercent: 40.0,
          },
          outcomesDonut: {
            confirmed: 18,
            inQueue: 3,
            noAnswer: 11,
            cancelled: 9,
          },
          wallet: {
            balance: 500.0,
            balanceFormatted: "৳ 500.00 BDT",
            currency: "BDT",
            averageDailySpend: 14.25,
            estimatedDaysRemaining: 35,
          },
        };
      }
      return request<DashboardMetrics>(`/api/v1/dashboard/metrics?timeframe=${encodeURIComponent(timeframe)}`);
    },

    async getRecentCalls(limit: number = 10): Promise<CallRecord[]> {
      if (USE_MOCK) {
        return mockCalls.slice(0, limit);
      }
      return request<CallRecord[]>(`/api/v1/dashboard/recent-calls?limit=${limit}`);
    },
  },

  // 2. Products Management (Strictly external_id, No SKU)
  products: {
    async list(): Promise<ProductItem[]> {
      if (USE_MOCK) {
        return mockProducts;
      }
      return request<ProductItem[]>("/api/v1/products");
    },

    async preview(
      fileOrText: File | string,
      defaultFlow?: { id: number | string; name: string }
    ): Promise<ProductPreviewResponse> {
      const activeFlow = defaultFlow || { id: "flow-1", name: "Standard Order Confirmation Flow" };

      if (USE_MOCK) {
        let text = "";
        if (typeof fileOrText === "string") {
          text = fileOrText;
        } else {
          text = await fileOrText.text();
        }
        return parseCsvProducts(text, activeFlow);
      }

      if (typeof fileOrText === "string") {
        return request<ProductPreviewResponse>("/api/v1/products/preview", {
          method: "POST",
          body: JSON.stringify({ csv_text: fileOrText }),
        });
      }

      const formData = new FormData();
      formData.append("file", fileOrText);
      return request<ProductPreviewResponse>("/api/v1/products/preview", {
        method: "POST",
        body: formData,
      });
    },

    async create(payload: ProductPayload): Promise<ProductItem> {
      const extId = payload.external_id || payload.sku || `EXT-${Date.now().toString().slice(-4)}`;
      if (USE_MOCK) {
        const item: ProductItem = {
          id: `prod-${Date.now()}`,
          businessId: "biz-1",
          external_id: extId,
          productId: extId,
          name: payload.name,
          price: payload.price,
          formatted_price: `৳ ${Number(payload.price).toLocaleString("en-BD")}`,
          flowId: String(payload.flow_id || payload.flowId || "flow-1"),
          flow_id: payload.flow_id || payload.flowId || "flow-1",
          flowName: "Default Order Confirmation",
          flow_name: "Default Order Confirmation",
          is_active: payload.active ?? true,
          createdAt: new Date().toISOString().split("T")[0],
          created_at: new Date().toISOString(),
        };
        mockProducts.unshift(item);
        return item;
      }
      return request<ProductItem>("/api/v1/products", {
        method: "POST",
        body: JSON.stringify({
          external_id: extId,
          name: payload.name,
          price: payload.price,
          flow_id: payload.flow_id || payload.flowId,
        }),
      });
    },

    async update(id: string | number, payload: Partial<ProductPayload>): Promise<ProductItem> {
      if (USE_MOCK) {
        const existing = mockProducts.find((p) => String(p.id) === String(id)) || mockProducts[0];
        const updated: ProductItem = {
          ...existing,
          name: payload.name ?? existing.name,
          external_id: payload.external_id ?? existing.external_id,
          productId: payload.external_id ?? existing.productId,
          flowId: payload.flow_id !== undefined ? String(payload.flow_id) : (payload.flowId !== undefined ? String(payload.flowId) : existing.flowId),
          flow_id: payload.flow_id ?? payload.flowId ?? existing.flow_id,
          price: payload.price ?? existing.price,
          formatted_price: payload.price !== undefined ? `৳ ${Number(payload.price).toLocaleString("en-BD")}` : existing.formatted_price,
        };
        return updated;
      }
      return request<ProductItem>(`/api/v1/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async delete(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/products/${id}`, {
        method: "DELETE",
      });
    },

    async updateFlow(productId: string | number, flowId: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/products/${productId}/flow`, {
        method: "PUT",
        body: JSON.stringify({ flow_id: flowId }),
      });
    },

    async importCsv(
      fileOrItems: FormData | { products: ProductItem[] }
    ): Promise<{ imported: number; failed: number }> {
      if (USE_MOCK) {
        const count = fileOrItems instanceof FormData ? 12 : fileOrItems.products.length;
        return { imported: count, failed: 0 };
      }
      if (fileOrItems instanceof FormData) {
        return request<{ imported: number; failed: number }>("/api/v1/products/import", {
          method: "POST",
          body: fileOrItems,
        });
      }
      return request<{ imported: number; failed: number }>("/api/v1/products/import", {
        method: "POST",
        body: JSON.stringify(fileOrItems),
      });
    },
  },

  // 3. Flow Setup & Proxy
  flows: {
    async list(): Promise<FlowSummary[]> {
      if (USE_MOCK) {
        return mockFlows;
      }
      return request<FlowSummary[]>("/api/v1/flows");
    },

    async setDefault(flowId: string | number): Promise<{ success: boolean; default_flow_id: string | number }> {
      if (USE_MOCK) {
        return { success: true, default_flow_id: flowId };
      }
      return request<{ success: boolean; default_flow_id: string | number }>("/api/v1/settings/default-flow", {
        method: "PUT",
        body: JSON.stringify({ default_flow_id: flowId }),
      });
    },

    async getNodes(flowId: string | number): Promise<{ nodes: unknown[]; edges: unknown[] }> {
      if (USE_MOCK) return { nodes: [], edges: [] };
      const [nodes, edges] = await Promise.all([
        request<unknown[]>(`/api/v1/flows/${flowId}/nodes`),
        request<unknown[]>(`/api/v1/flows/${flowId}/edges`),
      ]);
      return { nodes, edges };
    },

    async publish(flowId: string | number, payload?: { menus?: unknown[] }): Promise<{ success: boolean }> {
      if (USE_MOCK) return { success: true };
      return request<{ success: boolean }>(`/api/v1/flows/${flowId}/publish`, {
        method: "POST",
        body: JSON.stringify(payload || {}),
      });
    },
  },

  // 4. Settings & Telephony Controls (with 8-character hex secret code)
  settings: {
    async get(): Promise<StoreSettings> {
      if (USE_MOCK) {
        const active = mockBusinesses[0];
        const code = active.business_code || "c9f82a1b";
        const platform = active.platform || "woocommerce";
        const version = active.platform_version || "11.3.1";
        const webhookUrl = platform === "woocommerce" && version
          ? `https://manager.dialyra.com/api/v1/inbound/webhook/woocommerce-${version.replace(/\./g, "-")}/${code}`
          : `https://manager.dialyra.com/api/v1/inbound/webhook/custom/${code}`;

        return {
          business_id: active.id,
          business_code: code,
          platform,
          platform_version: version,
          webhook_url: webhookUrl,
          domain: active.domain,
          timezone: active.timezone,
          call_enabled: active.call_enabled ?? true,
          instant_call: active.instant_call ?? false,
          concurrent_calls: active.concurrent_calls ?? 3,
          auto_retry: active.auto_retry ?? true,
          max_retry: active.max_retry ?? 3,
          retry_delay_mins: active.retry_delay_mins ?? 15,
          call_delay_mins: active.call_delay_mins ?? 0,
          default_flow_id: active.default_flow_id ?? "flow-1",
          callback_url: active.callback_url || "https://songsharerbazar.com.bd/api/dialyra-callback",
          callback_secret: active.callback_secret || "mock_secret_whsec_948f217e293041c7fa10982348",
        };
      }
      return request<StoreSettings>("/api/v1/business-settings");
    },

    async update(payload: Partial<StoreSettings>): Promise<StoreSettings> {
      if (USE_MOCK) {
        const current = await api.settings.get();
        return { ...current, ...payload };
      }
      return request<StoreSettings>("/api/v1/business-settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async updateTelephony(payload: TelephonySettings): Promise<TelephonySettings> {
      if (USE_MOCK) {
        return payload;
      }
      return request<TelephonySettings>("/api/v1/business-settings/telephony", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async getSchedules(): Promise<ScheduleItemPayload[]> {
      if (USE_MOCK) {
        return [
          {
            id: "sched-1",
            name: "Standard Calling Window",
            days: ["Mon", "Tue", "Wed", "Thu", "Sun"],
            startTime: "09:00",
            endTime: "18:00",
            enabled: true,
          },
          {
            id: "sched-2",
            name: "Weekend Evening Window",
            days: ["Fri", "Sat"],
            startTime: "10:00",
            endTime: "16:00",
            enabled: true,
          },
        ];
      }
      return request<ScheduleItemPayload[]>("/api/v1/settings/schedules");
    },

    async updateSchedules(schedules: ScheduleItemPayload[]): Promise<{ success: boolean; schedules: ScheduleItemPayload[] }> {
      if (USE_MOCK) {
        return { success: true, schedules };
      }
      return request<{ success: boolean; schedules: ScheduleItemPayload[] }>("/api/v1/settings/schedules", {
        method: "PUT",
        body: JSON.stringify({ schedules }),
      });
    },

    async regenerateWebhookCode(): Promise<{ business_code: string; webhook_url: string }> {
      if (USE_MOCK) {
        // Generate unguessable 8-char random hex code (regex ^[0-9a-f]{8}$)
        const hex = Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, "0");
        return {
          business_code: hex,
          webhook_url: `https://manager.dialyra.com/api/v1/inbound/webhook/woocommerce-11-3-1/${hex}`,
        };
      }
      return request<{ business_code: string; webhook_url: string }>("/api/v1/business-settings/regenerate-code", {
        method: "POST",
      });
    },
  },

  // 5. Call History & Retries
  calls: {
    async list(params?: CallHistoryQuery): Promise<PaginatedCallsResponse> {
      if (USE_MOCK) {
        let filtered = [...mockCalls];
        if (params?.status && params.status !== "all") {
          filtered = filtered.filter(
            (c) => c.outcome.toLowerCase() === params.status?.toLowerCase()
          );
        }
        const limit = params?.limit || 20;
        const page = params?.page || 1;
        const start = (page - 1) * limit;
        return {
          data: filtered.slice(start, start + limit),
          total: filtered.length,
          page,
          limit,
        };
      }
      const query = new URLSearchParams();
      if (params?.page) query.set("page", String(params.page));
      if (params?.limit) query.set("limit", String(params.limit));
      if (params?.status) query.set("status", params.status);
      return request<PaginatedCallsResponse>(`/api/v1/calls/history?${query.toString()}`);
    },

    async retry(orderId: string): Promise<{ success: boolean; queued: boolean; orderId: string }> {
      if (USE_MOCK) {
        return { success: true, queued: true, orderId };
      }
      return request<{ success: boolean; queued: boolean; orderId: string }>(`/api/v1/orders/${orderId}/retry`, {
        method: "POST",
      });
    },
  },

  // 6. Departments
  departments: {
    async list(): Promise<DepartmentItem[]> {
      if (USE_MOCK) return mockDepartmentsStore;
      const res = await request<{ items: DepartmentItem[] }>("/api/v1/departments");
      return res.items;
    },
    async create(dept: Partial<DepartmentItem>): Promise<DepartmentItem> {
      if (USE_MOCK) {
        const item: DepartmentItem = {
          id: `dept-${Date.now()}`,
          name: dept.name || "New Department",
          description: dept.description,
          strategy: dept.strategy || "round_robin",
          status: dept.status || "active",
          metadata: dept.metadata,
          agentCount: 0,
        };
        mockDepartmentsStore.push(item);
        return item;
      }
      return request<DepartmentItem>("/api/v1/departments", { method: "POST", body: JSON.stringify(dept) });
    },
    async update(id: string | number, dept: Partial<DepartmentItem>): Promise<DepartmentItem> {
      if (USE_MOCK) {
        mockDepartmentsStore = mockDepartmentsStore.map((d) => (String(d.id) === String(id) ? { ...d, ...dept } : d));
        return mockDepartmentsStore.find((d) => String(d.id) === String(id))!;
      }
      return request<DepartmentItem>(`/api/v1/departments/${id}`, { method: "PUT", body: JSON.stringify(dept) });
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        mockDepartmentsStore = mockDepartmentsStore.filter((d) => String(d.id) !== String(id));
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/departments/${id}`, { method: "DELETE" });
    },
  },

  // 7. Agents
  agents: {
    async list(): Promise<AgentItem[]> {
      if (USE_MOCK) return mockAgentsStore;
      const res = await request<{ items: AgentItem[] }>("/api/v1/agents");
      return res.items;
    },
    async create(agent: Partial<AgentItem>): Promise<AgentItem> {
      if (USE_MOCK) {
        const item: AgentItem = {
          id: `ag-${Date.now()}`,
          name: agent.name || "New Agent",
          email: agent.email || "agent@store.com",
          phone: agent.phone,
          sip_extension: agent.sip_extension || "103",
          sip_username: `agent_${agent.sip_extension || "103"}`,
          sip_secret: "mock_secret_sip_key",
          status: agent.status || "active",
          availability_status: agent.availability_status || "available",
          max_concurrent_calls: 1,
          metadata: agent.metadata,
        };
        mockAgentsStore.push(item);
        return item;
      }
      return request<AgentItem>("/api/v1/agents", { method: "POST", body: JSON.stringify(agent) });
    },
    async setAvailability(
      id: string | number,
      status: "available" | "busy" | "offline" | "paused"
    ): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        mockAgentsStore = mockAgentsStore.map((a) =>
          String(a.id) === String(id) ? { ...a, availability_status: status } : a
        );
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/agents/${id}/availability`, {
        method: "POST",
        body: JSON.stringify({ availability_status: status }),
      });
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        mockAgentsStore = mockAgentsStore.filter((a) => String(a.id) !== String(id));
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/agents/${id}`, { method: "DELETE" });
    },
  },

  // 8. Extensions
  extensions: {
    async list(): Promise<ExtensionItem[]> {
      if (USE_MOCK) return mockExtensionsStore;
      const res = await request<{ items: ExtensionItem[] }>("/api/v1/extensions");
      return res.items;
    },
    async create(ext: Partial<ExtensionItem>): Promise<ExtensionItem> {
      if (USE_MOCK) {
        const item: ExtensionItem = {
          id: `ext-${Date.now()}`,
          extension: ext.extension || "104",
          display_name: ext.display_name || "New Extension",
          transport: ext.transport || "transport-udp",
          context: "dialyra-ivr",
          is_bound: false,
          status: "active",
          created_at: new Date().toISOString().split("T")[0],
        };
        mockExtensionsStore.push(item);
        return item;
      }
      return request<ExtensionItem>("/api/v1/extensions", { method: "POST", body: JSON.stringify(ext) });
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        mockExtensionsStore = mockExtensionsStore.filter((e) => String(e.id) !== String(id));
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/extensions/${id}`, { method: "DELETE" });
    },
  },

  // 9. Audio Assets
  audio: {
    async list(): Promise<AudioAssetItem[]> {
      if (USE_MOCK) {
        return mockAudioAssets.map((a) => ({
          id: a.id,
          name: a.name,
          category: a.category,
          duration: a.durationSec,
          durationSec: a.durationSec,
          file_size: a.fileSizeBytes,
          fileSizeBytes: a.fileSizeBytes,
          fileSizeFormatted: a.fileSizeFormatted,
          status: "ready",
          url: a.url,
        }));
      }
      const res = await request<{ items: AudioAssetItem[] }>("/api/v1/audio");
      return res.items;
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) return { success: true };
      return request<{ success: boolean }>(`/api/v1/audio/${id}`, { method: "DELETE" });
    },
    getStreamUrl(id: string | number): string {
      return `${API_BASE_URL}/api/v1/audio/${id}/stream`;
    },
  },

  // 10. Billing & Prepaid Wallet
  billing: {
    async getMyCredits(): Promise<{ balance: number; balanceFormatted: string; currency: string; auto_recharge: boolean }> {
      if (USE_MOCK) {
        return {
          balance: 500.0,
          balanceFormatted: "৳ 500.00 BDT",
          currency: "BDT",
          auto_recharge: false,
        };
      }
      return request("/api/v1/billing/my-credits");
    },
    async getMyHistory(): Promise<Array<{ id: string; date: string; description: string; duration: number; rate: string; amount: string; endingBalance: string }>> {
      if (USE_MOCK) {
        return [
          {
            id: "tx-1",
            date: "2026-11-20 14:32",
            description: "Outbound Call Order #1045 (Answered)",
            duration: 34,
            rate: "0.85 BDT / min",
            amount: "- ৳ 1.20",
            endingBalance: "৳ 500.00",
          },
          {
            id: "tx-2",
            date: "2026-11-20 12:10",
            description: "Admin Top-Up (Direct Bank Transfer)",
            duration: 0,
            rate: "-",
            amount: "+ ৳ 500.00",
            endingBalance: "৳ 501.20",
          },
        ];
      }
      return request("/api/v1/billing/my-history");
    },
  },

  // 11. Call Queue / Orders Management (mapped to backend /api/v1/orders)
  queue: {
    async list(): Promise<CallQueueItem[]> {
      if (USE_MOCK) return mockQueueStore;
      const res = await request<{ items?: CallQueueItem[] } | CallQueueItem[]>("/api/v1/orders?status=queued");
      return Array.isArray(res) ? res : (res.items || []);
    },
    async togglePause(paused: boolean): Promise<{ success: boolean }> {
      if (USE_MOCK) return { success: true };
      return request<{ success: boolean }>("/api/v1/business-settings", {
        method: "PUT",
        body: JSON.stringify({ call_enabled: !paused }),
      });
    },
    async cancel(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        mockQueueStore = mockQueueStore.filter((q) => String(q.id) !== String(id));
        return { success: true };
      }
      return { success: true };
    },
    async expedite(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        mockQueueStore = mockQueueStore.map((q) =>
          String(q.id) === String(id) ? { ...q, next_attempt_at: "Immediate (Dialing)" } : q
        );
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/orders/${id}/retry`, { method: "POST" });
    },
  },

  // 12. SIP Trunks & Test Tools
  sipTrunks: {
    async list(): Promise<any[]> {
      if (USE_MOCK) return [];
      return request<any[]>("/api/v1/sip-trunks");
    },
    async reload(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) return { success: true };
      return request<{ success: boolean }>(`/api/v1/sip-trunks/${id}/reload`, { method: "POST" });
    },
    async test(id: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) return { success: true };
      return request<{ success: boolean }>(`/api/v1/sip-trunks/${id}/test`, { method: "POST" });
    },
  },

  testTools: {
    async originate(payload: {
      phone: string;
      flow_id: string | number;
      customer_name?: string;
      order_total?: string;
    }): Promise<{ success: boolean }> {
      if (USE_MOCK) return { success: true };
      return request<{ success: boolean }>("/api/v1/test-tools/originate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  },
};
