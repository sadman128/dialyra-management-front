"use client";

import React, { useEffect } from "react";
import { ToastItem } from "@/context/ToastContext";

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  return (
    <aside
      aria-label="Notifications"
      className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 w-[400px] max-w-[calc(100vw-32px)] pointer-events-none"
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={() => onDismiss(item.id)} />
      ))}
    </aside>
  );
}

export function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: () => void;
}) {
  const duration = item.duration ?? 4000;

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  const typeConfig = {
    success: {
      icon: (
        <svg className="w-5 h-5 fill-emerald-500 shrink-0" viewBox="0 0 24 24">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l3.74-5.25Z"
          />
        </svg>
      ),
      titleColor: "text-emerald-600 dark:text-emerald-400",
      accentBg: "bg-emerald-500",
      defaultTitle: "Success",
    },
    error: {
      icon: (
        <svg className="w-5 h-5 fill-rose-500 shrink-0" viewBox="0 0 24 24">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm-1.72 6.97a.75.75 0 1 0-1.06 1.06L10.94 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06L12 13.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L13.06 12l1.72-1.72a.75.75 0 1 0-1.06-1.06L12 10.94l-1.72-1.72Z"
          />
        </svg>
      ),
      titleColor: "text-rose-600 dark:text-rose-400",
      accentBg: "bg-rose-500",
      defaultTitle: "Error",
    },
    info: {
      icon: (
        <svg className="w-5 h-5 fill-[#9a55ff] shrink-0" viewBox="0 0 24 24">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25ZM12 8.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0-3a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"
          />
        </svg>
      ),
      titleColor: "text-[#9a55ff] dark:text-[#c084fc]",
      accentBg: "bg-[#9a55ff]",
      defaultTitle: "Notice",
    },
    warning: {
      icon: (
        <svg className="w-5 h-5 fill-[#f0a60a] shrink-0" viewBox="0 0 24 24">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M9.448 3.522a2.95 2.95 0 0 1 5.104 0l7.306 13.063c1.108 1.98-.323 4.415-2.552 4.415H4.694c-2.23 0-3.66-2.435-2.552-4.415L9.448 3.522ZM12 8.25a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0V9a.75.75 0 0 1 .75-.75Zm0 8.25a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          />
        </svg>
      ),
      titleColor: "text-[#d97706] dark:text-[#f0a60a]",
      accentBg: "bg-[#f0a60a]",
      defaultTitle: "Warning",
    },
  }[item.type];

  const titleText = item.title || typeConfig.defaultTitle;
  const messageText = item.message;

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={onDismiss}
      className="pointer-events-auto relative overflow-hidden rounded-lg shadow-xl shadow-black/20 dark:shadow-black/50 transition-all duration-200 transform translate-y-0
        w-[400px] max-w-[calc(100vw-32px)] min-h-[82px] bg-white text-slate-800 border border-slate-200/90
        dark:bg-[#1e2638] dark:text-zinc-100 dark:border-slate-700/60
        px-5 py-4 flex flex-col justify-center cursor-pointer select-none"
    >
      {/* Left Inset Accent Strip */}
      <div
        className={`absolute top-2.5 bottom-2.5 left-0 w-1.5 rounded-r-full ${typeConfig.accentBg}`}
        aria-hidden="true"
      />

      {/* Content: Solid Icon + Title / Description Column */}
      <div className="flex items-start gap-3 pl-1.5">
        <span className="shrink-0 mt-0.5 flex items-center justify-center">
          {typeConfig.icon}
        </span>
        <div className="flex-1 min-w-0 pr-1">
          <h4 className={`text-[14px] font-semibold leading-tight ${typeConfig.titleColor}`}>
            {titleText}
          </h4>
          {messageText && (
            <p className="text-[13px] text-slate-500 dark:text-slate-300 leading-snug font-normal mt-1.5">
              {messageText}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
