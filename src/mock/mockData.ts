export interface CountryCodeItem {
  code: string;
  country: string;
  label: string;
}

export const COUNTRY_CODES: CountryCodeItem[] = [
  { code: "+880", country: "Bangladesh", label: "BD (+880)" },
  { code: "+1", country: "United States / Canada", label: "US/CA (+1)" },
  { code: "+44", country: "United Kingdom", label: "GB (+44)" },
  { code: "+91", country: "India", label: "IN (+91)" },
  { code: "+971", country: "United Arab Emirates", label: "AE (+971)" },
  { code: "+966", country: "Saudi Arabia", label: "SA (+966)" },
  { code: "+65", country: "Singapore", label: "SG (+65)" },
  { code: "+60", country: "Malaysia", label: "MY (+60)" },
  { code: "+61", country: "Australia", label: "AU (+61)" },
  { code: "+49", country: "Germany", label: "DE (+49)" },
  { code: "+33", country: "France", label: "FR (+33)" },
  { code: "+81", country: "Japan", label: "JP (+81)" },
  { code: "+86", country: "China", label: "CN (+86)" },
  { code: "+92", country: "Pakistan", label: "PK (+92)" },
];

export interface BusinessStore {
  id: string;
  uuid: string;
  name: string;
  email: string;
  phone?: string;
  domain: string;
  countryCode?: string;
  defaultCountryCode?: string;
  timezone: string;
  triggerMode: "instant" | "manual";
  cachedBalance: number;
  activeFlowId: string;
  boundFlowName: string;
  allowGlobalSipFallback: boolean;
  sipLoginPrefix: string;
  // Backend Telephony & Setting Extensions
  business_code?: string;
  platform?: "woocommerce" | "shopify" | "custom";
  platform_version?: string | null;
  webhook_url?: string;
  call_delay_mins?: number;
  concurrent_calls?: number;
  instant_call?: boolean;
  call_enabled?: boolean;
  auto_retry?: boolean;
  max_retry?: number;
  retry_delay_mins?: number;
  default_flow_id?: string | number;
  callback_url?: string;
  callback_secret?: string;
}

export interface DepartmentItem {
  id: number | string;
  business_id?: number;
  name: string;
  description?: string;
  status: "active" | "inactive" | "archived";
  strategy: "least_busy" | "round_robin" | "simultaneous" | "random";
  metadata?: {
    queue_number?: string;
    timeout?: number;
    fallback?: string;
  };
  agentCount?: number;
  created_at?: string;
  updated_at?: string;
}

export interface AgentItem {
  id: number | string;
  business_id?: number;
  user_id?: number;
  name: string;
  email: string;
  phone?: string;
  sip_extension?: string;
  sip_username?: string;
  sip_secret?: string;
  status: "active" | "inactive" | "suspended";
  availability_status: "available" | "busy" | "offline" | "paused" | "after_call_work";
  max_concurrent_calls?: number;
  skills?: Record<string, any>;
  metadata?: {
    role?: string;
    department?: string;
  };
  created_at?: string;
  updated_at?: string;
}

export interface ExtensionItem {
  id: number | string;
  business_id?: number;
  user_id?: number;
  extension: string;
  password?: string;
  display_name: string;
  transport: "transport-udp" | "transport-tcp" | "transport-tls" | "transport-wss";
  context: "dialyra-ivr";
  is_bound: boolean;
  agent_id?: number;
  status: "active" | "standby";
  created_at?: string;
}

export interface AudioAssetItem {
  id: number | string;
  uuid?: string;
  business_id?: number;
  name: string;
  slug?: string;
  category: "ivr_prompt" | "hold_music" | "campaign_audio" | "voicemail";
  file_name?: string;
  file_path?: string;
  public_path?: string;
  url?: string;
  duration?: number;
  durationSec?: number;
  format?: "wav" | "mp3" | "ulaw" | "alaw" | "gsm";
  file_size?: number;
  fileSizeBytes?: number;
  fileSizeFormatted?: string;
  status: "ready" | "processing" | "failed";
  created_at?: string;
}

export interface CallAttempt {
  attemptNumber: number;
  startedAt: string;
  outcome: "CONFIRMED" | "CANCELLED" | "NO_ANSWER" | "BUSY" | "FAILED";
  durationSec: number;
  costAmount: number;
}

