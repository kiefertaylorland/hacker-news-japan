import type { ReactNode } from "react";
import Link from "next/link";
import { NetworkStatus } from "./NetworkStatus";
import { EvangelionControls } from "./EvangelionControls";
import { VoteStatus } from "@/components/votes/VoteStatus";

/** Full-height page wrapper with the shared max-width container and vertical rhythm. */
export function PageShell({ children, activePage }: { children: ReactNode; activePage?: string }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="site-masthead">
        <div className="kl-frame kl-header">
          <Link href="/" className="kl-brand gap-3">
            <span aria-hidden="true" lang="ja" className="shrink-0 whitespace-nowrap font-serif text-2xl text-hn">日本</span>
            <span>Hacker News Japan</span>
          </Link>
          <nav aria-label="Main navigation" className="flex flex-wrap gap-1 text-sm">
            <Link className="nav-link" href="/" aria-current={activePage === "/" ? "page" : undefined}>Search</Link>
            <Link className="nav-link" href="/saved" aria-current={activePage === "/saved" ? "page" : undefined}>Saved</Link>
            <Link className="nav-link" href="/profile" aria-current={activePage === "/profile" ? "page" : undefined}>Profile</Link>
          </nav>
          <EvangelionControls />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="kl-frame flex-1 space-y-6 pt-[var(--site-section)] sm:space-y-8">
        <NetworkStatus />
        <VoteStatus />
        {children}
      </main>
      <footer className="kl-frame kl-footer">
        <nav className="kl-project-nav" aria-label="Kiefer Land sites"><ul><li><a href="https://kieferland.dev/">Hub</a></li><li><a href="https://consulting.kieferland.dev/">Consulting</a></li><li><a href="https://blog.kieferland.dev/">Writing</a></li><li><a href="https://resume.kieferland.dev/">Resume</a></li><li><a href="https://news.kieferland.dev/">News</a></li><li><a href="https://japannews.kieferland.dev/" aria-current="true">Japan News</a></li><li><a href="https://learn.kieferland.dev/">AI Security Workbench</a></li></ul></nav>
      </footer>
    </div>
  );
}
