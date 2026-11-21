/**
 * Dialyra Management API Client
 * Fully typed client implementing Phase 6 REST Endpoints (part-6-management-apis.md)
 * Zero external dependencies: uses native fetch with configurable baseURL.
 * Automatically falls back to mock responses unless NEXT_PUBLIC_USE_MOCK === 'false'.
 */

import {
  mockBusinesses,
  mockCalls,
  mockProducts,
  mockFlows,
  ProductItem,
  CallRecord,
  FlowSummary,
  BusinessStore,
} from "@/mock/mockData";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const USE_MOCK =
  process.env.NEXT_PUBLIC_USE_MOCK !== "false";

// ==========================================
// TYPE DEFINITIONS
// ==========================================

export interface DashboardMetrics {
  timeframe: string;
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
}

export interface ProductPayload {
  name: string;
  price: number;
  sku?: string;
  flowId?: string | number;
  active?: boolean;
}

export interface TelephonySettings {
  call_enabled: boolean;
  instant_call: boolean;
  concurrent_calls: number;
  auto_retry: boolean;
  max_retry: number;
  retry_delay_mins: number;
  default_flow_id: string | number;
}

export interface StoreSettings extends TelephonySettings {
  business_id: string | number;
  business_code: string;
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

// ==========================================
// CORE REQUEST WRAPPER
// ==========================================

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const headers = new Headers(options.headers || {});
  
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const token = typeof window !== "undefined" ? localStorage.getItem("dialyra_token") : null;
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let parsedError;
    try {
      parsedError = JSON.parse(errorText);
    } catch {
      parsedError = { message: errorText || response.statusText };
    }
    throw new Error(parsedError.message || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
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
        };
      }
      return request<DashboardMetrics>(`/api/v1/dashboard/metrics?timeframe=${encodeURIComponent(timeframe)}`);
    },

    async getRecentCalls(limit: number = 10): Promise<CallRecord[]> {
      if (USE_MOCK) {
        return mockCalls.slice(0, limit);
      }
      return request<CallRecord[]>(`/api/v1/dashboard/recent?limit=${limit}`);
    },
  },

  // 2. Products Management
  products: {
    async list(): Promise<ProductItem[]> {
      if (USE_MOCK) {
        return mockProducts;
      }
      return request<ProductItem[]>("/api/v1/products");
    },

    async create(payload: ProductPayload): Promise<ProductItem> {
      if (USE_MOCK) {
        const item: ProductItem = {
          id: `prod-${Date.now()}`,
          businessId: "biz-1",
          productId: payload.sku || `PROD-${Date.now().toString().slice(-4)}`,
          name: payload.name,
          price: payload.price !== undefined ? `৳${payload.price}` : "৳1,200",
          flowId: String(payload.flowId || "flow-1"),
          flowName: "Default Order Confirmation",
          createdAt: new Date().toISOString().split("T")[0],
        };
        return item;
      }
      return request<ProductItem>("/api/v1/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async update(id: string, payload: Partial<ProductPayload>): Promise<ProductItem> {
      if (USE_MOCK) {
        const existing = mockProducts.find((p) => p.id === id) || mockProducts[0];
        return {
          ...existing,
          name: payload.name ?? existing.name,
          flowId: payload.flowId !== undefined ? String(payload.flowId) : existing.flowId,
          price: payload.price !== undefined ? `৳${payload.price}` : existing.price,
        };
      }
      return request<ProductItem>(`/api/v1/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/products/${id}`, {
        method: "DELETE",
      });
    },

    async updateFlow(productId: string, flowId: string | number): Promise<{ success: boolean }> {
      if (USE_MOCK) {
        return { success: true };
      }
      return request<{ success: boolean }>(`/api/v1/products/${productId}/flow`, {
        method: "PUT",
        body: JSON.stringify({ flow_id: flowId }),
      });
    },

    async importCsv(formData: FormData): Promise<{ imported: number; failed: number }> {
      if (USE_MOCK) {
        return { imported: 12, failed: 0 };
      }
      return request<{ imported: number; failed: number }>("/api/v1/products/import", {
        method: "POST",
        body: formData,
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
  },

  // 4. Settings & Telephony Controls
  settings: {
    async get(): Promise<StoreSettings> {
      if (USE_MOCK) {
        const active = mockBusinesses[0];
        return {
          business_id: active.id,
          business_code: active.business_code || "songsharer-bazar-9921",
          domain: active.domain,
          timezone: active.timezone,
          call_enabled: active.call_enabled ?? true,
          instant_call: active.instant_call ?? false,
          concurrent_calls: active.concurrent_calls ?? 3,
          auto_retry: active.auto_retry ?? true,
          max_retry: active.max_retry ?? 3,
          retry_delay_mins: active.retry_delay_mins ?? 15,
          default_flow_id: active.default_flow_id ?? "flow-1",
          callback_url: active.callback_url || "https://songsharerbazar.com.bd/api/dialyra-callback",
          callback_secret: active.callback_secret || "whsec_live_948f217e293041c7fa10982348",
        };
      }
      return request<StoreSettings>("/api/v1/settings");
    },

    async update(payload: Partial<StoreSettings>): Promise<StoreSettings> {
      if (USE_MOCK) {
        const current = await api.settings.get();
        return { ...current, ...payload };
      }
      return request<StoreSettings>("/api/v1/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async updateTelephony(payload: TelephonySettings): Promise<TelephonySettings> {
      if (USE_MOCK) {
        return payload;
      }
      return request<TelephonySettings>("/api/v1/settings/telephony", {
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
        const newCode = `slug-${Math.random().toString(36).substring(2, 8)}`;
        return {
          business_code: newCode,
          webhook_url: `${API_BASE_URL}/api/v1/inbound/webhook/${newCode}`,
        };
      }
      return request<{ business_code: string; webhook_url: string }>("/api/v1/settings/regenerate-code", {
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
};
