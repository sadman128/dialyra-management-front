"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DollarSign, ShieldAlert, PhoneCall, ArrowRight } from "lucide-react";

export function RoiCalculator() {
  const [monthlyOrders, setMonthlyOrders] = useState<number>(3500);

  const fakeOrdersIntercepted = Math.round(monthlyOrders * 0.18);
  const deliveryFeesSaved = fakeOrdersIntercepted * 130;
  const dialyraCost = Math.round(monthlyOrders * 1.2);
  const netMonthlyProfit = deliveryFeesSaved - dialyraCost;
  const roiMultiplier = (deliveryFeesSaved / dialyraCost).toFixed(1);

  return (
    <section id="roi-calculator" className="py-20 sm:py-24 relative scroll-mt-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#c88a08]">
            — Savings Calculator
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#2d0b4e] tracking-tight">
            See How Much Return Delivery{" "}
            <span className="bg-gradient-to-r from-[#d97706] via-[#f0a60a] to-[#eab308] bg-clip-text text-transparent">
              You Save Every Month
            </span>
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Slide to your monthly Cash on Delivery volume to compare courier return losses against automated verification.
          </p>
        </div>

        <div className="rounded-3xl bg-white/95 border border-slate-200/90 p-6 sm:p-10 shadow-xl shadow-purple-500/5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label htmlFor="order-slider" className="text-sm font-semibold text-[#2d0b4e]">
                    Monthly COD Orders
                  </label>
                  <span className="text-xl font-bold text-[#411264] bg-purple-500/10 px-3.5 py-1 rounded-xl border border-purple-500/20 tabular-nums">
                    {monthlyOrders.toLocaleString()} / mo
                  </span>
                </div>
                <input
                  id="order-slider"
                  type="range"
                  min={500}
                  max={25000}
                  step={250}
                  value={monthlyOrders}
                  onChange={(e) => setMonthlyOrders(Number(e.target.value))}
                  className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#f0a60a]"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1.5 tabular-nums">
                  <span>500 orders</span>
                  <span>10,000 orders</span>
                  <span>25,000 orders</span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-600 font-medium flex items-center gap-2">
                    <ShieldAlert size={15} className="text-rose-500" />
                    <span>Assumed fake / regret order rate</span>
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">18.0%</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-600 font-medium flex items-center gap-2">
                    <DollarSign size={15} className="text-[#f0a60a]" />
                    <span>Courier loss per returned parcel</span>
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">৳ 130.00</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#fdfbfe] border border-slate-200/80 flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-slate-600 font-medium flex items-center gap-2">
                    <PhoneCall size={15} className="text-[#9a55ff]" />
                    <span>Estimated verification call cost</span>
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">৳ 1.20 / call</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-gradient-primary rounded-3xl p-6 sm:p-8 text-[#22063b] shadow-xl flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#2d0b4e]/85">
                    Estimated net monthly savings
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-gradient-warning text-[#22063b] font-bold text-xs tabular-nums">
                    {roiMultiplier}x Return
                  </span>
                </div>

                <div>
                  <div className="text-3xl sm:text-4xl font-bold text-[#22063b] tabular-nums">
                    ৳ {netMonthlyProfit.toLocaleString()}{" "}
                    <span className="text-base font-semibold text-[#2d0b4e]/85">BDT</span>
                  </div>
                  <p className="text-xs font-medium text-[#2d0b4e]/85 mt-1">
                    Courier fees kept in your business instead of lost on failed deliveries.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#22063b]/15">
                  <div className="p-3.5 rounded-2xl bg-white/40 border border-white/40">
                    <span className="text-xs font-medium text-[#2d0b4e]/80 block">
                      Returns stopped
                    </span>
                    <span className="text-xl font-bold text-[#22063b] mt-0.5 block tabular-nums">
                      {fakeOrdersIntercepted.toLocaleString()}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/40 border border-white/40">
                    <span className="text-xs font-medium text-[#2d0b4e]/80 block">
                      Delivery fees saved
                    </span>
                    <span className="text-xl font-bold text-[#22063b] mt-0.5 block tabular-nums">
                      ৳ {deliveryFeesSaved.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#22063b]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#2d0b4e]/85 tabular-nums">
                  Est. call spend: ৳ {dialyraCost.toLocaleString()}/mo
                </span>
                <Link
                  href="/login"
                  className="px-5 py-2.5 rounded-full btn-gradient-warning text-[#22063b] text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <span>Open Console</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
