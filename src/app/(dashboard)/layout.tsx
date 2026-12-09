"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useBusiness } from "@/context/BusinessContext";
import { useTheme } from "@/context/ThemeContext";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { api, getAccessToken, clearAuthTokens, getInFlightGetCount, subscribeInFlightGets } from "@/services/api";
import {
  LayoutDashboard,
  Building2,
  GitBranch,
  History,
  Network,
  Users,
  PhoneCall,
  Volume2,
  Settings,
  Menu,
  X,
  ChevronDown,
  Check,
  Zap,
  Sun,
  Moon,
  Bell,
  User,
  LogOut,
  Package,
  Clock,
  ShoppingBag,
} from "lucide-react";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Businesses", href: "/businesses", icon: Building2 },
  { name: "Flows", href: "/flows", icon: GitBranch },
  { name: "Products", href: "/products", icon: Package },
  { name: "Orders", href: "/orders", icon: ShoppingBag },
  { name: "Call queue", href: "/queue", icon: Clock },
  { name: "Call History", href: "/call-history", icon: History },
  { name: "Departments", href: "/departments", icon: Network },
  { name: "Agents & Extensions", href: "/agents", icon: Users },
  { name: "Audio", href: "/audio", icon: Volume2 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isLoading: workspaceLoading,
    businesses,
    activeBusiness,
    setActiveBusinessId,
    showToast,
    currentUser,
    refreshWorkspace,
  } = useBusiness();
  const { theme, toggleTheme } = useTheme();
  const [authChecked, setAuthChecked] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [navSettleReady, setNavSettleReady] = useState(false);
  const [inFlightGets, setInFlightGets] = useState<number>(() => getInFlightGetCount());
  const pendingHrefRef = useRef<string | null>(null);
  const [storeDropdownOpen, setStoreDropdownOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncCooldown, setSyncCooldown] = useState(0);
  const [systemOnline, setSystemOnline] = useState<boolean>(true);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; desc: string; time: string; type: string; read: boolean }>
  >([]);
  const [notifModalOpen, setNotifModalOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const activeItem = NAV_ITEMS.find((item) => pathname.startsWith(item.href));
    const pageTitle = pathname.startsWith("/flows/builder")
      ? "Flow Builder"
      : pathname.startsWith("/test-tools")
      ? "Test Tools"
      : activeItem?.name;
    document.title = pageTitle ? `${pageTitle} | Dialyra` : "Dialyra";
  }, [pathname]);

  useEffect(() => {
    setInFlightGets(getInFlightGetCount());
    return subscribeInFlightGets(setInFlightGets);
  }, []);

  useEffect(() => {
    if (!isNavigating) {
      setNavSettleReady(false);
      return;
    }

    const safetyTimer = setTimeout(() => {
      pendingHrefRef.current = null;
      setIsNavigating(false);
      setNavSettleReady(false);
    }, 1500);

    // Wait until Next.js has actually switched pathname to the clicked route
    const target = pendingHrefRef.current;
    if (target && pathname !== target && !pathname.startsWith(`${target}/`)) {
      return () => clearTimeout(safetyTimer);
    }

    const settleTimer = setTimeout(() => {
      setNavSettleReady(true);
    }, 50);

    return () => {
      clearTimeout(settleTimer);
      clearTimeout(safetyTimer);
    };
  }, [pathname, isNavigating]);

  useEffect(() => {
    if (isNavigating && navSettleReady && !workspaceLoading) {
      pendingHrefRef.current = null;
      setIsNavigating(false);
      setNavSettleReady(false);
    }
  }, [isNavigating, navSettleReady, workspaceLoading]);

  const handleNavClick = (href: string) => {
    if (href !== pathname) {
      pendingHrefRef.current = href;
      setNavSettleReady(false);
      setIsNavigating(true);
    }
  };

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      try {
        await api.auth.me();
        if (active) setAuthChecked(true);
      } catch (err: any) {
        const msg = String(err?.message || "").toLowerCase();
        const isAuthFail = msg.includes("401") || msg.includes("unauthorized") || msg.includes("token") || msg.includes("session");
        if (!isAuthFail) {
          if (active) setAuthChecked(true);
          return;
        }
        clearAuthTokens();
        await api.auth.logout().catch(() => {});
        if (active) router.replace("/login");
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!authChecked) return;
    let active = true;
    const checkHealth = () => {
      api.sipTrunks
        .health()
        .then(() => {
          if (active) setSystemOnline(true);
        })
        .catch(() => {
          if (active) setSystemOnline(false);
        });
    };
    checkHealth();
    const timer = setInterval(checkHealth, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-popover]")) {
        setStoreDropdownOpen(false);
        setNotifModalOpen(false);
        setProfileModalOpen(false);
      }
    };
    const handleBlur = () => {
      setStoreDropdownOpen(false);
      setNotifModalOpen(false);
      setProfileModalOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setStoreDropdownOpen(false);
        setNotifModalOpen(false);
        setProfileModalOpen(false);
        setMobileDrawerOpen(false);
      }
    };
    window.addEventListener("click", handleOutsideClick);
    window.addEventListener("blur", handleBlur);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("click", handleOutsideClick);
      window.removeEventListener("blur", handleBlur);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest(".bento-card") as HTMLElement | null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", handlePointerMove);
    return () => document.removeEventListener("pointermove", handlePointerMove);
  }, []);

  useEffect(() => {
    if (syncCooldown <= 0) return;
    const timer = setTimeout(() => setSyncCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(timer);
  }, [syncCooldown]);

  const handleSync = async () => {
    if (syncing || syncCooldown > 0) return;
    setSyncing(true);
    setSyncCooldown(10);
    try {
      await refreshWorkspace(true, true);
      router.refresh();
      showToast("Workspace synchronized with Main Engine", "success");
    } catch (err: any) {
      showToast(err?.message || "Sync failed", "error");
    } finally {
      setSyncing(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-surface dark:bg-[#09090b] flex items-center justify-center">
        <div
          className="w-10 h-10 rounded-full border-2 border-[#9a55ff] border-t-transparent animate-spin"
          role="status"
          aria-label="Authenticating"
        />
      </div>
    );
  }

  const displayName = currentUser?.full_name || currentUser?.name || "Account";
  const displayRole = currentUser?.role || "Owner";
  const displayEmail = currentUser?.email || "";

  return (
    <div className="min-h-screen bg-surface dark:bg-[#09090b] font-body-md text-on-surface antialiased flex flex-col relative overflow-x-clip">
      {/* Light mode workspace background geometry (kept clean in dark mode) */}
      <div
        className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center bg-no-repeat opacity-60 dark:opacity-0"
        style={{ backgroundImage: `url('/images/trizync-bg.png')`, backgroundAttachment: "fixed" }}
      />

      {/* 1. Desktop Fixed Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-[280px] bg-white dark:bg-[#121215] text-on-surface z-50 hidden lg:flex flex-col justify-between border-r border-outline-variant/30 dark:border-zinc-800/80 shadow-sm">
        <div className="flex flex-col">
          <div className="px-6 pt-6 pb-6 border-b border-outline-variant/20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#da8cff] to-[#9a55ff] flex items-center justify-center text-white font-black text-xl shadow-md shadow-purple-500/30">
                D
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black tracking-tight text-on-surface leading-none">
                  Dialyra
                </span>
                <span className="text-xs text-[#9a55ff] font-semibold mt-0.5">
                  Management
                </span>
              </div>
            </div>
          </div>

          <nav className="flex flex-col gap-1.5 px-3 py-4">
            {NAV_ITEMS.map((item) => {
              const IconComp = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => handleNavClick(item.href)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold ${
                    isActive
                      ? "btn-gradient-primary text-white shadow-md shadow-purple-500/25 font-bold"
                      : "text-on-surface-variant hover:text-[#9a55ff] hover:bg-surface-container-low"
                  }`}
                >
                  <IconComp
                    size={19}
                    className={`shrink-0 ${isActive ? "text-white" : "text-on-surface-variant/80"}`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 pb-6 border-t border-outline-variant/20">
          <button
            onClick={() => setLogoutModalOpen(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/25 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer shadow-2xs"
            type="button"
          >
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* 2. Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
          />
          <div className="relative w-72 max-w-xs bg-white dark:bg-[#121215] text-on-surface z-10 flex flex-col justify-between shadow-2xl h-full border-r border-outline-variant/30 dark:border-zinc-800/80">
            <div className="flex flex-col">
              <div className="p-5 flex items-center justify-between border-b border-outline-variant/20">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#da8cff] to-[#9a55ff] flex items-center justify-center text-white font-black text-lg shadow-md shadow-purple-500/30">
                    D
                  </div>
                  <div>
                    <span className="text-xl font-bold text-on-surface block leading-tight">
                      Dialyra
                    </span>
                    <span className="text-xs text-[#9a55ff] font-semibold block mt-0.5">
                      Management
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition cursor-pointer"
                  aria-label="Close menu"
                  type="button"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="flex flex-col gap-1 p-3">
                {NAV_ITEMS.map((item) => {
                  const IconComp = item.icon;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(item.href));

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        handleNavClick(item.href);
                      }}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold ${
                        isActive
                          ? "btn-gradient-primary text-white shadow-md font-bold"
                          : "text-on-surface-variant hover:text-[#9a55ff] hover:bg-surface-container-low"
                      }`}
                    >
                      <IconComp size={19} className="shrink-0" />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="p-4 border-t border-outline-variant/20">
              <button
                onClick={() => {
                  setMobileDrawerOpen(false);
                  setLogoutModalOpen(true);
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center justify-center gap-2 hover:bg-rose-500/20 transition cursor-pointer"
                type="button"
              >
                <LogOut size={16} />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Main Workspace with Fixed Header */}
      <div className="w-full pl-0 lg:pl-[280px] flex flex-col min-h-screen relative z-10 min-w-0 max-w-full">
        <header className="fixed top-0 left-0 lg:left-[280px] right-0 h-16 sm:h-20 bg-surface-container-lowest/90 backdrop-blur-xl z-40 flex items-center justify-between px-4 sm:px-8 shadow-xs border-b border-outline-variant/30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-1.5 sm:p-2 rounded-xl text-on-surface hover:bg-surface-container transition-colors shrink-0 cursor-pointer"
              aria-label="Open navigation menu"
              type="button"
            >
              <Menu size={20} />
            </button>

            <div className="relative min-w-0" data-popover>
              <button
                onClick={() => setStoreDropdownOpen(!storeDropdownOpen)}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-surface-container-low text-on-surface text-xs sm:text-sm font-semibold hover:bg-surface-container transition-all border border-outline-variant/30 max-w-[135px] xs:max-w-[180px] sm:max-w-none shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
                type="button"
              >
                <Building2 size={15} className="text-[#9a55ff] shrink-0" />
                <span className="text-on-surface-variant font-normal hidden md:inline">
                  Active Business:
                </span>
                <span className="font-bold truncate">{activeBusiness.name}</span>
                <ChevronDown size={14} className="text-on-surface-variant shrink-0" />
              </button>

              {storeDropdownOpen && (
                <div className="absolute left-0 mt-2 w-64 bg-surface-container-lowest rounded-2xl shadow-xl border border-outline-variant/30 p-2 z-50">
                  <div className="text-xs font-semibold text-on-surface-variant px-3 py-1.5">
                    Connected businesses
                  </div>
                  {businesses
                    .filter((biz: any) => String(biz?.status || "active").toLowerCase() === "active" && !biz?.deleted_at)
                    .map((biz) => (
                    <button
                      key={biz.id}
                      onClick={() => {
                        setActiveBusinessId(biz.id);
                        setStoreDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between transition cursor-pointer ${
                        biz.id === activeBusiness.id
                          ? "btn-gradient-primary text-white"
                          : "text-on-surface hover:bg-surface-container-low"
                      }`}
                      type="button"
                    >
                      <span className="truncate">{biz.name}</span>
                      {biz.id === activeBusiness.id && <Check size={16} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Kept: Top bar dot and Online */}
            <div
              className="hidden sm:inline-flex items-center gap-2 px-2 text-xs font-semibold text-on-surface"
              title={systemOnline ? "Online" : "Offline"}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  systemOnline ? "bg-emerald-500" : "bg-rose-500"
                }`}
                aria-hidden="true"
              />
              <span>{systemOnline ? "Online" : "Offline"}</span>
            </div>

            <button
              onClick={handleSync}
              disabled={syncing || syncCooldown > 0}
              className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 rounded-xl bg-surface-container-lowest text-on-surface text-xs sm:text-sm font-semibold hover:bg-surface-container-low transition-all shadow-xs hover:shadow border border-outline-variant/30 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              type="button"
              aria-label="Sync channels"
            >
              <Zap
                size={16}
                className={`text-[#9a55ff] shrink-0 ${syncing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">
                {syncing ? "Syncing..." : syncCooldown > 0 ? `Sync (${syncCooldown}s)` : "Sync"}
              </span>
            </button>

            <button
              onClick={toggleTheme}
              className="p-2 sm:p-2.5 rounded-xl bg-surface-container-low text-on-surface hover:bg-surface-container transition-all flex items-center justify-center border border-outline-variant/30 shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
              type="button"
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === "dark" ? (
                <Sun size={17} className="text-amber-400" />
              ) : (
                <Moon size={17} className="text-purple-600" />
              )}
            </button>

            {/* Kept: Current clean Notification design */}
            <div className="relative" data-popover>
              <button
                onClick={() => setNotifModalOpen(!notifModalOpen)}
                className="relative p-2 sm:p-2.5 rounded-xl bg-surface-container-low text-on-surface hover:bg-surface-container transition-all flex items-center justify-center border border-outline-variant/30 shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer"
                type="button"
                aria-label="Notifications"
                aria-expanded={notifModalOpen}
              >
                <Bell size={17} />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
                )}
              </button>

              {notifModalOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#121215] rounded-xl shadow-stitch-card p-4 z-50 space-y-3 border border-outline-variant/30 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm text-on-surface">
                      Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                    </h4>
                    {notifications.length > 0 && unreadCount > 0 && (
                      <button
                        onClick={() => setNotifications(notifications.map((n) => ({ ...n, read: true })))}
                        className="text-xs text-[#9a55ff] hover:underline font-medium cursor-pointer"
                        type="button"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-xs text-on-surface-variant">
                        No notifications
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 flex items-start gap-2.5 rounded-lg border ${
                            !n.read
                              ? "bg-surface-container dark:bg-zinc-900 border-outline-variant/20 dark:border-zinc-800"
                              : "bg-surface-container-low dark:bg-[#18181b]/60 border-transparent"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              n.type === "success"
                                ? "bg-emerald-500"
                                : n.type === "warning"
                                ? "bg-amber-500"
                                : "bg-[#9a55ff]"
                            }`}
                            aria-hidden="true"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-on-surface">{n.title}</p>
                            <p className="text-xs text-on-surface-variant truncate">{n.desc}</p>
                            <span className="text-xs text-on-surface-variant tabular-nums mt-0.5 block">
                              {n.time}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {notifications.length > 0 && (
                    <div className="pt-1 flex justify-between items-center text-xs">
                      <button
                        onClick={() => setNotifications([])}
                        className="text-on-surface-variant hover:text-rose-500 font-medium cursor-pointer"
                        type="button"
                      >
                        Clear all
                      </button>
                      <button
                        onClick={() => setNotifModalOpen(false)}
                        className="text-[#9a55ff] font-semibold hover:underline cursor-pointer"
                        type="button"
                      >
                        Close
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="relative" data-popover>
              <button
                onClick={() => setProfileModalOpen(!profileModalOpen)}
                className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant/30 shadow-2xs hover:shadow transition-all cursor-pointer"
                type="button"
                aria-label="Account Menu"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#da8cff] to-[#9a55ff] flex items-center justify-center text-white font-bold shadow-xs">
                  <User size={15} />
                </div>
                <div className="hidden md:flex flex-col text-left">
                  <span className="text-xs font-bold text-on-surface leading-tight">{displayName}</span>
                  <span className="text-[11px] text-on-surface-variant font-medium leading-tight capitalize">{displayRole}</span>
                </div>
                <ChevronDown size={14} className="text-on-surface-variant hidden md:block" />
              </button>

              {profileModalOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant/30 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="flex items-center gap-3 pb-3 border-b border-outline-variant/20">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#da8cff] to-[#9a55ff] flex items-center justify-center text-white font-bold shadow-xs shrink-0">
                      <User size={18} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-on-surface truncate">{displayName}</div>
                      <div className="text-xs text-on-surface-variant truncate capitalize">{displayRole}</div>
                      {displayEmail && (
                        <div className="text-[11px] text-on-surface-variant/70 truncate font-mono">{displayEmail}</div>
                      )}
                    </div>
                  </div>

                  <div className="py-2.5 space-y-1 text-xs font-semibold">
                    <div className="px-2 py-1 text-on-surface-variant font-medium">
                      Active: <strong className="text-on-surface">{activeBusiness.name}</strong>
                    </div>
                    <Link
                      href="/settings"
                      onClick={() => setProfileModalOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-on-surface hover:bg-surface-container-low transition"
                    >
                      <Settings size={15} className="text-[#9a55ff]" />
                      <span>Settings</span>
                    </Link>
                    <Link
                      href="/businesses"
                      onClick={() => setProfileModalOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-on-surface hover:bg-surface-container-low transition"
                    >
                      <Building2 size={15} className="text-[#9a55ff]" />
                      <span>Switch Business</span>
                    </Link>
                  </div>

                  <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setProfileModalOpen(false);
                        setLogoutModalOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                      type="button"
                    >
                      <LogOut size={14} />
                      <span>Log Out</span>
                    </button>
                    <button
                      onClick={() => setProfileModalOpen(false)}
                      className="text-xs text-on-surface-variant hover:text-on-surface font-semibold px-2 py-1 cursor-pointer"
                      type="button"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="w-full min-w-0 max-w-full pt-20 px-4 sm:px-8 bg-transparent min-h-screen overflow-x-clip relative">
          {/* Slim top progress bar for route navigation & background workspace loading */}
          <div
            className={`fixed top-16 left-0 lg:left-[280px] right-0 h-0.5 z-40 overflow-hidden transition-opacity duration-150 pointer-events-none ${
              workspaceLoading || isNavigating ? "opacity-100" : "opacity-0"
            }`}
            aria-hidden={!(workspaceLoading || isNavigating)}
          >
            <div className="h-full w-1/2 bg-gradient-to-r from-[#9a55ff] via-[#da8cff] to-[#9a55ff] animate-pulse rounded-full" />
          </div>

          {/* Blocking overlay only during explicit full-root Sync */}
          <div
            className={`fixed inset-0 lg:left-[280px] top-16 bg-surface/60 dark:bg-[#09090b]/60 backdrop-blur-[1px] z-30 flex items-center justify-center transition-opacity duration-150 ${
              syncing ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
            aria-hidden={!syncing}
          >
            <div
              className="w-10 h-10 rounded-full border-2 border-[#9a55ff] border-t-transparent animate-spin"
              role="status"
              aria-label="Syncing workspace"
            />
          </div>

          <div
            className={`w-full max-w-full py-6 min-w-0 transition-opacity duration-150 ${
              syncing
                ? "opacity-40 pointer-events-none select-none"
                : isNavigating
                ? "opacity-75"
                : "opacity-100"
            }`}
          >
            {children}
          </div>
        </main>
      </div>

      <ConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={async () => {
          setLogoutModalOpen(false);
          await api.auth.logout();
          showToast("Signed out of console", "info");
          router.replace("/login");
        }}
        title="Log Out"
        description="You will need to sign in again to access call controls."
        confirmText="Log Out"
        variant="danger"
        icon="logout"
      />
    </div>
  );
}
