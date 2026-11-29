import type { Status } from "@openpulse/shared";
import type { ReactNode } from "react";

import { cx } from "@/lib/format.ts";

export function Rows({ label, children }: { label?: string; children: ReactNode }) {
  return <ul aria-label={label}>{children}</ul>;
}

export function Row({
  status,
  className,
  children,
}: {
  status?: Status;
  className?: string;
  children: ReactNode;
}) {
  return (
    <li
      data-status={status}
      className={cx(
        "row py-2.5 hover:bg-sunken/55",
        className ?? "flex flex-wrap items-center gap-x-4 gap-y-2",
      )}
    >
      {children}
    </li>
  );
}

// A row's name with a quieter line under it.
export function RowText({
  title,
  meta,
  children,
}: {
  title: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="min-w-0 flex-1 basis-64">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">{title}</div>
      {meta && <p className="truncate text-xs text-ink-2">{meta}</p>}
      {children}
    </div>
  );
}

export function RowActions({ children }: { children: ReactNode }) {
  return <div className="flex shrink-0 items-center gap-2">{children}</div>;
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-box border-2 border-edge bg-surface px-2 py-px text-xs font-bold">
      {children}
    </span>
  );
}
