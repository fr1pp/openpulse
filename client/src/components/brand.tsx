import { Link } from "@tanstack/react-router";

import { cx } from "@/lib/format.ts";

export function PulseMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cx("size-7 shrink-0", className)}>
      <rect width="32" height="32" rx="8" className="fill-accent" />
      <path
        d="M5 17h5l2.5-7 4.5 13 3-9 1.5 3H27"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-accent-ink"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      aria-label="openpulse home"
      className={cx(
        "inline-flex items-center gap-2 rounded-(--radius-control) text-lg font-bold tracking-tight text-ink no-underline",
        className,
      )}
    >
      <PulseMark />
      openpulse
    </Link>
  );
}
