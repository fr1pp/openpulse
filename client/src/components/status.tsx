import type { Status } from "@openpulse/shared";
import { CircleCheck, CircleDashed, OctagonAlert, TriangleAlert } from "lucide-react";
import type { ComponentType, SVGProps } from "react";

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

/** Each status has its own shape, so it never depends on colour alone. */
export function StatusIcon({ status, className }: { status: Status; className?: string }) {
  const Icon = ICON[status];
  return <Icon aria-hidden="true" className={cx("size-4 shrink-0", INK[status], className)} />;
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
