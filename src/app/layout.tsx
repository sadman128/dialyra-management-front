import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { BusinessProvider } from "@/context/BusinessContext";

export const metadata: Metadata = {
  title: {
    default: "Dialyra",
    template: "%s | Dialyra",
  },
  description: "Manage automated order calls, IVR menus, agents, extensions, and webhooks.",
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
