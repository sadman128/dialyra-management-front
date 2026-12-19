/**
 * Dialyra Management API Client
 * Production REST client communicating strictly with Dialyra Management Backend (/api/v1/*).
 * Never calls Main Engine directly. Attaches Bearer access_token and X-Business-ID on every request.
 */

export const API_BASE_URL =
  typeof window !== "undefined" ? "" : (process.env.BACKEND_URL || "");

// ==========================================
// DOMAIN TYPES
// ==========================================

export interface AuthUser {
  id: number | string;
  full_name?: string;
  name?: string;
  email: string;
  phone?: string;
  role?: string;
  allowed_business_ids?: Array<number | string>;
}

export interface LoginResponse {
  success?: boolean;
  access_token: string;
  refresh_token?: string;
  user: AuthUser;
  businesses?: BusinessStore[];
}

export interface BusinessStore {
  id: string;
  uuid?: string;
  name: string;
  business_name?: string;
  email?: string;
  phone?: string;
  domain: string;
  timezone: string;
  triggerMode?: "instant" | "manual";
  cachedBalance: number;
  status: string;
  activeFlowId?: string;
  boundFlowName?: string;
  webhookToken?: string;
  platform?: "woocommerce" | "shopify" | "custom";
  platform_version?: string | null;
  business_code?: string;
  webhook_url?: string;
  callback_url?: string;
  callback_secret?: string;
  order_status_actions?: Record<string, { label: string; action: "no_action" | "do_call" | "dont_call" }>;
  call_enabled?: boolean;
  instant_call?: boolean;
  concurrent_calls?: number;
  auto_retry?: boolean;
  max_retry?: number;
  retry_delay_mins?: number;
  call_delay_mins?: number;
  default_flow_id?: string | number;
  inbound_call_enabled?: boolean;
  inbound_flow_id?: string | number;
  inbound_fallback_mode?: string;
  allowGlobalSipFallback?: boolean;
  allow_global_sip_fallback?: boolean;
  sipLoginPrefix?: string;
  sip_login_prefix?: string;
  flow_count?: number;
  default_flow_name?: string;
}

export interface CallAttempt {
  attemptNumber: number;
  startedAt: string;
  durationSec: number;
  status: string;
  outcome?: string;
  hangupCause: string;
  dtmfValue?: string;
  costAmount?: number;
}

export interface CallRecord {
  id: string;
  businessId?: string;
  orderId: string;
  externalOrderId?: string;
  customerName: string;
  normalizedPhone: string;
  orderAmount: string;
  flowId?: string;
  flowName: string;
  dtmfKey: string;
  attemptNumber: number;
  durationSec: number;
  costAmount: number;
  billsec?: number;
  startedAt?: string;
  callSessionId?: string;
  callStatus?: string;
  customerResponse?: string;
  outcome:
    | "CONFIRMED"
    | "CANCELLED"
    | "TRANSFERRED"
    | "AGENT_CALL"
    | "NO_ANSWER"
    | "BUSY"
    | "FAILED"
    | "RETRY_QUEUED"
    | "QUEUED"
    | "NO_FLOW";
  canRetry: boolean;
  recordingUrl?: string;
  createdAt: string;
  attempts: CallAttempt[];
}

export interface FlowSummary {
  id: string;
  businessId?: string;
  name: string;
  flowNumber: string;
  isDefault: boolean;
  status: string;
  greetingText: string;
  greetingAudioName?: string;
  dtmfMappings: Array<{
    key: string;
    action: string;
    label: string;
    targetName?: string;
  }>;
  updatedAt: string;
}

export interface ProductItem {
  id: string | number;
  businessId?: string;
  productId?: string;
  external_id: string;
  name: string;
  price: number | string;
  formatted_price?: string;
  flowId?: string;
  flow_id?: string | number;
  flowName?: string;
  flow_name?: string;
  is_active?: boolean;
  createdAt?: string;
  created_at?: string;
}

export interface AudioAsset {
  id: string;
  name: string;
  category: "ivr_prompt" | "hold_music" | "voicemail";
  durationSec: number;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  codec: string;
  url: string;
  createdAt: string;
}

export interface AudioAssetItem {
  id: string | number;
  name: string;
  category: "ivr_prompt" | "hold_music" | "voicemail";
  duration?: number;
  durationSec?: number;
  file_size?: number;
  fileSizeBytes?: number;
  fileSizeFormatted?: string;
  codec?: string;
  status: string;
  url?: string;
  createdAt?: string;
}

export interface DepartmentItem {
  id: string | number;
  name: string;
  description?: string;
  strategy: "round_robin" | "simultaneous" | "least_recent" | "sequential";
  status: string;
  metadata?: {
    queue_number?: string;
    timeout?: number;
    fallback?: string;
  };
  agentCount?: number;
}

export interface AgentItem {
  id: string | number;
  name: string;
  email: string;
  phone?: string;
  sip_extension: string;
  sip_username: string;
  sip_secret?: string;
  extensions?: Array<{
    id?: number;
    extension?: string;
    is_active?: boolean;
    is_primary?: boolean;
    sip_endpoint?: string;
    sip_username?: string;
  }>;
  status: string;
  availability_status: "available" | "busy" | "offline" | "paused";
  max_concurrent_calls: number;
  metadata?: {
    role?: string;
    department?: string;
  };
}

export interface ExtensionItem {
  id: string | number;
  extension: string;
  display_name: string;
  transport: string;
  context: string;
  is_bound: boolean;
  status: string;
  created_at?: string;
}