export interface CallRecord {
  id: string;
  businessId: string;
  orderId: string;
  customerName: string;
  rawPhone: string;
  normalizedPhone: string;
  flowId: string;
  flowName: string;
  callState: string;
  outcome: "CONFIRMED" | "CANCELLED" | "NO_ANSWER" | "BUSY" | "TRANSFERRED" | "RETRY_QUEUED";
  dtmfKey: string | null;
  durationSec: number;
  billsec: number;
  costAmount: number;
  recordingUrl: string | null;
  startedAt: string;
  canRetry: boolean;
  orderAmount: string;
  city: string;
  attempts: CallAttempt[];
}

export interface AudioAsset {
  id: string;
  name: string;
  category: "ivr_prompt" | "hold_music" | "voicemail";
  durationSec: number;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  referencedByFlows: string[];
  url: string;
  codec: string;
}

export const mockAccountBalance = 500.0;

export const mockBusinesses: BusinessStore[] = [
  {
    id: "biz-1",
    uuid: "b1-songsharer-9a8b417e",
    name: "SongsharerBazar",
    email: "admin@songsharerbazar.com.bd",
    phone: "+8801711223344",
    domain: "songsharerbazar.com.bd",
    defaultCountryCode: "+880",
    timezone: "Asia/Dhaka",
    triggerMode: "instant",
    cachedBalance: 500.0,
    activeFlowId: "flow-1",
    boundFlowName: "Order Confirmation Flow (v1.4)",
    allowGlobalSipFallback: true,
    sipLoginPrefix: "0001",
    business_code: "c9f82a1b",
    platform: "woocommerce",
    platform_version: "11.3.1",
    webhook_url: "https://manager.dialyra.com/api/v1/inbound/webhook/woocommerce-11-3-1/c9f82a1b",
    call_delay_mins: 0,
    concurrent_calls: 3,
    instant_call: false,
    call_enabled: true,
    auto_retry: true,
    max_retry: 3,
    retry_delay_mins: 15,
    default_flow_id: "flow-1",
    callback_url: "https://songsharerbazar.com.bd/api/dialyra-callback",
    callback_secret: "mock_secret_whsec_948f217e293041c7fa10982348",
  },
  {
    id: "biz-2",
    uuid: "b2-uttaramart-883712fc",
    name: "Uttara Super Shop",
    email: "billing@uttaramart.com.bd",
    phone: "+8801822334455",
    domain: "uttaramart.com.bd",
    defaultCountryCode: "+880",
    timezone: "Asia/Dhaka",
    triggerMode: "manual",
    cachedBalance: 500.0,
    activeFlowId: "flow-2",
    boundFlowName: "Grocery Express Flow (v2.1)",
    allowGlobalSipFallback: false,
    sipLoginPrefix: "0002",
    business_code: "f4b27e8a",
    platform: "custom",
    platform_version: null,
    webhook_url: "https://manager.dialyra.com/api/v1/inbound/webhook/custom/f4b27e8a",
    call_delay_mins: 5,
    concurrent_calls: 2,
    instant_call: false,
    call_enabled: true,
    auto_retry: true,
    max_retry: 2,
    retry_delay_mins: 10,
    default_flow_id: "flow-2",
    callback_url: "https://uttaramart.com.bd/api/callback",
    callback_secret: "mock_secret_whsec_883712fc33910411a",
  },
];

export const mockAudioAssets: AudioAsset[] = [
  {
    id: "audio-1",
    name: "order_greeting_bn.wav",
    category: "ivr_prompt",
    durationSec: 8,
    fileSizeBytes: 128000,
    fileSizeFormatted: "128 KB",
    referencedByFlows: ["Order Confirmation Flow"],
    url: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    codec: "PCM 16-bit 8000Hz / Mono",
  },
  {
    id: "audio-2",
    name: "order_confirm_thankyou.wav",
    category: "ivr_prompt",
    durationSec: 5,
    fileSizeBytes: 80000,
    fileSizeFormatted: "80 KB",
    referencedByFlows: ["Order Confirmation Flow"],
    url: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    codec: "PCM 16-bit 8000Hz / Mono",
  },
  {
    id: "audio-3",
    name: "agent_transfer_hold_tune.wav",
    category: "hold_music",
    durationSec: 32,
    fileSizeBytes: 512000,
    fileSizeFormatted: "512 KB",
    referencedByFlows: ["Order Confirmation Flow", "VIP Verification Flow"],
    url: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    codec: "PCM 16-bit 8000Hz / Mono",
  },
  {
    id: "audio-4",
    name: "night_hours_voicemail.wav",
    category: "voicemail",
    durationSec: 14,
    fileSizeBytes: 224000,
    fileSizeFormatted: "224 KB",
    referencedByFlows: ["Order Confirmation Flow"],
    url: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    codec: "PCM 16-bit 8000Hz / Mono",
  },
];

