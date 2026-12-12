import type { Metadata } from "next";
import Script from "next/script";
import { Noto_Sans_JP } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import "./evangelion.css";
import "./site-nav.css";

// Japanese glyphs. Google serves CJK as unicode-range slices, so only the characters a page uses download;
// nothing is preloaded because most pages show only a few Japanese characters.
const notoSansJP = Noto_Sans_JP({ weight: "variable", display: "swap", preload: false, variable: "--font-noto-sans-jp" });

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
    <html lang="en" className={`dark scroll-smooth ${notoSansJP.variable}`} data-eva-theme="original" data-eva-fx="off" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <div className="min-h-screen w-full">
          {children}
        </div>
        <Analytics />
        <SpeedInsights />
        <Script src="/evangelion-controls.js" type="module" strategy="afterInteractive" />
      </body>
    </html>
  );
}
