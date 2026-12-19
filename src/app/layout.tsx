import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { BusinessProvider } from "@/context/BusinessContext";

export const metadata: Metadata = {
  title: {
    default: "Dialyra — Auto Order Confirmation & Stop Fake COD Orders",
    template: "%s | Dialyra",
  },
  description:
    "Use Dialyra to save manual call time and automate COD order confirmation. Instant AI voice calls verify buyers, stop fake orders before dispatch, and confirm real orders inside your system through 100% secure callbacks.",
  keywords: [
    "Dialyra",
    "auto order confirmation",
    "save manual call time",
    "COD order verification",
    "stop fake COD orders",
    "automated confirmation call",
    "WooCommerce order confirmation plugin",
    "custom API webhook callback",
    "e-commerce IVR verification",
    "reduce courier return losses",
    "Bangladesh e-commerce automation",
  ],
  openGraph: {
    title: "Dialyra — Auto Order Confirmation & Stop Fake COD Orders",
    description:
      "Stop calling every order manually. Let Dialyra call customers seconds after checkout, filter fake COD orders, and auto-confirm real orders in your system via 100% secure callbacks.",
    type: "website",
    siteName: "Dialyra",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Dialyra — Auto Order Confirmation & Stop Fake COD Orders",
    description:
      "Save hours of manual calling. Auto-verify COD orders by phone and sync confirmed statuses back to your store with 100% secure callbacks.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />

        {/* Zero-flash theme initialization script (defaults to light mode, supports ?theme=dark query param) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var params = new URLSearchParams(window.location.search);
                var theme = params.get('theme') || localStorage.getItem('dialyra_theme');
                if (theme === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="bg-surface font-body-md text-on-surface antialiased">
        <ThemeProvider>
          <ToastProvider>
            <BusinessProvider>{children}</BusinessProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
