import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";

import { TopNav } from "@/components/layout/TopNav";
import { Button } from "@/components/ui/button";
import type { AuthState } from "@/hooks/use-auth";

// Respects prefers-reduced-motion — if the user has opted out of motion,
// skip the opacity/transform entrance entirely by starting ready = true.
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
}

// Scroll-triggered entrance — fires once, never reverses
function useInView(threshold = 0.12) {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.unobserve(el);
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
}

const EASE_OUT_EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";

// ─── ECG Waveform ────────────────────────────────────────────────────────────
// Parametric: one beat template tiled N_BEATS times.
// viewBox: (N_BEATS × BEAT_W) × ECG_H. SVG is width="100%" so it scales on
// any screen — preserveAspectRatio="none" stretches horizontally (natural for
// a cardiac trace) while height stays fixed.
const ECG_H = 70;
const B = 50; // baseline y — 20px headroom above for R spike, 10px below for S dip
const BEAT_W = 200;
const N_BEATS = 6;

function oneBeat(x: number): string {
  return [
    `L ${x + 28},${B}`,
    // P wave
    `C ${x + 34},${B} ${x + 38},${B - 7} ${x + 44},${B - 7}`,
    `C ${x + 50},${B - 7} ${x + 54},${B} ${x + 60},${B}`,
    // PR segment
    `L ${x + 72},${B}`,
    // QRS complex
    `L ${x + 76},${B + 7}`,
    `L ${x + 82},${B - 38}`,
    `L ${x + 88},${B + 10}`,
    `C ${x + 94},${B + 4} ${x + 100},${B} ${x + 108},${B}`,
    // ST segment
    `L ${x + 122},${B}`,
    // T wave
    `C ${x + 132},${B} ${x + 144},${B - 13} ${x + 154},${B - 13}`,
    `C ${x + 164},${B - 13} ${x + 178},${B} ${x + 200},${B}`,
  ].join(" ");
}

function buildEcgPath(): string {
  const parts = [`M 0,${B}`];
  for (let i = 0; i < N_BEATS; i++) parts.push(oneBeat(i * BEAT_W));
  return parts.join(" ");
}

const ECG_PATH = buildEcgPath();

function EcgWaveform() {
  const uid = useId();
  const gradId = `ecgg${uid.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-4 z-0"
      style={{ height: ECG_H }}
    >
      <svg
        width="100%"
        height={ECG_H}
        viewBox={`0 0 ${N_BEATS * BEAT_W} ${ECG_H}`}
        preserveAspectRatio="none"
        style={{ minWidth: N_BEATS * BEAT_W }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="oklch(0.65 0.20 25)" stopOpacity="0" />
            <stop offset="0.7" stopColor="oklch(0.65 0.20 25)" stopOpacity="0.18" />
            <stop offset="1" stopColor="oklch(0.65 0.20 25)" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Ghost trace — historical line at low opacity */}
        <path
          d={ECG_PATH}
          stroke="oklch(0.65 0.20 25)"
          strokeWidth="1.4"
          strokeOpacity="0.22"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Live trace — draws left→right via ecg-live CSS keyframes */}
        <path
          d={ECG_PATH}
          pathLength="1"
          stroke={`url(#${gradId})`}
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ecg-live"
        />
      </svg>
    </div>
  );
}

const FEATURES = [
  {
    ordinal: "01",
    name: "Live vital signs",
    description:
      "Heart rate, blood pressure, SpO₂, and temperature streamed in real time over WebSocket.",
  },
  {
    ordinal: "02",
    name: "Severity triage",
    description:
      "Readings are automatically classified as normal, concerning, or critical - flagging who needs attention first.",
  },
  {
    ordinal: "03",
    name: "Event timeline",
    description:
      "Threshold crossings and anomalies are logged as they happen, giving a chronological audit trail.",
  },
  {
    ordinal: "04",
    name: "Patient portal",
    description: "Patients access their own readings securely via a unique code or QR scan.",
  },
];

const STACK = [
  { name: "React", slug: "react" },
  { name: "TypeScript", slug: "typescript" },
  { name: "Vite", slug: "vite" },
  { name: "Tailwind CSS", slug: "tailwindcss" },
  { name: "Socket.io", slug: "socketdotio" },
  { name: "SQLite", slug: "sqlite" },
  { name: "Drizzle ORM", slug: "drizzle" },
];

