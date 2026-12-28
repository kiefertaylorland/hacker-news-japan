import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";

/** Shared by the streamed dashboard and its prerendered loading shell. */
export function DashboardHeader({ actions }: { actions: ReactNode }) {
  return <PageHeader title={<h1>Stories about Japan</h1>} actions={actions} />;
}
