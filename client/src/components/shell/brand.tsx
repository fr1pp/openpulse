import { Link } from "@tanstack/react-router";

import { cx } from "@/lib/format.ts";

export function PulseMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cx("size-7 shrink-0", className)}>
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="6"
        strokeWidth="2"
        className="fill-main stroke-edge"
      />
      <path
        d="M5 17h5l2.5-7 4.5 13 3-9 1.5 3H27"
        fill="none"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-on-fill"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <Link
      to="/"
      aria-label="openpulse home"
      className="inline-flex items-center gap-2 rounded-box text-lg font-bold tracking-tight text-ink no-underline"
    >
      <PulseMark />
      openpulse
    </Link>
  );
}
