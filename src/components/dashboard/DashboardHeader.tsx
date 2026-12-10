import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";

/** Shared by the streamed dashboard and its prerendered loading shell. */
export function DashboardHeader({ actions }: { actions: ReactNode }) {
  return (
    <PageHeader
      eyebrow={
        <div className="flex items-center gap-2.5">
          <span className="size-2.5 rounded-full bg-hn " />
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.24em] text-slate-400">Hacker News</span>
        </div>
      }
      title={
        <h1 className="flex items-baseline gap-3 sm:gap-4">
          <span className="sr-only">Hacker News Japan</span>
          <span aria-hidden="true" lang="ja" className="whitespace-nowrap text-4xl font-semibold leading-none tracking-[-0.06em] text-white sm:text-5xl">日本</span>
          <span aria-hidden="true" className="font-sans text-lg font-light uppercase tracking-[0.18em] text-slate-400 [text-shadow:none] sm:text-xl">Japan</span>
        </h1>
      }
      description="Browse, search, and filter Hacker News stories about Japan."
      actions={actions}
    />
  );
}