export const mockCalls: CallRecord[] = [
  // --- SongsharerBazar (biz-1) Calls ---
  {
    id: "call-1",
    businessId: "biz-1",
    orderId: "1045",
    customerName: "Tanvir Ahmed",
    rawPhone: "01712998877",
    normalizedPhone: "+8801712998877",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    callState: "completed",
    outcome: "CONFIRMED",
    dtmfKey: "1",
    durationSec: 34,
    billsec: 34,
    costAmount: 1.20,
    recordingUrl: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    startedAt: "2026-11-01 13:29:12",
    canRetry: false,
    orderAmount: "৳ 2,850 / Cash on Delivery",
    city: "Mirpur, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 13:29:12", outcome: "CONFIRMED", durationSec: 34, costAmount: 1.20 },
    ],
  },
  {
    id: "call-2",
    businessId: "biz-1",
    orderId: "1046",
    customerName: "Sewly Ahmed",
    rawPhone: "01948215645",
    normalizedPhone: "+8801948215645",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    callState: "no_answer",
    outcome: "NO_ANSWER",
    dtmfKey: null,
    durationSec: 0,
    billsec: 0,
    costAmount: 0.00,
    recordingUrl: null,
    startedAt: "2026-11-01 13:17:40",
    canRetry: true,
    orderAmount: "৳ 1,450 / Cash on Delivery",
    city: "Uttara, Dhaka",
    attempts: [
      { attemptNumber: 2, startedAt: "2026-11-01 13:17:40", outcome: "NO_ANSWER", durationSec: 0, costAmount: 0.00 },
      { attemptNumber: 1, startedAt: "2026-11-01 13:07:15", outcome: "BUSY", durationSec: 0, costAmount: 0.00 },
    ],
  },
  {
    id: "call-3",
    businessId: "biz-1",
    orderId: "1047",
    customerName: "Masud Rana",
    rawPhone: "01766674386",
    normalizedPhone: "+8801766674386",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    callState: "completed",
    outcome: "CANCELLED",
    dtmfKey: "2",
    durationSec: 28,
    billsec: 28,
    costAmount: 1.00,
    recordingUrl: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    startedAt: "2026-11-01 12:33:04",
    canRetry: false,
    orderAmount: "৳ 4,120 / Cash on Delivery",
    city: "Dhanmondi, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 12:33:04", outcome: "CANCELLED", durationSec: 28, costAmount: 1.00 },
    ],
  },
  {
    id: "call-4",
    businessId: "biz-1",
    orderId: "1048",
    customerName: "Ferdoshi Ahmed",
    rawPhone: "01707387365",
    normalizedPhone: "+8801707387365",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    callState: "busy",
    outcome: "BUSY",
    dtmfKey: null,
    durationSec: 0,
    billsec: 0,
    costAmount: 0.00,
    recordingUrl: null,
    startedAt: "2026-11-01 12:17:22",
    canRetry: true,
    orderAmount: "৳ 980 / Cash on Delivery",
    city: "Chittagong GPO",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 12:17:22", outcome: "BUSY", durationSec: 0, costAmount: 0.00 },
    ],
  },
  {
    id: "call-5",
    businessId: "biz-1",
    orderId: "1049",
    customerName: "Arif Hossain",
    rawPhone: "01822334455",
    normalizedPhone: "+8801822334455",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    callState: "completed",
    outcome: "TRANSFERRED",
    dtmfKey: "3",
    durationSec: 92,
    billsec: 92,
    costAmount: 3.20,
    recordingUrl: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    startedAt: "2026-11-01 11:45:10",
    canRetry: false,
    orderAmount: "৳ 7,500 / COD Verified",
    city: "Sylhet Sadar",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 11:45:10", outcome: "CONFIRMED", durationSec: 92, costAmount: 3.20 },
    ],
  },
  {
    id: "call-6",
    businessId: "biz-1",
    orderId: "1050",
    customerName: "Nasreen Sultana",
    rawPhone: "01677889900",
    normalizedPhone: "+8801677889900",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    callState: "queued",
    outcome: "RETRY_QUEUED",
    dtmfKey: null,
    durationSec: 0,
    billsec: 0,
    costAmount: 0.00,
    recordingUrl: null,
    startedAt: "2026-11-01 11:30:00",
    canRetry: true,
    orderAmount: "৳ 1,890 / Cash on Delivery",
    city: "Khulna City",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 11:30:00", outcome: "NO_ANSWER", durationSec: 0, costAmount: 0.00 },
    ],
  },

  // --- Uttara Super Shop (biz-2) Calls ---
  {
    id: "call-201",
    businessId: "biz-2",
    orderId: "2001",
    customerName: "Kamal Hossain",
    rawPhone: "01723456789",
    normalizedPhone: "+8801723456789",
    flowId: "flow-2",
    flowName: "VIP Verification Flow",
    callState: "completed",
    outcome: "CONFIRMED",
    dtmfKey: "1",
    durationSec: 42,
    billsec: 42,
    costAmount: 1.50,
    recordingUrl: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    startedAt: "2026-11-01 14:10:05",
    canRetry: false,
    orderAmount: "৳ 3,450 / Grocery Essentials",
    city: "Uttara Sector 4, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 14:10:05", outcome: "CONFIRMED", durationSec: 42, costAmount: 1.50 },
    ],
  },
  {
    id: "call-202",
    businessId: "biz-2",
    orderId: "2002",
    customerName: "Farhana Yasmin",
    rawPhone: "01834567890",
    normalizedPhone: "+8801834567890",
    flowId: "flow-2",
    flowName: "VIP Verification Flow",
    callState: "completed",
    outcome: "CONFIRMED",
    dtmfKey: "1",
    durationSec: 38,
    billsec: 38,
    costAmount: 1.35,
    recordingUrl: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    startedAt: "2026-11-01 13:50:18",
    canRetry: false,
    orderAmount: "৳ 1,980 / Baby Care Kit",
    city: "Gulshan 2, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 13:50:18", outcome: "CONFIRMED", durationSec: 38, costAmount: 1.35 },
    ],
  },
  {
    id: "call-203",
    businessId: "biz-2",
    orderId: "2003",
    customerName: "Rashedul Islam",
    rawPhone: "01945678901",
    normalizedPhone: "+8801945678901",
    flowId: "flow-2",
    flowName: "VIP Verification Flow",
    callState: "no_answer",
    outcome: "NO_ANSWER",
    dtmfKey: null,
    durationSec: 0,
    billsec: 0,
    costAmount: 0.00,
    recordingUrl: null,
    startedAt: "2026-11-01 13:22:45",
    canRetry: true,
    orderAmount: "৳ 2,650 / Organic Cold-pressed Oil",
    city: "Banani, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 13:22:45", outcome: "NO_ANSWER", durationSec: 0, costAmount: 0.00 },
    ],
  },
  {
    id: "call-204",
    businessId: "biz-2",
    orderId: "2004",
    customerName: "Nazia Parveen",
    rawPhone: "01656789012",
    normalizedPhone: "+8801656789012",
    flowId: "flow-2",
    flowName: "VIP Verification Flow",
    callState: "completed",
    outcome: "CANCELLED",
    dtmfKey: "2",
    durationSec: 22,
    billsec: 22,
    costAmount: 0.80,
    recordingUrl: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    startedAt: "2026-11-01 12:45:11",
    canRetry: false,
    orderAmount: "৳ 890 / Snacks & Beverages",
    city: "Baridhara DOHS, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 12:45:11", outcome: "CANCELLED", durationSec: 22, costAmount: 0.80 },
    ],
  },
  {
    id: "call-205",
    businessId: "biz-2",
    orderId: "2005",
    customerName: "Sabbir Rahman",
    rawPhone: "01767890123",
    normalizedPhone: "+8801767890123",
    flowId: "flow-2",
    flowName: "VIP Verification Flow",
    callState: "completed",
    outcome: "CONFIRMED",
    dtmfKey: "1",
    durationSec: 48,
    billsec: 48,
    costAmount: 1.70,
    recordingUrl: "https://actions.google.com/sounds/v1/emergency/beeper_emergency_call.ogg",
    startedAt: "2026-11-01 11:58:30",
    canRetry: false,
    orderAmount: "৳ 5,200 / Premium Basmati & Ghee",
    city: "Bashundhara R/A, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 11:58:30", outcome: "CONFIRMED", durationSec: 48, costAmount: 1.70 },
    ],
  },
  {
    id: "call-206",
    businessId: "biz-2",
    orderId: "2006",
    customerName: "Tasnim Zahan",
    rawPhone: "01978901234",
    normalizedPhone: "+8801978901234",
    flowId: "flow-2",
    flowName: "VIP Verification Flow",
    callState: "queued",
    outcome: "RETRY_QUEUED",
    dtmfKey: null,
    durationSec: 0,
    billsec: 0,
    costAmount: 0.00,
    recordingUrl: null,
    startedAt: "2026-11-01 11:15:00",
    canRetry: true,
    orderAmount: "৳ 3,100 / Imported Dairy Items",
    city: "Mohakhali DOHS, Dhaka",
    attempts: [
      { attemptNumber: 1, startedAt: "2026-11-01 11:15:00", outcome: "NO_ANSWER", durationSec: 0, costAmount: 0.00 },
    ],
  },
];

