"use client";

import * as Sentry from "@sentry/nextjs";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import "./evangelion.css";
import "./site-nav.css";
import { useEffect } from "react";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en" className="dark" data-eva-theme="original" data-eva-fx="off">
      <body>
        <main className="kl-frame">
          <section className="kl-panel-face py-10" aria-labelledby="error-title">
            <p className="kl-readout">Hacker News Japan</p>
            <h1 className="my-6" id="error-title">This page couldn’t load</h1>
            <p role="alert">Something went wrong. Reload the page to try again.</p>
            <button
              type="button"
              className="kl-btn kl-btn--primary mt-6 px-5"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
