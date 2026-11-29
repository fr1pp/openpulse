import type { ComponentType, ReactNode, SVGProps } from "react";

import { cx } from "@/lib/format.ts";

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
        compact ? "gap-1 py-8" : "gap-2 py-14",
      )}
    >
      <Icon className={cx("text-ink-2", compact ? "size-5" : "size-7")} />
      <p className={cx("font-semibold", compact && "text-sm")}>{title}</p>
      {children && <div className="max-w-xs text-sm text-ink-2">{children}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-md bg-sunken", className)} />;
}

export function SkeletonRows({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-3 px-inset py-4">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-9" />
      ))}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-box border-2 border-edge px-3 py-2 text-sm font-bold wash-critical"
    >
      {children}
    </p>
  );
}

// A page that has only a message to give: nothing found, or something failed.
export function Message({
  eyebrow,
  title,
  actions,
  children,
}: {
  eyebrow: string;
  title: string;
  actions: ReactNode;
  children: ReactNode;
}) {
  return (
    <main id="main" className="mx-auto w-full max-w-xl px-gutter py-16 sm:py-24">
      <div className="box p-inset sm:p-8">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-2 text-4xl tracking-tight text-balance">{title}</h1>
        <div className="mt-3 text-lg text-pretty">{children}</div>
        <div className="mt-7 flex flex-wrap gap-3">{actions}</div>
      </div>
    </main>
  );
}
