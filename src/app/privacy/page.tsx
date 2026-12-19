import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Dialyra Management collects, processes, protects, and deletes order and customer data used for automated COD order verification calls.",
};

const SECTIONS = [
  {
    title: "1. Information We Process",
    body: "When you connect a store to Dialyra Management (via our WooCommerce plugin or Custom API), we process only the data needed to place confirmation calls and return status updates: order ID, order status, customer name, customer phone number, delivery address, order items, order total, call status, keypad (DTMF) response, attempt counts, and callback delivery logs.",
  },
  {
    title: "2. How We Use Data",
    body: "We use this information strictly to provide the Dialyra service: normalizing phone numbers, checking Do Not Call (DNC) lists, routing calls to the configured IVR flow, retrying unanswered calls inside your calling hours, displaying dashboard metrics, and delivering authenticated callback updates back to your store.",
  },
  {
    title: "3. No Selling of Customer Data",
    body: "Dialyra does not sell, rent, or trade your store data or your customers' phone numbers and personal information to third parties for advertising or marketing purposes.",
  },
  {
    title: "4. Security & Access Control",
    body: "We protect account access with authenticated sessions and multi-tenant workspace isolation. Outgoing callbacks include your configured X-Dialyra-Callback-Token header so your server can verify request authenticity. Merchants are responsible for keeping their webhook URLs, API credentials, and callback tokens confidential and validating incoming callbacks on their own servers.",
  },
  {
    title: "5. Third-Party Infrastructure",
    body: "To place automated phone calls, phone numbers and call routing metadata pass through underlying telephony/SIP carrier infrastructure. We are not responsible for the independent privacy practices of external telecom networks, third-party hosting providers, or merchant-operated callback endpoints.",
  },
  {
    title: "6. Data Retention & Deletion",
    body: "Order and call log records are retained as long as needed to operate your workspace, generate reporting, resolve disputes, or comply with applicable law. Workspace owners may request deletion of their store data or account records by contacting Dialyra support.",
  },
  {
    title: "7. Policy Updates",
    body: "We may update this Privacy Policy from time to time as Dialyra evolves. Continued use of the platform after updates constitutes acceptance of the revised policy.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#fdfcfe] text-slate-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div className="space-y-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#411264] hover:underline"
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#411264] via-[#5b1d8a] to-[#340d52] text-[#ffd500] flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#2d0b4e] tracking-tight">
                Privacy Policy
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Dialyra Management · Last updated: December 2026
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-6 sm:p-10 space-y-7">
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            This Privacy Policy explains how Dialyra Management (&ldquo;Dialyra&rdquo;, operated by TriZync Solution) handles store and customer data when you use our automated order confirmation and webhook platform.
          </p>

          <div className="space-y-6">
            {SECTIONS.map((section) => (
              <section key={section.title} className="space-y-2">
                <h2 className="text-base sm:text-lg font-bold text-[#2d0b4e]">
                  {section.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 px-1">
          <span>© 2026 Dialyra Management · TriZync Solution</span>
          <div className="flex items-center gap-5">
            <Link href="/terms" className="font-semibold text-[#411264] hover:underline">
              Terms of Service
            </Link>
            <Link href="/login" className="font-semibold text-[#411264] hover:underline">
              Open Console
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
