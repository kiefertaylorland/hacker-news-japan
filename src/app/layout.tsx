import type { Metadata } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import "./materia/materia.css";
import "./materia/site.css";
import "./site-nav.css";

export const metadata: Metadata = {
  title: "Hacker News Japan",
  description: "Browse, search, and filter Hacker News stories about Japan",
  icons: {
    icon: "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🇯🇵</text></svg>",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth" data-theme="materia">
      <body className="font-sans antialiased">
        <div className="min-h-screen w-full">
          {children}
        </div>
        <Analytics />
        <SpeedInsights />
        <Script src="/materia/materia-controls.js" type="module" strategy="afterInteractive" />
      </body>
    </html>
  );
}
