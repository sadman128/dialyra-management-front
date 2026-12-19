import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service, acceptable use rules, best-effort calling disclaimers, and liability limits for Dialyra Management.",
};

const SECTIONS = [
  {
    title: "1. Service Description & Availability",
    body: "Dialyra Management provides automated outbound order-verification calling, agent extension routing, and webhook integration tools designed to support your order workflow. Calls and callbacks are delivered on a reasonable best-effort basis using third-party telecommunications infrastructure. Because call connection, answer rates, and delivery timing depend on external factors—such as telecom carriers, SIP trunks, mobile network coverage, recipient availability, device status, spam filters, calling-hour schedules, and your store configuration—specific outcomes or uninterrupted delivery cannot be guaranteed.",
  },
  {
    title: "2. Customer Consent & Compliance",
    body: "You are solely responsible for ensuring that you have lawful permission and any required customer consent to contact every phone number submitted to Dialyra. You must comply with all applicable telecommunications, privacy, consumer-protection, and Do Not Call (DNC) regulations in your jurisdiction, including honoring customer opt-outs.",
  },
  {
    title: "3. Acceptable Use",
    body: "You may not use Dialyra for unsolicited spam calling, harassment, fraud, phishing, illegal promotions, or any activity that violates telecom carrier policies. We reserve the right to suspend or terminate accounts that generate abuse complaints, violate applicable laws, or endanger platform stability.",
  },
  {
    title: "4. Store Integrations & Callback Endpoints",
    body: "Merchants are responsible for maintaining the availability, security, and correctness of their own storefront, webhook handlers, and callback endpoints. Dialyra is not responsible for failed order updates, duplicate actions, or echo loops caused by misconfigured merchant integrations, expired SSL certificates, firewall rules, or server downtime on your side.",
  },
  {
    title: "5. Roadmap & Features Under Development",
    body: "Any features labeled as \"under process\", \"preview\", or \"coming soon\" (such as additional platform connectors, visual schema mapping, or future SDK packages) are informational roadmap notes and are not binding commitments or guaranteed delivery dates.",
  },
  {
    title: "6. Limitation of Liability",
    body: "To the maximum extent permitted by applicable law, Dialyra Management and TriZync Solution shall not be liable for any indirect, incidental, special, consequential, or punitive damages — including lost profits, courier return losses, undelivered calls, delayed callbacks, or business interruption — arising out of or related to your use of the service.",
  },
  {
    title: "7. Changes & Termination",
    body: "We may modify, pause, or discontinue parts of the service or update these Terms at any time. Continued use of Dialyra after updated Terms are posted constitutes acceptance of those changes.",
  },
];

export default function TermsPage() {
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
              <FileText size={20} />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#2d0b4e] tracking-tight">
                Terms of Service
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Dialyra Management · Last updated: December 2026
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-6 sm:p-10 space-y-7">
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            By accessing or using Dialyra Management (operated by TriZync Solution), you agree to these Terms of Service. Please read them carefully before enabling automated calling for your store.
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
            <Link href="/privacy" className="font-semibold text-[#411264] hover:underline">
              Privacy Policy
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
