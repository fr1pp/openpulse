import type { ComponentProps, ReactNode } from "react";

import { cx } from "@/lib/format.ts";

// The width from which a column shows. Narrower than that, the row carries on without it.
const FROM = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
} as const;

interface CellProps {
  from?: keyof typeof FROM;
  align?: "end";
  quiet?: boolean;
}

export function DataTable({
  caption,
  density,
  children,
}: {
  caption: string;
  density?: "compact";
  children: ReactNode;
}) {
  return (
    <table data-density={density} className="data-table">
      <caption className="sr-only">{caption}</caption>
      {children}
    </table>
  );
}

export function Th({
  from,
  align,
  className,
  ...props
}: Omit<ComponentProps<"th">, "align"> & Omit<CellProps, "quiet">) {
  return <th data-align={align} className={cx(from && FROM[from], className)} {...props} />;
}

export function Td({
  from,
  align,
  quiet,
  className,
  ...props
}: Omit<ComponentProps<"td">, "align"> & CellProps) {
  return (
    <td
      data-align={align}
      className={cx(from && FROM[from], quiet && "text-ink-2", className)}
      {...props}
    />
  );
}