export interface DashboardMetrics {
  timeframe: string;
  recent_calls?: CallRecord[];
  recentCalls?: CallRecord[];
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
  price: number | string;
  formatted_price?: string;
  flow_id?: string | number;
  flowId?: string | number;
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

export interface ScheduleItemPayload {
  id?: string | number;
  name: string;
  start_time: string;
  end_time: string;
  active_days: string[];
  is_active: boolean;
}

export interface DncEntry {
  id: string | number;
  business_id?: number;
  phone: string;
  reason: string;
  added_at: string;
}

export interface StoreSettings extends TelephonySettings {
  business_id: string | number;
  business_name?: string;
  business_code: string;
  platform: "woocommerce" | "shopify" | "custom";
  platform_version: string | null;
  webhook_url: string;
  domain: string;
  phone?: string;
  allow_global_sip_fallback?: boolean;
  sip_login_prefix?: string;
  inbound_call_enabled?: boolean;
  inbound_flow_id?: string | number;
  inbound_fallback_mode?: string;
  default_country_code?: string;
  timezone: string;
  callback_url?: string | null;
  callback_secret?: string | null;
  dnc_list?: DncEntry[];
  calling_hours?: {
    schedule_name?: string;
    start_time: string;
    end_time: string;
    active_days: string[];
    is_active: boolean;
  };
  calling_schedules?: ScheduleItemPayload[];
}

export interface CallHistoryQuery {
  page?: number;
  limit?: number;
  status?: "confirmed" | "cancelled" | "failed" | "no_answer" | "busy" | "all" | string;
  search?: string;
}

export interface CallStatsResponse {
  total_calls: number;
  completed_calls: number;
  confirmed_calls: number;
  cancelled_calls: number;
  no_answer_calls: number;
  busy_calls: number;
  failed_calls: number;
  confirmation_rate: number;
  average_duration_seconds: number;
  total_duration_seconds: number;
  today_calls: number;
  total_cost?: number;
  today_cost?: number;
  month_cost?: number;
  billed_calls?: number;
  avg_cost_per_call?: number;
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
  external_order_id?: string;
  customer_name: string;
  phone: string;
  flow_id?: number | string;
  flow_name: string;
  attempts: number;
  max_attempts: number;
  next_attempt_at: string;
  status: string;
  order_call_status?: string;
}

export interface OrderItem {
  id: string;
  businessId?: string;
  externalOrderId: string;
  externalOrderStatus?: string | null;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  orderTotal: string;
  rawTotal: number;
  callStatus: string;
  retryCount: number;
  resolvedFlowId: string;
  createdAt: string;
}

// ==========================================
// TOKEN & BUSINESS CONTEXT HELPERS
// ==========================================

export function getAccessToken(): string | null {
  return null;
}

export function getRefreshToken(): string | null {
  return null;
}

export function setAuthTokens(_accessToken: string, _refreshToken?: string | null) {
  // Tokens are stored in HttpOnly cookies by the backend; never persist JWTs in localStorage.
}

export function clearAuthTokens() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("access_token");
  localStorage.removeItem("dialyra_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("dialyra_user");
  localStorage.removeItem("dialyra_active_business_id");
}

export function getActiveBusinessId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("dialyra_active_business_id");
}

// ==========================================
// UNIVERSAL API CLIENT INTERCEPTOR
// ==========================================

let inFlightGetCount = 0;
const inFlightListeners = new Set<(count: number) => void>();
let activeRefreshPromise: Promise<string | null> | null = null;

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  if (!activeRefreshPromise) {
    activeRefreshPromise = (async () => {
      try {
        const refreshRes = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });
        if (!refreshRes.ok) return null;
        const refreshData = await refreshRes.json();
        if (!refreshData?.access_token) return null;
        setAuthTokens(refreshData.access_token, refreshData.refresh_token);
        return String(refreshData.access_token);
      } catch {
        return null;
      } finally {
        activeRefreshPromise = null;
      }
    })();
  }

  return activeRefreshPromise;
}

export function getInFlightGetCount(): number {
  return inFlightGetCount;
}

export function subscribeInFlightGets(listener: (count: number) => void): () => void {
  inFlightListeners.add(listener);
  return () => {
    inFlightListeners.delete(listener);
  };
}