export const mockDashboardData = {
  metrics: {
    todayCalls: 38,
    confirmedOrders: 31,
    confirmationRate: 81.6,
    waitingQueueCount: 3,
    scheduledRetriesCount: 2,
    averageDurationSec: 28,
  },
  concurrency: {
    activeChannels: 3,
    maxChannels: 5,
    utilizationPercent: 60,
  },
};

export const mockDepartments = [
  {
    id: "dept-1",
    name: "Customer Support (General)",
    code: "SUPP-01",
    strategy: "round_robin",
    operatingStatus: "09:00 - 22:00 BST (Open)",
    activeAgentsCount: 3,
  },
  {
    id: "dept-2",
    name: "Order Escalations & VIP",
    code: "ESCAL-02",
    strategy: "least_busy",
    operatingStatus: "10:00 - 19:00 BST (Open)",
    activeAgentsCount: 2,
  },
];

export const mockAgents = [
  {
    id: "ag-1",
    name: "Tanvir Ahmed",
    email: "tanvir@dialyra.com",
    departmentName: "Customer Support",
    extension: "1001",
    callsHandled: 24,
    isAvailable: true,
  },
  {
    id: "ag-2",
    name: "Sewly Begum",
    email: "sewly@dialyra.com",
    departmentName: "Customer Support",
    extension: "1002",
    callsHandled: 19,
    isAvailable: true,
  },
  {
    id: "ag-3",
    name: "Kabir Hossain",
    email: "kabir@dialyra.com",
    departmentName: "Order Escalations",
    extension: "1003",
    callsHandled: 8,
    isAvailable: false,
  },
];

