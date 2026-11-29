"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  q: string;
  a: string;
}

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs: FaqItem[] = [
    {
      q: "How do I connect my store to Dialyra Management?",
      a: "In Settings → Event Webhooks, pick your store platform (WooCommerce, Shopify, or Custom), enter your platform version if applicable, and copy the generated webhook URL into your store. You can also paste your store Callback URL so Dialyra notifies your store as soon as a customer confirms or cancels.",
    },
    {
      q: "What happens when a customer places a Cash on Delivery order?",
      a: "Seconds after checkout, Dialyra places a normal phone call to the customer. They hear your greeting in Bengali or English and press a keypad digit — for example, Key 1 to confirm the order, Key 2 to cancel, or Key 3 to speak with a live agent.",
    },
    {
      q: "Can different products use different call scripts or flows?",
      a: "Yes. In the Products page, each product has its own External ID and an Assigned Flow dropdown. You can map high-value or fragile items to a custom confirmation flow while everything else uses your default flow.",
    },
    {
      q: "What happens if the customer doesn't answer or the line is busy?",
      a: "Unanswered or busy calls are placed in the Call Queue and retried automatically based on your retry settings in Call settings. Calls only go out during the active days and time windows you set in the Schedule tab.",
    },
    {
      q: "Can customers talk to a real person or call our number back?",
      a: "Yes. You can route keypad transfers (such as Key 3) to a Department or Agent Extension, and you can enable Inbound calling in Settings so customers who call back are routed to an assigned flow automatically.",
    },
    {
      q: "How do multiple stores and billing work?",
      a: "You can manage multiple stores from the Businesses page under one account. All businesses share one Account Balance (in BDT), and every call's duration, outcome, keypad press, and cost are logged in Call History.",
    },
  ];

  return (
    <section id="faq" className="py-20 sm:py-24 bg-white/80 border-t border-slate-200/70 scroll-mt-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#c88a08]">
            — Questions &amp; Answers
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#2d0b4e] tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            Clear answers on how Dialyra Management connects to your store, places calls, and manages retries.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className="rounded-2xl border border-slate-200/80 overflow-hidden bg-white shadow-2xs transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-semibold text-[#2d0b4e] hover:text-[#411264] transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base">{faq.q}</span>
                  <div
                    className={`p-1.5 rounded-lg bg-[#fdfbfe] border border-slate-200 text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#9a55ff] border-[#9a55ff]/40" : ""
                    }`}
                  >
                    <ChevronDown size={16} />
                  </div>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-2 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