function notifyInFlightListeners() {
  for (const listener of inFlightListeners) {
    listener(inFlightGetCount);
  }
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken();
  const businessId = getActiveBusinessId();
  const method = (options.method || "GET").toUpperCase();
  const trackGet =
    method === "GET" && !endpoint.startsWith("/api/v1/sip-trunks/health");

  if (trackGet) {
    inFlightGetCount += 1;
    notifyInFlightListeners();
  }

  try {
    const headers: Record<string, string> = {
      ...((options.headers as Record<string, string>) || {}),
    };

    const isBusinessScoped =
      !endpoint.startsWith("/api/v1/auth/") &&
      !endpoint.startsWith("/api/v1/businesses");

    if (businessId && isBusinessScoped) {
      headers["X-Business-ID"] = String(businessId);
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    let body = options.body;
    if (body && typeof body === "object" && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    } else if (typeof body === "string" && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    if ((process.env.BACKEND_URL || "").includes("ngrok")) {
      headers["ngrok-skip-browser-warning"] = "true";
    }

    const method = (options.method || "GET").toUpperCase();
    const doFetch = () =>
      fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        body,
        headers,
        credentials: "include",
      });

    let res: Response;
    try {
      res = await doFetch();
    } catch (err) {
      if (method === "GET") {
        await new Promise((r) => setTimeout(r, 250));
        res = await doFetch();
      } else {
        throw err;
      }
    }

  // Handle Token Expiration (401) - do not refresh; clear tokens and redirect to /login
  const isLoginOrRefresh =
    endpoint.startsWith("/api/v1/auth/login") ||
    endpoint.startsWith("/api/v1/auth/register") ||
    endpoint.startsWith("/api/v1/auth/refresh");

  if (res.status === 401 && !isLoginOrRefresh) {
    let sessionExpired = endpoint === "/api/v1/auth/me";
    if (!sessionExpired) {
      try {
        const meCheck = await fetch(`${API_BASE_URL}/api/v1/auth/me`, { credentials: "include" });
        sessionExpired = meCheck.status === 401;
      } catch {
        sessionExpired = false;
      }
    }
    if (sessionExpired) {
      clearAuthTokens();
      try {
        await fetch(`${API_BASE_URL}/api/v1/auth/logout`, { method: "POST", credentials: "include" });
      } catch {
        // ignore logout failure
      }
      if (
        typeof window !== "undefined" &&
        window.location.pathname !== "/" &&
        !window.location.pathname.startsWith("/login") &&
        !window.location.pathname.startsWith("/register")
      ) {
        window.location.href = "/login";
      }
    }
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.message || errorData.error || `Request failed with status ${res.status}`
    );
  }

  if (res.status === 204) {
    return {} as T;
  }

  return res.json() as Promise<T>;
  } finally {
    if (trackGet) {
      inFlightGetCount = Math.max(0, inFlightGetCount - 1);
      notifyInFlightListeners();
    }
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiClient<T>(path, options);
}

function normalizeCallRecord(raw: any): CallRecord {
  const resp = String(raw?.customer_response || "").toLowerCase();
  const callSt = String(raw?.call_status || "").toLowerCase();
  const rawOutcome = String(raw?.outcome || raw?.status || "").toUpperCase();

  let normalizedOutcome: CallRecord["outcome"] = "QUEUED";
  if (["CONFIRMED", "CANCELLED", "TRANSFERRED", "AGENT_CALL", "NO_ANSWER", "BUSY", "FAILED", "RETRY_QUEUED", "QUEUED", "NO_FLOW"].includes(rawOutcome)) {
    normalizedOutcome = rawOutcome as CallRecord["outcome"];
  } else if (resp === "agent_call") {
    normalizedOutcome = "AGENT_CALL";
  } else if (resp === "confirmed") {
    normalizedOutcome = "CONFIRMED";
  } else if (resp === "cancelled") {
    normalizedOutcome = "CANCELLED";
  } else if (callSt === "transferred" || resp === "transferred") {
    normalizedOutcome = "TRANSFERRED";
  } else if (callSt === "busy" || resp === "busy") {
    normalizedOutcome = "BUSY";
  } else if (callSt === "failed" || resp === "failed" || resp === "canceled") {
    normalizedOutcome = "FAILED";
  } else if (callSt === "no_answer" || resp === "hangup" || resp === "no_input" || resp === "unrecognized" || resp === "invalid_input" || resp === "transfer_failed" || resp === "transfer_timeout" || resp === "no_answer" || resp === "none" || callSt === "completed") {
    normalizedOutcome = "NO_ANSWER";
  } else if (callSt === "answer" || callSt === "answered" || resp === "in_progress") {
    normalizedOutcome = "QUEUED";
  }

  return {
    id: String(raw?.id ?? raw?.call_log_uuid ?? Math.random()),
    businessId: raw?.businessId ? String(raw.businessId) : raw?.business_id ? String(raw.business_id) : undefined,
    orderId: String(raw?.orderId ?? raw?.order_id ?? ""),
    externalOrderId: raw?.external_order_id ? String(raw.external_order_id) : raw?.externalOrderId ? String(raw.externalOrderId) : undefined,
    customerName: String(raw?.customerName ?? raw?.customer_name ?? "Customer"),
    normalizedPhone: String(raw?.normalizedPhone ?? raw?.normalized_phone ?? raw?.customer_phone ?? raw?.phone ?? raw?.dialed_number ?? ""),
    orderAmount: String(raw?.orderAmount ?? raw?.order_amount ?? raw?.order_total ?? raw?.formatted_amount ?? "—"),
    flowId: raw?.flow_id != null ? String(raw.flow_id) : raw?.flowId != null ? String(raw.flowId) : undefined,
    flowName: String(raw?.flowName ?? raw?.flow_name ?? (raw?.flow_id ? `Flow #${raw.flow_id}` : "Default Flow")),
    dtmfKey: String(raw?.dtmfKey ?? raw?.dtmf_key ?? raw?.dtmf_value ?? ""),
    attemptNumber: Number(
      raw?.attemptNumber ??
        raw?.attempt_number ??
        (Array.isArray(raw?.attempts) && raw.attempts.length > 0 ? raw.attempts.length : 1)
    ),
    durationSec: Number(raw?.durationSec ?? raw?.duration_sec ?? raw?.duration_seconds ?? raw?.billsec ?? 0),
    billsec: Number(raw?.billsec ?? 0),
    costAmount: Number(raw?.costAmount ?? raw?.cost_amount ?? 0),
    startedAt: raw?.startedAt ?? raw?.started_at ?? raw?.created_at ?? "",
    callSessionId: raw?.callSessionId ?? raw?.call_session_id ? String(raw?.callSessionId ?? raw?.call_session_id) : undefined,
    callStatus: callSt || undefined,
    customerResponse: resp || undefined,
    outcome: normalizedOutcome,
    canRetry: Boolean(
      raw?.canRetry ??
        raw?.can_retry ??
        (normalizedOutcome !== "CONFIRMED" && normalizedOutcome !== "QUEUED" && normalizedOutcome !== "RETRY_QUEUED")
    ),
    recordingUrl: raw?.recordingUrl ?? raw?.recording_url,
    createdAt: String(raw?.createdAt ?? raw?.created_at ?? ""),
    attempts: Array.isArray(raw?.attempts) ? raw.attempts : [],
  };
}