export const mockDncList = [
  { id: "dnc-1", normalizedPhone: "+8801700000001", reason: "Customer requested verbal opt-out", addedAt: "2026-10-28" },
  { id: "dnc-2", normalizedPhone: "+8801900000002", reason: "Repeated prank dial / blocked buyer", addedAt: "2026-10-30" },
];

export interface FlowSummary {
  id: string;
  businessId: string;
  name: string;
  version: string;
  isDefault: boolean;
  dialyraId: string;
  rule: string;
}

export const mockFlows: FlowSummary[] = [
  // biz-1 (SongsharerBazar)
  {
    id: "flow-1",
    businessId: "biz-1",
    name: "Order Confirmation Flow",
    version: "1.4",
    isDefault: true,
    dialyraId: "104",
    rule: "Standard Ingest Orders (All webhooks)",
  },
  {
    id: "flow-1b",
    businessId: "biz-1",
    name: "High Value Verification Flow",
    version: "1.2",
    isDefault: false,
    dialyraId: "105",
    rule: "Order Amount >= ৳ 3,000 BDT",
  },
  // biz-2 (Uttara Super Shop)
  {
    id: "flow-201",
    businessId: "biz-2",
    name: "Grocery Express Flow",
    version: "2.1",
    isDefault: true,
    dialyraId: "201",
    rule: "Standard Grocery Orders (All orders)",
  },
  {
    id: "flow-202",
    businessId: "biz-2",
    name: "Bulk Wholesale Flow",
    version: "1.0",
    isDefault: false,
    dialyraId: "202",
    rule: "Order Amount >= ৳ 5,000 BDT (Wholesale)",
  },
];