export function LandingPage({ auth }: { auth: AuthState }) {
  const { isAuthenticated, user } = auth;
  const isPatient = user?.role === "patient";

  const featuresRef = useInView(0.08);
  const stackRef = useInView(0.08);
  const closeRef = useInView(0.08);

  const reducedMotion = usePrefersReducedMotion();

  // Hero: delay one frame so CSS transitions fire visibly.
  // If reduced motion is preferred, start ready immediately — no opacity flash.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (reducedMotion) {
      setReady(true);
      return;
    }
    const raf = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(raf);
  }, [reducedMotion]);

  const headerRight = isAuthenticated ? (
    <Button asChild size="sm" variant="outline">
      <Link to={isPatient ? "/portal/vitals" : "/dashboard"}>
        {isPatient ? "Go to portal" : "Go to dashboard"}
      </Link>
    </Button>
  ) : (
    <div className="flex items-center gap-2">
      <Button
        asChild
        size="sm"
        variant="ghost"
        className="text-muted-foreground hover:text-foreground"
      >
        <Link to="/patient-login">Patient access</Link>
      </Button>
      <Button asChild size="sm">
        <Link to="/login">Sign in</Link>
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Skip navigation — visible on keyboard focus, hidden otherwise */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:ring-2 focus:ring-ring focus:outline-none"
      >
        Skip to main content
      </a>
      <TopNav showNavLinks={false} rightContent={headerRight} />

      <main id="main-content">
        {/* ─── Hero ──────────────────────────────────────────────────── */}
        <section
          aria-labelledby="hero-heading"
          className="relative flex min-h-[60vh] flex-col justify-center overflow-x-clip px-6 md:px-12"
        >
          {/* ECG waveform — cardiac monitor sweep, ghost + live trace */}
          <EcgWaveform />

          {/* Hero content */}
          <div
            className="relative z-10 mx-auto w-full max-w-screen-lg"
            style={{
              opacity: ready ? 1 : 0,
              transform: ready ? "none" : "translateY(20px)",
              transition: `opacity 700ms ${EASE_OUT_EXPO}, transform 700ms ${EASE_OUT_EXPO}`,
            }}
          >
            <p className="mb-6 font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
              Remote patient monitoring
            </p>

            <h1
              id="hero-heading"
              className="mb-8 font-display leading-[1.04] font-bold tracking-[-0.03em] text-foreground"
              style={{
                fontSize: "clamp(2.75rem, 5vw + 1rem, 5.25rem)",
                maxWidth: "14ch",
              }}
            >
              Patient monitoring.
              <br />
              Redesigned.
            </h1>

            <p
              className="mb-10 text-lg leading-[1.65] text-muted-foreground"
              style={{ maxWidth: "52ch" }}
            >
              A real-time remote patient health monitoring platform built as an honours project.
            </p>

            {!isAuthenticated ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Link to="/patient-login">Patient access</Link>
                </Button>
              </div>
            ) : (
              <Button asChild size="lg">
                <Link to={isPatient ? "/portal/vitals" : "/dashboard"}>
                  {isPatient ? "Go to portal" : "Go to dashboard"}
                </Link>
              </Button>
            )}
          </div>
        </section>

        {/* ─── Marketing sections ─────────────── */}
        {/* Features */}
        <section
          ref={featuresRef.ref}
          aria-labelledby="features-heading"
          className="mx-auto max-w-screen-lg px-6 py-10 md:px-12"
        >
          <h2 id="features-heading" className="sr-only">
            Key features
          </h2>
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <div
                key={f.ordinal}
                className="flex flex-col gap-3"
                style={{
                  opacity: featuresRef.inView ? 1 : 0,
                  transform: featuresRef.inView ? "none" : "translateY(20px)",
                  transition: `opacity 600ms ${EASE_OUT_EXPO} ${i * 90}ms, transform 600ms ${EASE_OUT_EXPO} ${i * 90}ms`,
                }}
              >
                <span
                  className="font-mono text-xs tracking-wide text-muted-foreground/60 tabular-nums"
                  aria-hidden="true"
                >
                  {f.ordinal}
                </span>
                <h3 className="text-sm leading-snug font-semibold text-foreground">{f.name}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{f.description}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mx-auto max-w-screen-lg px-6 md:px-12">
          <div className="h-px bg-border" />
        </div>

        {/* Tech stack */}
        <section
          ref={stackRef.ref}
          aria-labelledby="stack-heading"
          className="mx-auto max-w-screen-lg px-6 py-16 md:px-12"
          style={{
            opacity: stackRef.inView ? 1 : 0,
            transform: stackRef.inView ? "none" : "translateY(16px)",
            transition: `opacity 600ms ${EASE_OUT_EXPO}, transform 600ms ${EASE_OUT_EXPO}`,
          }}
        >
          <p
            id="stack-heading"
            className="mb-6 font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase"
          >
            Built with
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            {STACK.map((item) => (
              <div
                key={item.name}
                className="flex items-center gap-2 opacity-50 transition-opacity duration-200 hover:opacity-80"
              >
                <img
                  src={`https://cdn.simpleicons.org/${item.slug}/706860`}
                  alt=""
                  width="16"
                  height="16"
                  className="shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <span className="text-sm font-medium text-foreground">{item.name}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="mx-auto max-w-screen-lg px-6 md:px-12">
          <div className="h-px bg-border" />
        </div>

        {/* Closing CTA */}
        <section
          ref={closeRef.ref}
          aria-label="Get started with openpulse"
          className="mx-auto max-w-screen-lg px-6 py-20 md:px-12"
          style={{
            opacity: closeRef.inView ? 1 : 0,
            transform: closeRef.inView ? "none" : "translateY(16px)",
            transition: `opacity 600ms ${EASE_OUT_EXPO}, transform 600ms ${EASE_OUT_EXPO}`,
          }}
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xl leading-[1.5] text-muted-foreground" style={{ maxWidth: "38ch" }}>
              What clinical software{" "}
              <span className="font-medium text-foreground">should have always felt like.</span>
            </p>
            {isAuthenticated ? (
              <Button asChild size="lg" className="shrink-0">
                <Link to={isPatient ? "/portal/vitals" : "/dashboard"}>
                  {isPatient ? "Go to portal" : "Go to dashboard"}
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="shrink-0">
                <Link to="/login">Sign in</Link>
              </Button>
            )}
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-border/50 py-8">
          <div className="mx-auto max-w-screen-lg px-6 md:px-12">
            <p className="text-xs text-muted-foreground/70">
              © {new Date().getFullYear()} openpulse
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
