import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import type { CSSProperties } from "react";

import { Logo } from "@/components/layout/Logo";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

function fadeUpStyle(delay: number): CSSProperties {
  return {
    animation: `nf-fade-up 0.7s ${EASE} ${delay}s both`,
  };
}

// Two PQRST complexes then flatline
// viewBox 0 0 900 60, baseline at y=30
const ECG_PATH =
  "M 0 30 L 75 30 " +
  "C 81 30 89 19 95 19 C 101 19 109 30 115 30 " +
  "L 132 30 L 137 36 148 1 159 40 164 30 " +
  "L 180 30 " +
  "C 188 30 194 14 201 13 C 208 12 215 30 221 30 " +
  "L 295 30 " +
  "C 301 30 309 19 315 19 C 321 19 329 30 335 30 " +
  "L 352 30 L 357 36 368 1 379 40 384 30 " +
  "L 400 30 " +
  "C 408 30 414 14 421 13 C 428 12 435 30 441 30 " +
  "L 500 30 L 900 30";

export function NotFoundPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "404 — Not Found | openpulse";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-background">
      {/* Brand mark */}
      <header className="shrink-0 px-8 pt-7 pb-0 md:px-14">
        <Logo />
      </header>

      {/* Main content */}
      <main className="relative flex flex-1 items-center overflow-hidden px-8 py-12 md:px-14">
        {/* Ghost numerals — editorial background element */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[-0.04em] font-display leading-none font-bold select-none"
          style={{
            fontSize: "clamp(12rem, 32vw, 30rem)",
            letterSpacing: "-0.05em",
            transform: "translateY(-52%)",
            color: "var(--foreground)",
            opacity: 0.04,
          }}
        >
          404
        </div>

        {/* Content */}
        <div className="relative z-10" style={{ maxWidth: "520px" }}>
          {/* Clinical status label */}
          <p
            className="mb-7 font-mono text-muted-foreground uppercase"
            style={{
              ...fadeUpStyle(0.05),
              fontSize: "0.62rem",
              letterSpacing: "0.22em",
            }}
          >
            Signal not found · Error 404
          </p>

          {/* Heading */}
          <h1
            className="mb-5 font-display font-bold text-foreground"
            style={{
              ...fadeUpStyle(0.12),
              fontSize: "clamp(2.6rem, 5.5vw, 4.25rem)",
              letterSpacing: "-0.03em",
              lineHeight: 1.04,
            }}
          >
            We've lost
            <br />
            <span style={{ color: "var(--chart-1)" }}>the signal.</span>
          </h1>

          {/* Body */}
          <p
            className="mb-10 text-muted-foreground"
            style={{
              ...fadeUpStyle(0.18),
              fontSize: "0.9375rem",
              lineHeight: 1.65,
              maxWidth: "50ch",
            }}
          >
            The page you're looking for isn't here. It may have moved, been removed, or the URL may
            be incorrect.
          </p>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3" style={fadeUpStyle(0.24)}>
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-md bg-foreground font-sans text-sm font-medium text-background transition-opacity duration-200 hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              style={{ padding: "0.625rem 1.25rem" }}
            >
              Return home
            </Link>
            <button
              type="button"
              onClick={() => window.history.back()}
              className="inline-flex items-center justify-center rounded-md font-sans text-sm font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              style={{ padding: "0.625rem 1.25rem" }}
            >
              ← Go back
            </button>
          </div>
        </div>
      </main>

      {/* ECG waveform — two normal beats then flatline */}
      <div className="w-full shrink-0" aria-hidden="true">
        <svg
          viewBox="0 0 900 60"
          className="block w-full"
          style={{ height: "3.75rem" }}
          preserveAspectRatio="none"
          role="presentation"
          focusable="false"
        >
          <path
            d={ECG_PATH}
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            pathLength="1"
            style={{
              strokeDasharray: 1,
              strokeDashoffset: 1,
              animation: `nf-ecg-draw 2.5s ${EASE} 0.5s forwards`,
            }}
          />
        </svg>
      </div>
    </div>
  );
}
