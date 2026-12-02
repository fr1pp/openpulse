import type { Status } from "@openpulse/shared";
import { CircleCheck, CircleDashed, OctagonAlert, TriangleAlert } from "lucide-react";
import type { ComponentType, ReactNode, SVGProps } from "react";

import { cx } from "@/lib/format.ts";

export const STATUS_LABEL: Record<Status, string> = {
  normal: "Normal",
  concerning: "Concerning",
  critical: "Critical",
  unknown: "No reading",
};

const ICON: Record<Status, ComponentType<SVGProps<SVGSVGElement>>> = {
  normal: CircleCheck,
  concerning: TriangleAlert,
  critical: OctagonAlert,
  unknown: CircleDashed,
};

// Flat fills that text and icons sit on in --on-fill.
export const STATUS_FILL: Record<Status, string> = {
  normal: "bg-normal text-on-fill",
  concerning: "bg-concerning text-on-fill",
  critical: "bg-critical text-on-fill",
  unknown: "bg-surface text-ink",
};

const WASH: Record<Status, string> = {
  normal: "wash-normal",
  concerning: "wash-concerning",
  critical: "wash-critical",
  unknown: "bg-sunken",
};

// The bare icon, for sitting on a surface that already carries the status's fill.
export function StatusGlyph({ status, className }: { status: Status; className?: string }) {
  const Icon = ICON[status];
  return <Icon aria-hidden="true" className={cx("shrink-0 stroke-[2.4]", className)} />;
}

// A phrase picked out of a sentence in its status's fill.
export function StatusMark({ status, children }: { status: Status; children: ReactNode }) {
  return (
    <mark
      data-status={status}
      className={cx(
        "rounded-box border-2 border-edge box-decoration-clone px-2 py-0.5 font-extrabold",
        STATUS_FILL[status],
      )}
    >
      {children}
    </mark>
  );
}

const SIZE = {
  sm: "size-5 [&>svg]:size-3",
  md: "size-6 [&>svg]:size-3.5",
  lg: "size-9 [&>svg]:size-5",
  xl: "size-14 [&>svg]:size-8",
} as const;

// A status as a filled tile. Each has its own icon shape, so it never depends on colour alone.
export function StatusIcon({
  status,
  size = "md",
  className,
}: {
  status: Status;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  const Icon = ICON[status];
  return (
    <span
      className={cx(
        "inline-grid shrink-0 place-items-center rounded-box border-2 border-edge [&>svg]:stroke-[2.4]",
        SIZE[size],
        STATUS_FILL[status],
        className,
      )}
    >
      <Icon />
    </span>
  );
}

export function StatusChip({
  status,
  label = STATUS_LABEL[status],
  steady = false,
  className,
}: {
  status: Status;
  label?: string;
  // Holds the width of the longest status label, so a chip that changes doesn't reflow its line.
  steady?: boolean;
  className?: string;
}) {
  const Icon = ICON[status];
  // The two longest labels, drawn unseen in the same cell, set the width.
  const text = steady ? (
    <span
      data-wide={STATUS_LABEL.concerning}
      data-wider={STATUS_LABEL.unknown}
      className="inline-grid before:invisible before:content-[attr(data-wide)] before:[grid-area:1/1] after:invisible after:content-[attr(data-wider)] after:[grid-area:1/1]"
    >
      <span className="[grid-area:1/1]">{label}</span>
    </span>
  ) : (
    label
  );
  return (
    <span
      data-status={status}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-box border-2 border-edge px-2 py-px text-xs font-bold",
        STATUS_FILL[status],
        className,
      )}
    >
      <Icon className="size-3.5 shrink-0 stroke-[2.4]" />
      {text}
    </span>
  );
}

// A sentence about a status, for when the label alone wouldn't say enough.
export function StatusNote({ status, children }: { status: Status; children: ReactNode }) {
  return (
    <output
      data-status={status}
      className={cx("flex items-center gap-3 box px-inset py-3 font-bold", WASH[status])}
    >
      <StatusIcon status={status} size="lg" />
      <span>{children}</span>
    </output>
  );
}

// The one thing a page has to say, as a headline beside its status.
export function StatusHero({
  status,
  title,
  footer,
  children,
}: {
  status: Status;
  title: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <output
      data-status={status}
      className="flex flex-col items-start gap-x-6 gap-y-4 box p-inset sm:flex-row sm:items-center sm:p-7"
    >
      <StatusIcon status={status} size="xl" />
      <div>
        <h2 className="text-2xl text-balance sm:text-3xl">{title}</h2>
        <p className="mt-2 max-w-prose text-base text-pretty sm:text-lg">{children}</p>
        {footer && <p className="mt-2 text-sm text-ink-2">{footer}</p>}
      </div>
    </output>
  );
}
