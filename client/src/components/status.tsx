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

const INK: Record<Status, string> = {
  normal: "text-normal",
  concerning: "text-concerning",
  critical: "text-critical",
  unknown: "text-unknown",
};

const WASH: Record<Status, string> = {
  normal: "wash-normal",
  concerning: "wash-concerning",
  critical: "wash-critical",
  unknown: "bg-sunken",
};

// Each status has its own shape, so it never depends on colour alone.
export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const Icon = ICON[status];
  return <Icon className={cx("size-4 shrink-0", INK[status], className)} />;
}

export function StatusChip({
  status,
  label = STATUS_LABEL[status],
  className,
}: {
  status: Status;
  label?: string;
  className?: string;
}) {
  return (
    <span
      data-status={status}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1.5 text-xs font-semibold text-ink",
        WASH[status],
        className,
      )}
    >
      <StatusIcon status={status} className="size-3.5" />
      {label}
    </span>
  );
}

// A sentence about a status, for when the label alone wouldn't say enough.
export function StatusNote({
  status,
  className,
  children,
}: {
  status: Status;
  className?: string;
  children: ReactNode;
}) {
  return (
    <output
      data-status={status}
      className={cx(
        "flex items-start gap-3 rounded-(--radius-card) px-4 py-3 font-medium",
        WASH[status],
        className,
      )}
    >
      <StatusIcon status={status} className="mt-0.5 size-5" />
      <span>{children}</span>
    </output>
  );
}
