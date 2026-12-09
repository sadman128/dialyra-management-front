"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import { useToast } from "@/context/ToastContext";
import {
  api,
  getAccessToken,
  getActiveBusinessId,
  AuthUser,
  BusinessStore,
  CallRecord,
  FlowSummary,
  ProductItem,
  AudioAsset,
} from "@/services/api";

const EMPTY_BUSINESS: BusinessStore = {
  id: "",
  name: "No Business",
  domain: "",
  timezone: "Asia/Dhaka",
  cachedBalance: 0,
  status: "active",
};

interface BusinessContextType {
  isLoading: boolean;
  currentUser: AuthUser | null;
  accountBalance: number;
  businesses: BusinessStore[];
  activeBusiness: BusinessStore;
  setActiveBusinessId: (id: string) => void;
  refreshWorkspace: (waitForData?: boolean, syncCredits?: boolean) => Promise<void>;
  refreshCalls: (limit?: number) => Promise<void>;
  calls: CallRecord[];
  allCalls: CallRecord[];
  callsTotal: number;
  retryCall: (orderId: string) => Promise<void>;
  topUpBalance: (amount: number) => void;
  showToast: (message: string, type?: "success" | "info" | "warning" | "error") => void;
  flows: FlowSummary[];
  businessFlows: FlowSummary[];
  defaultFlow: FlowSummary | undefined;
  products: ProductItem[];
  allProducts: ProductItem[];
  addProduct: (product: Omit<ProductItem, "id" | "createdAt">) => Promise<void>;
  updateProductFlow: (id: string | number, flowId: string, flowName: string) => Promise<void>;
  updateProduct: (product: ProductItem) => Promise<void>;
  deleteProduct: (id: string | number) => Promise<void>;
  importProducts: (items: Omit<ProductItem, "id" | "createdAt">[]) => Promise<void>;
  audioAssets: AudioAsset[];
  addAudioAsset: (asset: Omit<AudioAsset, "id"> & { id?: string }) => AudioAsset;
  deleteAudioAsset: (id: string) => Promise<void>;
  updateBusinessSettings: (updated: Partial<BusinessStore>) => Promise<void>;
  regenerateWebhookCode: () => Promise<string>;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

export function BusinessProvider({ children }: { children: React.ReactNode }) {
  const { showToast: globalShowToast } = useToast();
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [accountBalance, setAccountBalance] = useState<number>(0);
  const [defaultFlowIdFromSettings, setDefaultFlowIdFromSettings] = useState<number | null>(null);
  const [businesses, setBusinesses] = useState<BusinessStore[]>([]);
  const [activeBusinessId, setActiveBusinessIdState] = useState<string>("");
  const [allCalls, setAllCalls] = useState<CallRecord[]>([]);
  const [callsTotal, setCallsTotal] = useState<number>(0);
  const [flows, setFlows] = useState<FlowSummary[]>([]);
  const [allProducts, setAllProducts] = useState<ProductItem[]>([]);
  const [audioAssets, setAudioAssets] = useState<AudioAsset[]>([]);
  const loadSeqRef = useRef(0);

  const showToast = useCallback(
    (message: string, type: "success" | "info" | "warning" | "error" = "info") => {
      globalShowToast(message, type, undefined, 3500);
    },
    [globalShowToast]
  );

  const loadBusinessScopedData = useCallback(async (syncCredits = false) => {
    const seq = ++loadSeqRef.current;

    const pSettings = api.settings.get().then((s) => {
      if (seq !== loadSeqRef.current || !s) return;
      if (s.default_flow_id !== undefined && s.default_flow_id !== null) {
        setDefaultFlowIdFromSettings(Number(s.default_flow_id));
      }
    }).catch(() => {});

    const pCredits = api.billing.getMyCredits(syncCredits).then((credits) => {
      if (seq !== loadSeqRef.current || !credits) return;
      const bal = Number(credits.balance);
      setAccountBalance(!isNaN(bal) ? bal : 0);
    }).catch(() => {});

    const pFlows = api.flows.list().then((flows) => {
      if (seq !== loadSeqRef.current) return;
      setFlows(flows);
    }).catch(() => {
      if (seq === loadSeqRef.current) setFlows([]);
    });

    const pProducts = api.products.list().then((products) => {
      if (seq !== loadSeqRef.current) return;
      setAllProducts(products);
    }).catch(() => {
      if (seq === loadSeqRef.current) setAllProducts([]);
    });

    const pCalls = api.calls.list({ limit: 7 }).then((calls) => {
      if (seq !== loadSeqRef.current) return;
      setAllCalls(calls.data || []);
      setCallsTotal(Number(calls.total ?? (calls.data || []).length));
    }).catch(() => {
      if (seq !== loadSeqRef.current) return;
      setAllCalls([]);
      setCallsTotal(0);
    });

    const pAudio = api.audio.list().then((audio) => {
      if (seq !== loadSeqRef.current) return;
      setAudioAssets(
        audio.map((a) => {
          const sizeBytes = Number(a.fileSizeBytes ?? a.file_size ?? 0);
          const formattedSize =
            a.fileSizeFormatted ||
            (sizeBytes > 0
              ? sizeBytes >= 1024 * 1024
                ? `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`
                : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`
              : "—");
          return {
            id: String(a.id),
            name: a.name,
            category: a.category || "ivr_prompt",
            durationSec: Number(a.durationSec ?? a.duration ?? 0),
            fileSizeBytes: sizeBytes,
            fileSizeFormatted: formattedSize,
            codec: a.codec || "WAV",
            url: a.url || api.audio.getStreamUrl(a.id),
            createdAt: a.createdAt || "",
          };
        })
      );
    }).catch(() => {
      if (seq === loadSeqRef.current) setAudioAssets([]);
    });

    await Promise.allSettled([pSettings, pCredits, pFlows, pProducts, pCalls, pAudio]);
  }, []);

  const refreshWorkspace = useCallback(async (waitForData = false, syncCredits = false) => {
    setIsLoading(true);
    try {
      const [meRes, bizRes] = await Promise.allSettled([
        api.auth.me(),
        api.businesses.list(),
      ]);

      if (meRes.status === "rejected") {
        const msg = String((meRes.reason as any)?.message || "").toLowerCase();
        const isAuthFail = msg.includes("401") || msg.includes("unauthorized") || msg.includes("token") || msg.includes("session");
        if (!isAuthFail) {
          return;
        }
        setCurrentUser(null);
        setBusinesses([]);
        if (typeof window !== "undefined") {
          localStorage.removeItem("dialyra_user");
          localStorage.removeItem("dialyra_active_business_id");
          await api.auth.logout().catch(() => {});
          if (
            window.location.pathname !== "/" &&
            !window.location.pathname.startsWith("/login") &&
            !window.location.pathname.startsWith("/register")
          ) {
            window.location.href = "/login";
          }
        }
        return;
      }

      let allowedIds: string[] = [];
      let serverActiveId: string | null = null;

      if (meRes.status === "fulfilled" && meRes.value?.user) {
        setCurrentUser(meRes.value.user);
        if (typeof window !== "undefined") {
          localStorage.setItem("dialyra_user", JSON.stringify(meRes.value.user));
        }
        if (Array.isArray(meRes.value.user.allowed_business_ids)) {
          allowedIds = meRes.value.user.allowed_business_ids.map(String);
        }
        if (meRes.value.active_business_id != null) {
          serverActiveId = String(meRes.value.active_business_id);
        }
      }

      if (bizRes.status === "fulfilled") {
        const allList = bizRes.value;
        const scopedList =
          allowedIds.length > 0
            ? allList.filter((b) => allowedIds.includes(String(b.id)))
            : allList;
        const list = [...(scopedList.length > 0 ? scopedList : allList)];
        setBusinesses(list);

        const isBizActive = (b: any) =>
          String(b?.status || "active").toLowerCase() === "active" && !b?.deleted_at;
        const chosen =
          (activeBusinessId ? list.find((b) => String(b.id) === String(activeBusinessId) && isBizActive(b)) : null) ||
          list[0];

        if (chosen) {
          setActiveBusinessIdState(chosen.id);
          if (typeof window !== "undefined") {
            localStorage.setItem("dialyra_active_business_id", chosen.id);
          }
          if (waitForData) {
            await loadBusinessScopedData(syncCredits);
          } else {
            void loadBusinessScopedData(syncCredits);
          }
        } else {
          setActiveBusinessIdState("");
          if (typeof window !== "undefined") {
            localStorage.removeItem("dialyra_active_business_id");
          }
          setAllCalls([]);
          setFlows([]);
          setAllProducts([]);
          setAudioAssets([]);
          setAccountBalance(0);
          showToast("No business found. Create a business to get started.", "info");
        }
      } else {
        if (serverActiveId && typeof window !== "undefined") {
          setActiveBusinessIdState(serverActiveId);
          localStorage.setItem("dialyra_active_business_id", serverActiveId);
          if (waitForData) {
            await loadBusinessScopedData(syncCredits);
          } else {
            void loadBusinessScopedData(syncCredits);
          }
        }
        showToast(
          bizRes.reason?.message || "Failed to load businesses from server.",
          "error"
        );
      }
    } catch (err: any) {
      showToast(err?.message || "Failed to load workspace.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [loadBusinessScopedData, showToast]);

  const refreshCalls = useCallback(async (limit: number = 7) => {
    try {
      const res = await api.calls.list({ limit });
      setAllCalls(res.data || []);
      setCallsTotal(Number(res.total ?? (res.data || []).length));
    } catch {
      // ignore transient refresh failure
    }
  }, []);

  const pathname = usePathname();
  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (pathname === "/" || pathname.startsWith("/login") || pathname.startsWith("/register")) {
      hasLoadedRef.current = false;
      return;
    }
    if (!hasLoadedRef.current) {
      hasLoadedRef.current = true;
      refreshWorkspace();
    }
  }, [pathname, refreshWorkspace]);

  const rawActive =
    businesses.find((b) => b.id === activeBusinessId) ||
    businesses[0] ||
    EMPTY_BUSINESS;

  const activeBusiness: BusinessStore = {
    ...rawActive,
    cachedBalance: accountBalance || rawActive.cachedBalance || 0,
  };

  const calls = allCalls;
  const businessFlows = flows;
  const effectiveDefaultFlowId = defaultFlowIdFromSettings ?? activeBusiness.default_flow_id;
  const defaultFlow =
    businessFlows.find((f) => String(f.id) === String(effectiveDefaultFlowId)) ||
    businessFlows.find((f) => f.isDefault) ||
    null;
  const products = allProducts;

  const setActiveBusinessId = (id: string) => {
    setActiveBusinessIdState(id);
    if (typeof window !== "undefined") {
      localStorage.setItem("dialyra_active_business_id", id);
    }
    const found = businesses.find((b) => b.id === id);
    if (found) {
      showToast(`Switched active business to ${found.name}`, "success");
    }
    setAllCalls([]);
    setCallsTotal(0);
    setFlows([]);
    setAllProducts([]);
    setAudioAssets([]);
    void loadBusinessScopedData().catch((err: any) => {
      showToast(err?.message || "Failed to reload business data.", "error");
    });
  };

  const addProduct = async (item: Omit<ProductItem, "id" | "createdAt">) => {
    try {
      const created = await api.products.create({
        external_id: item.external_id,
        name: item.name,
        price: item.price,
        flow_id: item.flow_id ?? item.flowId,
      });
      setAllProducts((prev) => [created, ...prev]);
      showToast(`Added product "${item.name}"`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to add product.", "error");
      throw err;
    }
  };

  const updateProductFlow = async (
    id: string | number,
    flowId: string,
    flowName: string
  ) => {
    try {
      await api.products.updateFlow(id, flowId);
      setAllProducts((prev) =>
        prev.map((p) =>
          String(p.id) === String(id)
            ? { ...p, flowId, flowName, flow_id: flowId, flow_name: flowName }
            : p
        )
      );
      showToast(`Assigned flow "${flowName}" to product`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to update product flow.", "error");
    }
  };

  const updateProduct = async (updated: ProductItem) => {
    try {
      const saved = await api.products.update(updated.id, {
        external_id: updated.external_id,
        name: updated.name,
        price: updated.price,
        flow_id: updated.flow_id ?? updated.flowId,
      });
      setAllProducts((prev) =>
        prev.map((p) => (String(p.id) === String(updated.id) ? saved : p))
      );
      showToast(`Updated product "${updated.name}"`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to update product.", "error");
      throw err;
    }
  };

  const deleteProduct = async (id: string | number) => {
    try {
      await api.products.delete(id);
      setAllProducts((prev) => prev.filter((p) => String(p.id) !== String(id)));
      showToast("Product deleted successfully", "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete product.", "error");
    }
  };

  const importProducts = async (items: Omit<ProductItem, "id" | "createdAt">[]) => {
    try {
      await api.products.importCsv({ products: items as ProductItem[] });
      const refreshed = await api.products.list();
      setAllProducts(refreshed);
      showToast(`Imported ${items.length} products`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to import products.", "error");
    }
  };

  const addAudioAsset = (asset: Omit<AudioAsset, "id"> & { id?: string }) => {
    const item: AudioAsset = {
      ...asset,
      id: asset.id ? String(asset.id) : String(Date.now()),
    };
    setAudioAssets((prev) => [item, ...prev.filter((a) => a.id !== item.id)]);
    return item;
  };

  const deleteAudioAsset = async (id: string) => {
    try {
      await api.audio.delete(id);
      setAudioAssets((prev) => prev.filter((a) => a.id !== id));
      showToast("Audio asset deleted", "info");
    } catch (err: any) {
      showToast(err?.message || "Failed to delete audio asset.", "error");
    }
  };

  const retryCall = async (orderId: string) => {
    try {
      await api.calls.retry(orderId);
      setAllCalls((prev) =>
        prev.map((c) =>
          c.orderId === orderId
            ? { ...c, outcome: "RETRY_QUEUED", canRetry: false }
            : c
        )
      );
      showToast(`Instant redial queued for Order #${orderId}`, "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to retry call.", "error");
    }
  };

  const topUpBalance = (amount: number) => {
    setAccountBalance((prev) => prev + amount);
  };

  const updateBusinessSettings = async (updated: Partial<BusinessStore>) => {
    try {
      const saved = await api.settings.update(updated);
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === activeBusiness.id
            ? {
                ...b,
                ...saved,
                name: saved.business_name || (updated as any).business_name || updated.name || b.name,
                allowGlobalSipFallback:
                  saved.allow_global_sip_fallback ?? b.allowGlobalSipFallback,
                sipLoginPrefix: saved.sip_login_prefix ?? b.sipLoginPrefix,
              }
            : b
        )
      );
      showToast("Settings updated successfully", "success");
    } catch (err: any) {
      showToast(err?.message || "Failed to update settings.", "error");
      throw err;
    }
  };

  const regenerateWebhookCode = async (): Promise<string> => {
    try {
      const res = await api.settings.regenerateWebhookCode();
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === activeBusiness.id
            ? { ...b, business_code: res.business_code, webhook_url: res.webhook_url }
            : b
        )
      );
      showToast("Webhook code regenerated", "success");
      return res.business_code;
    } catch (err: any) {
      showToast(err?.message || "Failed to regenerate webhook code.", "error");
      return "";
    }
  };

  return (
    <BusinessContext.Provider
      value={{
        isLoading,
        currentUser,
        accountBalance,
        businesses: businesses.map((b) => ({ ...b, cachedBalance: accountBalance })),
        activeBusiness,
        setActiveBusinessId,
        refreshWorkspace,
        refreshCalls,
        calls,
        allCalls,
        callsTotal,
        retryCall,
        topUpBalance,
        showToast,
        flows,
        businessFlows,
        defaultFlow,
        products,
        allProducts,
        addProduct,
        updateProductFlow,
        updateProduct,
        deleteProduct,
        importProducts,
        audioAssets,
        addAudioAsset,
        deleteAudioAsset,
        updateBusinessSettings,
        regenerateWebhookCode,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) {
    throw new Error("useBusiness must be used within a BusinessProvider");
  }
  return ctx;
}
