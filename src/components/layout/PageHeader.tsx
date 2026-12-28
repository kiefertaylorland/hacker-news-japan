import type { ReactNode } from "react";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-3.5 [overflow-wrap:anywhere]">
        {title}
        {description && <p className="flex flex-wrap gap-x-4 text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      <div className="max-w-full shrink-0 self-start sm:pt-1">{actions}</div>
    </header>
  );
}
