import type { ComponentType, ReactNode, SVGProps } from "react";

import { cx } from "@/lib/format.ts";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  compact = false,
  children,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  compact?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cx(
        "flex flex-col items-center px-6 text-center",
        compact ? "gap-1 py-7" : "gap-2 py-14",
      )}
    >
      <Icon aria-hidden="true" className={cx("text-ink-2", compact ? "size-5" : "size-7")} />
      <p className={cx("font-semibold", compact && "text-sm")}>{title}</p>
      {children && <div className="max-w-xs text-sm text-ink-2">{children}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-md bg-sunken", className)} />;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-(--radius-control) px-3 py-2 text-sm wash-critical">
      {children}
    </p>
  );
}