// ==========================================
// PRODUCTION API MODULES (/api/v1/*)
// ==========================================

export function formatOrderDisplay(externalOrderId?: string | number | null, internalId?: string | number | null): string {
  const ext = externalOrderId !== undefined && externalOrderId !== null ? String(externalOrderId).trim() : "";
  const id = internalId !== undefined && internalId !== null ? String(internalId).trim() : "";
  if (ext && id && ext !== id) return `#${ext} (Ref #${id})`;
  if (ext) return `#${ext}`;
  if (id) return `#${id}`;
  return "—";
}

function normalizeProduct(p: any): ProductItem {
  const fid = p?.flowId ?? p?.flow_id;
  return {
    ...p,
    id: p?.id,
    businessId: p?.business_id ? String(p.business_id) : p?.businessId,
    external_id: String(p?.external_id ?? p?.external_product_id ?? ""),
    name: String(p?.name ?? ""),
    price: Number(p?.price ?? 0),
    formatted_price: p?.formatted_price ?? `৳ ${Number(p?.price ?? 0).toLocaleString("en-US")}`,
    flowId: fid !== undefined && fid !== null ? String(fid) : "",
    flow_id: fid !== undefined && fid !== null ? fid : undefined,
    flowName: p?.flowName ?? p?.flow_name ?? (fid ? `Flow #${fid}` : "Default Flow"),
    flow_name: p?.flow_name ?? p?.flowName ?? (fid ? `Flow #${fid}` : "Default Flow"),
  };
}

async function fetchAllPages<T>(
  fetchPage: (page: number, limit: number) => Promise<{ data: T[]; total: number }>
): Promise<{ data: T[]; total: number; page: number; limit: number }> {
  const first = await fetchPage(1, 100);
  const totalPages = Math.max(1, Math.ceil(first.total / 100));
  if (totalPages <= 1) {
    return { data: first.data, total: first.total, page: 1, limit: first.total };
  }
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) => fetchPage(i + 2, 100))
  );
  return {
    data: [first.data, ...rest.map((r) => r.data)].flat(),
    total: first.total,
    page: 1,
    limit: first.total,
  };
}