export interface ProductItem {
  id: number | string;           // Internal Dialyra DB ID (Primary Key)
  business_id?: number | string; // Store workspace ID
  businessId?: string;           // Backward compat
  external_id: string;           // Vendor's original product ID (Primary vendor key, strictly no SKU)
  productId?: string;            // Backward compat alias to external_id
  name: string;                  // Master product title
  price?: string | number;       // Numeric unit price or string representation
  formatted_price?: string;      // Formatted price with currency (e.g. "৳ 1,850")
  is_active?: boolean;           // Active status in store catalog
  flow_id?: number | string;     // Bound IVR Flow ID
  flowId?: string;               // Backward compat
  flow_name?: string;            // Bound IVR Flow Name
  flowName?: string;             // Backward compat
  created_at?: string;           // ISO timestamp
  createdAt?: string;            // Backward compat
  updated_at?: string;           // ISO timestamp
}

export const mockProducts: ProductItem[] = [
  // Business 1: SongsharerBazar (biz-1)
  {
    id: "prod-1",
    businessId: "biz-1",
    external_id: "EXT-101",
    productId: "EXT-101",
    name: "Basmati Premium Rice 5kg",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    flow_id: "flow-1",
    flow_name: "Order Confirmation Flow",
    price: 850,
    formatted_price: "৳ 850",
    is_active: true,
    createdAt: "2026-11-01",
  },
  {
    id: "prod-2",
    businessId: "biz-1",
    external_id: "EXT-102",
    productId: "EXT-102",
    name: "Pure Mustard Oil 1L",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    flow_id: "flow-1",
    flow_name: "Order Confirmation Flow",
    price: 320,
    formatted_price: "৳ 320",
    is_active: true,
    createdAt: "2026-11-01",
  },
  {
    id: "prod-3",
    businessId: "biz-1",
    external_id: "EXT-103",
    productId: "EXT-103",
    name: "Imported Saffron Kashmiri 2g",
    flowId: "flow-1b",
    flowName: "High Value Verification Flow",
    flow_id: "flow-1b",
    flow_name: "High Value Verification Flow",
    price: 3450,
    formatted_price: "৳ 3,450",
    is_active: true,
    createdAt: "2026-11-02",
  },
  {
    id: "prod-4",
    businessId: "biz-1",
    external_id: "EXT-104",
    productId: "EXT-104",
    name: "Organic Raw Honey 500g",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    flow_id: "flow-1",
    flow_name: "Order Confirmation Flow",
    price: 650,
    formatted_price: "৳ 650",
    is_active: true,
    createdAt: "2026-11-03",
  },
  {
    id: "prod-5",
    businessId: "biz-1",
    external_id: "EXT-105",
    productId: "EXT-105",
    name: "Premium Kalijeera Rice 2kg",
    flowId: "flow-1",
    flowName: "Order Confirmation Flow",
    flow_id: "flow-1",
    flow_name: "Order Confirmation Flow",
    price: 290,
    formatted_price: "৳ 290",
    is_active: true,
    createdAt: "2026-11-03",
  },
  // Business 2: Uttara Super Shop (biz-2)
  {
    id: "prod-201",
    businessId: "biz-2",
    external_id: "GROC-201",
    productId: "GROC-201",
    name: "Fresh Farm Eggs (12 pcs)",
    flowId: "flow-201",
    flowName: "Grocery Express Flow",
    flow_id: "flow-201",
    flow_name: "Grocery Express Flow",
    price: 160,
    formatted_price: "৳ 160",
    is_active: true,
    createdAt: "2026-11-01",
  },
  {
    id: "prod-202",
    businessId: "biz-2",
    external_id: "GROC-202",
    productId: "GROC-202",
    name: "Green Farm Dairy Milk 1L",
    flowId: "flow-201",
    flowName: "Grocery Express Flow",
    flow_id: "flow-201",
    flow_name: "Grocery Express Flow",
    price: 95,
    formatted_price: "৳ 95",
    is_active: true,
    createdAt: "2026-11-02",
  },
  {
    id: "prod-203",
    businessId: "biz-2",
    external_id: "WHSL-501",
    productId: "WHSL-501",
    name: "Bulk Sugar Sack 50kg",
    flowId: "flow-202",
    flowName: "Bulk Wholesale Flow",
    flow_id: "flow-202",
    flow_name: "Bulk Wholesale Flow",
    price: 6800,
    formatted_price: "৳ 6,800",
    is_active: true,
    createdAt: "2026-11-03",
  },
];