export const api = {
  // 0. Authentication
  auth: {
    async login(email: string, password: string): Promise<LoginResponse> {
      const data = await request<LoginResponse>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (typeof window !== "undefined") {
        if (data.user) localStorage.setItem("dialyra_user", JSON.stringify(data.user));
        if (Array.isArray(data.businesses) && data.businesses.length > 0) {
          localStorage.setItem("dialyra_active_business_id", String(data.businesses[0].id));
        } else {
          localStorage.removeItem("dialyra_active_business_id");
        }
      }
      return data;
    },

    async register(full_name: string, email: string, password: string): Promise<LoginResponse> {
      const data = await request<LoginResponse>("/api/v1/auth/register", {
        method: "POST",
        body: JSON.stringify({ full_name, email, password }),
      });
      if (typeof window !== "undefined") {
        if (data.user) localStorage.setItem("dialyra_user", JSON.stringify(data.user));
        if (Array.isArray(data.businesses) && data.businesses.length > 0) {
          localStorage.setItem("dialyra_active_business_id", String(data.businesses[0].id));
        } else {
          localStorage.removeItem("dialyra_active_business_id");
        }
      }
      return data;
    },

    async me(): Promise<{ success: boolean; user: AuthUser; active_business_id: number | string | null }> {
      return request("/api/v1/auth/me");
    },

    async logout(): Promise<{ success?: boolean }> {
      try {
        return await request("/api/v1/auth/logout", { method: "POST" });
      } finally {
        clearAuthTokens();
        if (typeof window !== "undefined") {
          localStorage.clear();
        }
      }
    },
  },

  // 0b. Businesses
  businesses: {
    async list(): Promise<BusinessStore[]> {
      const res = await request<{ items?: any[]; businesses?: any[]; data?: any[] } | any[]>(
        "/api/v1/businesses"
      );
      const rows = Array.isArray(res) ? res : res.items || res.businesses || res.data || [];
      return rows.map((b: any) => ({
        id: String(b.id),
        uuid: b.uuid,
        slug: b.slug || "",
        phone: b.phone,
        name: b.name || b.business_name || `Business #${b.id}`,
        domain: b.domain || b.website || "",
        timezone: b.timezone || "Asia/Dhaka",
        triggerMode: b.call_enabled ? "instant" : "manual",
        cachedBalance: Number(b.cachedBalance ?? b.balance ?? b.wallet_balance ?? 0),
        status: b.status || "active",
        platform: b.platform || "woocommerce",
        platform_version: b.platform_version ?? null,
        business_code: b.business_code,
        webhook_url: b.webhook_url,
        callback_url: b.callback_url,
        call_enabled: b.call_enabled,
        instant_call: b.instant_call,
        concurrent_calls: b.concurrent_calls,
        auto_retry: b.auto_retry,
        max_retry: b.max_retry,
        retry_delay_mins: b.retry_delay_mins,
        call_delay_mins: b.call_delay_mins,
        default_flow_id: b.default_flow_id,
        allowGlobalSipFallback: b.allowGlobalSipFallback ?? b.allow_global_sip_fallback,
        sipLoginPrefix: b.sipLoginPrefix ?? b.sip_login_prefix,
        flow_count: b.flow_count,
        default_flow_name: b.default_flow_name,
      }));
    },

    async create(payload: Partial<BusinessStore> & { name: string }): Promise<BusinessStore> {
      return request<BusinessStore>("/api/v1/businesses", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async update(id: string | number, payload: Partial<BusinessStore>): Promise<BusinessStore> {
      return request<BusinessStore>(`/api/v1/businesses/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async delete(id: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/businesses/${id}`, {
        method: "DELETE",
      });
    },
  },

  // 1. Dashboard Overview
  dashboard: {
    async getMetrics(timeframe: string = "today"): Promise<DashboardMetrics> {
      const res = await request<DashboardMetrics>(
        `/api/v1/dashboard/metrics?timeframe=${encodeURIComponent(timeframe)}`
      );
      if (res && Array.isArray(res.recent_calls)) {
        res.recent_calls = res.recent_calls.map(normalizeCallRecord);
      }
      return res;
    },

    async getRecentCalls(limit: number = 10): Promise<CallRecord[]> {
      const res = await request<{ data?: any[] } | any[]>(
        `/api/v1/dashboard/recent-calls?limit=${limit}`
      );
      const rows = Array.isArray(res) ? res : res.data || [];
      return rows.map(normalizeCallRecord);
    },
  },

  // 2. Products Management (Strictly external_id, No SKU)
  products: {
    async list(): Promise<ProductItem[]> {
      const res = await request<{ items?: ProductItem[]; data?: ProductItem[] } | ProductItem[]>(
        "/api/v1/products"
      );
      const rows = Array.isArray(res) ? res : res.items || res.data || [];
      return rows.map(normalizeProduct);
    },

    async preview(fileOrText: File | string): Promise<ProductPreviewResponse> {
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
      const created = await request<ProductItem>("/api/v1/products", {
        method: "POST",
        body: JSON.stringify({
          external_id: payload.external_id,
          name: payload.name,
          price: payload.price,
          flow_id: payload.flow_id ?? payload.flowId,
        }),
      });
      return normalizeProduct(created);
    },

    async update(id: string | number, payload: Partial<ProductPayload>): Promise<ProductItem> {
      const updated = await request<ProductItem>(`/api/v1/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      return normalizeProduct(updated);
    },

    async delete(id: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/products/${id}`, {
        method: "DELETE",
      });
    },

    async updateFlow(productId: string | number, flowId: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/products/${productId}/flow`, {
        method: "PUT",
        body: JSON.stringify({ flow_id: flowId }),
      });
    },

    async importCsv(
      fileOrItems: FormData | { products: ProductItem[] }
    ): Promise<{ imported: number; failed: number }> {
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

  // 3. Flows
  flows: {
    async list(): Promise<FlowSummary[]> {
      const res = await request<{ items?: any[]; data?: any[]; flows?: any[] } | any[]>(
        "/api/v1/flows"
      );
      const rawList = Array.isArray(res) ? res : res.items || res.flows || res.data || [];
      return rawList.map((f: any) => {
        const confirmKey = String(f.confirmKey ?? f.confirm_key ?? "1");
        const cancelKey = String(f.cancelKey ?? f.cancel_key ?? "2");
        const dtmfMappings = Array.isArray(f.dtmfMappings)
          ? f.dtmfMappings
          : [
              { key: confirmKey, action: "CONFIRM", label: "Confirm Order" },
              { key: cancelKey, action: "CANCEL", label: "Cancel Order" },
            ];
        return {
          id: String(f.id),
          businessId: f.business_id ? String(f.business_id) : f.businessId ? String(f.businessId) : undefined,
          name: String(f.name || `Flow #${f.id}`),
          flowNumber: String(f.flowNumber ?? f.id),
          isDefault: Boolean(f.isDefault ?? f.is_default),
          status: String(f.status || "active"),
          greetingText: String(f.greetingText ?? f.description ?? `Press ${confirmKey} to confirm order, ${cancelKey} to cancel.`),
          greetingAudioName: f.greetingAudioName,
          dtmfMappings,
          updatedAt: String(f.updatedAt ?? f.updated_at ?? f.created_at ?? ""),
        };
      });
    },

    async get(id: string | number): Promise<any> {
      return request(`/api/v1/flows/${id}`);
    },

    async create(payload: any): Promise<any> {
      return request("/api/v1/flows", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async update(id: string | number, payload: any): Promise<any> {
      return request(`/api/v1/flows/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async delete(id: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/flows/${id}`, {
        method: "DELETE",
      });
    },

    async setDefault(flowId: string | number): Promise<{ success: boolean; default_flow_id: string | number }> {
      return request<{ success: boolean; default_flow_id: string | number }>(
        "/api/v1/business-settings/default-flow",
        {
          method: "PUT",
          body: JSON.stringify({ default_flow_id: flowId }),
        }
      );
    },

    async getNodes(flowId: string | number): Promise<{ nodes: unknown[]; edges: unknown[] }> {
      const [nodesRes, edgesRes] = await Promise.all([
        request<{ items?: unknown[] } | unknown[]>(`/api/v1/flows/${flowId}/nodes`),
        request<{ items?: unknown[] } | unknown[]>(`/api/v1/flows/${flowId}/edges`),
      ]);
      const nodes = Array.isArray(nodesRes) ? nodesRes : nodesRes.items || [];
      const edges = Array.isArray(edgesRes) ? edgesRes : edgesRes.items || [];
      return { nodes, edges };
    },

    async createNode(flowId: string | number, payload: Record<string, unknown>): Promise<any> {
      return request(`/api/v1/flows/${flowId}/nodes`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async updateNode(nodeId: string | number, payload: Record<string, unknown>): Promise<any> {
      return request(`/api/v1/flow-nodes/${nodeId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async deleteNode(nodeId: string | number): Promise<{ success: boolean }> {
      return request(`/api/v1/flow-nodes/${nodeId}`, { method: "DELETE" });
    },

    async createEdge(flowId: string | number, payload: Record<string, unknown>): Promise<any> {
      return request(`/api/v1/flows/${flowId}/edges`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    async deleteEdge(edgeId: string | number): Promise<{ success: boolean }> {
      return request(`/api/v1/flow-edges/${edgeId}`, { method: "DELETE" });
    },

    async validate(flowId: string | number): Promise<{ valid: boolean; errors?: string[] }> {
      return request(`/api/v1/flows/${flowId}/validate`, { method: "POST" });
    },

    async publish(flowId: string | number, payload?: { menus?: unknown[] }): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/flows/${flowId}/publish`, {
        method: "POST",
        body: JSON.stringify(payload || {}),
      });
    },

    async replaceOldFlow(newFlowId: string | number, oldFlowId: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/flows/${newFlowId}/replace/${oldFlowId}`, {
        method: "POST",
      });
    },

    async createAndPublish(payload: {
      flow: { name: string; description: string };
      start_node_key: string;
      nodes: Array<{ node_key: string; node_type: string; name: string; config: Record<string, unknown> }>;
      edges: Array<{
        source_node_key: string;
        target_node_key: string;
        condition_type: string;
        condition_value?: string;
        priority: number;
      }>;
      replace_flow_id?: number;
      cleanup_draft_id?: number;
    }): Promise<any> {
      return request("/api/v1/flows/create-and-publish", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  },

  // 4. Business Settings & Calling Hours
  settings: {
    async get(): Promise<StoreSettings> {
      return request<StoreSettings>("/api/v1/business-settings");
    },

    async update(payload: Partial<StoreSettings>): Promise<StoreSettings> {
      return request<StoreSettings>("/api/v1/business-settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async updateTelephony(payload: TelephonySettings): Promise<TelephonySettings> {
      return request<TelephonySettings>("/api/v1/business-settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async getSchedules(): Promise<ScheduleItemPayload[]> {
      const res = await request<{ calling_schedules?: ScheduleItemPayload[] } | ScheduleItemPayload[]>(
        "/api/v1/business-settings/calling-hours"
      );
      return Array.isArray(res) ? res : res.calling_schedules || [];
    },

    async updateSchedules(
      schedules: ScheduleItemPayload[]
    ): Promise<{ success: boolean; calling_schedules?: ScheduleItemPayload[] }> {
      return request("/api/v1/business-settings/calling-hours", {
        method: "PUT",
        body: JSON.stringify({ schedules }),
      });
    },

    async addDnc(phone: string, reason?: string): Promise<{ success: boolean; dnc_list?: DncEntry[] }> {
      return request("/api/v1/business-settings/dnc", {
        method: "POST",
        body: JSON.stringify({ phone, reason }),
      });
    },

    async removeDnc(phone: string): Promise<{ success: boolean; dnc_list?: DncEntry[] }> {
      return request(`/api/v1/business-settings/dnc/${encodeURIComponent(phone)}`, {
        method: "DELETE",
      });
    },

    async regenerateWebhookCode(): Promise<{ business_code: string; webhook_url: string }> {
      return request<{ business_code: string; webhook_url: string }>(
        "/api/v1/business-settings/regenerate-code",
        { method: "POST" }
      );
    },

    async updateProfile(payload: { full_name?: string; email?: string; phone?: string }): Promise<{ success: boolean }> {
      return request("/api/v1/business-settings/profile", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    },

    async regenerateDialyraToken(): Promise<{ success: boolean; dialyra_token: string }> {
      return request("/api/v1/business-settings/regenerate-dialyra-token", {
        method: "POST",
      });
    },

    async changePassword(payload: {
      current_password: string;
      new_password: string;
    }): Promise<{ success: boolean }> {
      return request("/api/v1/business-settings/change-password", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  },

  // 5. Call History & Retries
  calls: {
    async list(params?: CallHistoryQuery): Promise<PaginatedCallsResponse> {
      const query = new URLSearchParams();
      if (params?.page) query.set("page", String(params.page));
      if (params?.limit) query.set("limit", String(params.limit));
      if (params?.status && params.status !== "all") query.set("status", params.status);
      if (params?.search && params.search.trim()) query.set("search", params.search.trim());
      const res = await request<{ data?: any[]; items?: any[]; total?: number; page?: number; limit?: number }>(
        `/api/v1/call-history?${query.toString()}`
      );
      const rows = Array.isArray(res) ? res : res.data || res.items || [];
      return {
        data: rows.map(normalizeCallRecord),
        total: Number(res.total ?? rows.length),
        page: Number(res.page ?? params?.page ?? 1),
        limit: Number(res.limit ?? params?.limit ?? 20),
      };
    },

    async listAll(params?: Omit<CallHistoryQuery, "page" | "limit">): Promise<PaginatedCallsResponse> {
      return fetchAllPages((page, limit) => api.calls.list({ ...params, page, limit }));
    },

    async stats(): Promise<CallStatsResponse> {
      return request<CallStatsResponse>("/api/v1/call-history/stats");
    },

    async retry(orderId: string): Promise<{ success: boolean; queued: boolean; orderId: string }> {
      return request<{ success: boolean; queued: boolean; orderId: string }>(
        `/api/v1/orders/${encodeURIComponent(orderId)}/retry`,
        { method: "POST" }
      );
    },

    async getRecording(id: string | number): Promise<{ available: boolean; status: string; message: string; recording_url?: string }> {
      return request(`/api/v1/call-history/${encodeURIComponent(String(id))}/recording`);
    },
  },

  // 6. Departments
  departments: {
    async list(): Promise<DepartmentItem[]> {
      const res = await request<{ items?: DepartmentItem[] } | DepartmentItem[]>("/api/v1/departments");
      return Array.isArray(res) ? res : res.items || [];
    },
    async create(dept: Partial<DepartmentItem>): Promise<DepartmentItem> {
      return request<DepartmentItem>("/api/v1/departments", {
        method: "POST",
        body: JSON.stringify(dept),
      });
    },
    async update(id: string | number, dept: Partial<DepartmentItem>): Promise<DepartmentItem> {
      return request<DepartmentItem>(`/api/v1/departments/${id}`, {
        method: "PUT",
        body: JSON.stringify(dept),
      });
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/departments/${id}`, {
        method: "DELETE",
      });
    },
    async listAgents(id: string | number): Promise<any[]> {
      const res = await request<{ items?: any[] } | any[]>(`/api/v1/departments/${id}/agents`);
      return Array.isArray(res) ? res : res.items || [];
    },
    async addAgent(id: string | number, agent_id: number, priority = 1): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/departments/${id}/agents`, {
        method: "POST",
        body: JSON.stringify({ agent_id, priority }),
      });
    },
    async removeAgent(id: string | number, agentId: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/departments/${id}/agents/${agentId}`, {
        method: "DELETE",
      });
    },
  },

  // 7. Agents
  agents: {
    async list(): Promise<AgentItem[]> {
      const res = await request<{ items?: AgentItem[] } | AgentItem[]>("/api/v1/agents");
      return Array.isArray(res) ? res : res.items || [];
    },
    async eligibleUsers(): Promise<
      Array<{ id: number; full_name: string; email: string; already_agent: boolean; agent_id: number | null }>
    > {
      const res = await request<{ items?: any[] }>("/api/v1/agents/eligible-users");
      return Array.isArray(res?.items) ? res.items : [];
    },
    async createUser(payload: {
      full_name: string;
      email: string;
      password: string;
    }): Promise<{ user?: { id: number; full_name: string; email: string } }> {
      return request("/api/v1/agents/users", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    async create(agent: Partial<AgentItem>): Promise<AgentItem> {
      return request<AgentItem>("/api/v1/agents", {
        method: "POST",
        body: JSON.stringify(agent),
      });
    },
    async update(id: string | number, agent: Partial<AgentItem>): Promise<AgentItem> {
      return request<AgentItem>(`/api/v1/agents/${id}`, {
        method: "PUT",
        body: JSON.stringify(agent),
      });
    },
    async setAvailability(
      id: string | number,
      status: "available" | "busy" | "offline" | "paused" | "after_call_work"
    ): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/agents/${id}/availability`, {
        method: "POST",
        body: JSON.stringify({ availability_status: status }),
      });
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/agents/${id}`, {
        method: "DELETE",
      });
    },
    async originateCall(payload: {
      order_id?: number;
      from_extension: string;
      to: string;
      to_type?: "external_number" | "extension";
      timeout_seconds?: number;
    }): Promise<any> {
      return request("/api/v1/agents/calls/originate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  },

  // 8. Extensions
  extensions: {
    async list(): Promise<ExtensionItem[]> {
      const res = await request<{ items?: ExtensionItem[] } | ExtensionItem[]>("/api/v1/extensions");
      return Array.isArray(res) ? res : res.items || [];
    },
    async create(ext: Partial<ExtensionItem>): Promise<ExtensionItem> {
      return request<ExtensionItem>("/api/v1/extensions", {
        method: "POST",
        body: JSON.stringify(ext),
      });
    },
    async update(id: string | number, ext: Partial<ExtensionItem>): Promise<ExtensionItem> {
      return request<ExtensionItem>(`/api/v1/extensions/${id}`, {
        method: "PUT",
        body: JSON.stringify(ext),
      });
    },
    async bind(id: string | number, agent_id: number | null): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/extensions/${id}/bind`, {
        method: "POST",
        body: JSON.stringify({ agent_id }),
      });
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/extensions/${id}`, {
        method: "DELETE",
      });
    },
  },

  // 9. Audio Assets
  audio: {
    async list(): Promise<AudioAssetItem[]> {
      const res = await request<{ items?: AudioAssetItem[] } | AudioAssetItem[]>("/api/v1/audio");
      return Array.isArray(res) ? res : res.items || [];
    },
    async upload(formData: FormData): Promise<AudioAssetItem> {
      return request<AudioAssetItem>("/api/v1/audio/upload", {
        method: "POST",
        body: formData,
      });
    },
    async delete(id: string | number): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/api/v1/audio/${id}`, {
        method: "DELETE",
      });
    },
    getStreamUrl(id: string | number): string {
      return `${API_BASE_URL}/api/v1/audio/${id}/stream`;
    },
  },

  // 10. Billing & Prepaid Wallet
  billing: {
    async getMyCredits(sync = false): Promise<{
      balance: number;
      balanceFormatted: string;
      currency: string;
      auto_recharge?: boolean;
    }> {
      return request(sync ? "/api/v1/billing/my-credits?sync=1" : "/api/v1/billing/my-credits");
    },
  },

  // 11. Call Queue & Orders Management
  queue: {
    async list(): Promise<CallQueueItem[]> {
      const res = await request<{ items?: any[]; data?: any[] } | any[]>(
        "/api/v1/orders/queue"
      );
      const rows = Array.isArray(res) ? res : res.items || res.data || [];
      return rows.map((o) => ({
        id: o.id,
        order_id: String(o.order_id ?? o.id ?? ""),
        external_order_id: o.external_order_id ? String(o.external_order_id) : undefined,
        customer_name: String(o.customer_name || "Customer"),
        phone: String(o.phone || o.customer_phone || ""),
        flow_id: o.flow_id ?? o.resolved_flow_id,
        flow_name: o.flow_name || (o.flow_id ? `Flow #${o.flow_id}` : "Default Flow"),
        attempts: Number(o.attempts ?? o.retry_count ?? 0),
        max_attempts: Number(o.max_attempts ?? 3),
        next_attempt_at: o.next_attempt_at || o.updated_at || o.created_at || "",
        status: String(o.status || o.call_status || "queued"),
        order_call_status: o.order_call_status ? String(o.order_call_status) : undefined,
      }));
    },
  },

  orders: {
    async list(params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<{
      data: OrderItem[];
      total: number;
      page: number;
      limit: number;
    }> {
      const query = new URLSearchParams();
      if (params?.page) query.set("page", String(params.page));
      if (params?.limit) query.set("limit", String(params.limit));
      if (params?.status && params.status !== "all") query.set("status", params.status);
      if (params?.search) query.set("search", params.search);
      const res = await request<{ data?: any[]; total?: number; page?: number; limit?: number }>(
        `/api/v1/orders?${query.toString()}`
      );
      const rows = Array.isArray(res) ? res : res.data || [];
      return {
        data: rows.map((o) => ({
          id: String(o.id),
          businessId: o.businessId ? String(o.businessId) : undefined,
          externalOrderId: String(o.externalOrderId || o.external_order_id || o.id),
          externalOrderStatus: o.externalOrderStatus || o.external_order_status || null,
          customerName: String(o.customerName || o.customer_name || "Customer"),
          customerPhone: String(o.customerPhone || o.customer_phone || ""),
          deliveryAddress: String(o.deliveryAddress || o.delivery_address || ""),
          orderTotal: String(o.orderTotal || `৳ ${Number(o.rawTotal || o.order_total || 0)}`),
          rawTotal: Number(o.rawTotal ?? o.order_total ?? 0),
          callStatus: String(o.callStatus || o.call_status || "pending"),
          retryCount: Number(o.retryCount ?? o.retry_count ?? 0),
          resolvedFlowId: String(o.resolvedFlowId ?? o.resolved_flow_id ?? ""),
          createdAt: String(o.createdAt || o.created_at || ""),
        })),
        total: Number(res.total ?? rows.length),
        page: Number(res.page ?? params?.page ?? 1),
        limit: Number(res.limit ?? params?.limit ?? 50),
      };
    },

    async listAll(params?: { status?: string; search?: string }): Promise<{
      data: OrderItem[];
      total: number;
    }> {
      return fetchAllPages((page, limit) => api.orders.list({ ...params, page, limit }));
    },

    async updateExternalStatus(
      orderId: string,
      externalOrderStatus: string
    ): Promise<{ success: boolean; order_id: string; external_order_status: string }> {
      return request(`/api/v1/orders/${encodeURIComponent(orderId)}/external-status`, {
        method: "PATCH",
        body: JSON.stringify({ external_order_status: externalOrderStatus }),
      });
    },

    async updateFlow(orderId: string | number, flowId: string | number): Promise<{ success: boolean; resolved_flow_id: number }> {
      return request(`/api/v1/orders/${encodeURIComponent(String(orderId))}/flow`, {
        method: "PUT",
        body: JSON.stringify({ flow_id: Number(flowId) }),
      });
    },

    async call(orderId: string | number): Promise<{ success: boolean; queued: boolean; orderId: string }> {
      return request(`/api/v1/orders/${encodeURIComponent(String(orderId))}/call`, {
        method: "POST",
      });
    },

    async retry(orderId: string | number): Promise<{ success: boolean; queued: boolean; orderId: string }> {
      return request(`/api/v1/orders/${encodeURIComponent(String(orderId))}/retry`, {
        method: "POST",
      });
    },

    async removeFromQueue(orderId: string | number): Promise<{ success: boolean; orderId: string; call_status: string }> {
      return request(`/api/v1/orders/${encodeURIComponent(String(orderId))}/queue`, {
        method: "DELETE",
      });
    },

    async hangupCall(orderId: string | number): Promise<{ success: boolean; orderId: string; call_id?: string | null; call_status: string }> {
      return request(`/api/v1/orders/${encodeURIComponent(String(orderId))}/hangup`, {
        method: "POST",
      });
    },
  },

  // 12. SIP Trunk Health & Test Tools
  sipTrunks: {
    async health(): Promise<{ status?: string; ok?: boolean }> {
      return request("/api/v1/sip-trunks/health/status");
    },
  },

  testTools: {
    async originate(payload: {
      phone: string;
      flow_id: string | number;
      customer_name?: string;
      order_total?: string;
    }): Promise<{ success: boolean }> {
      return request<{ success: boolean }>("/api/v1/test-tools/originate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  },
};
