import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { TopNav } from "@/components/layout/TopNav";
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
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return { ref, inView };
}

const EASE_OUT_EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";

const FEATURES = [
  {
    ordinal: "01",
    name: "Real-time streaming",
    description: "Vitals land the moment they happen — no polling, no delays.",
  },
  {
    ordinal: "02",
    name: "Threshold alerts",
    description:
      "Configurable severity levels that surface anomalies, not noise.",
  },
  {
    ordinal: "03",
    name: "Patient portal",
    description:
      "Code-gated access so patients follow their own vitals securely.",
  },
  {
    ordinal: "04",
    name: "Panel view",
    description:
      "Every patient, every vital. Scan at a glance, drill into detail.",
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
      <Button asChild size="sm" variant="ghost" className="text-muted-foreground hover:text-foreground">
        <Link to="/patient-login">Patient access</Link>
      </Button>
      <Button asChild size="sm">
        <Link to="/login">Sign in</Link>
      </Button>
    </div>
  )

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
      <section aria-labelledby="hero-heading" className="relative flex min-h-[92vh] flex-col justify-center overflow-hidden px-6 pt-14 pb-28 md:px-12">
        {/*
          ECG waveform — the one memorable visual detail.
          A single cardiac cycle sits centre-right of the baseline,
          whispered in the brand's warm red at very low opacity.
        */}
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[60px] w-full"
        >
          <path
            d="M0,40 L560,40 L570,37 L577,34 L584,37 L592,40 L596,44 L599,6 L602,46 L606,40 L620,40 L630,36 L640,29 L650,36 L660,40 L900,40 L1440,40"
            stroke="oklch(0.65 0.20 25)"
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.18"
          />
        </svg>

        {/* Hero content */}
        <div
          className="mx-auto w-full max-w-screen-lg"
          style={{
            opacity: ready ? 1 : 0,
            transform: ready ? "none" : "translateY(20px)",
            transition: `opacity 700ms ${EASE_OUT_EXPO}, transform 700ms ${EASE_OUT_EXPO}`,
          }}
        >
          <p className="mb-6 font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Remote patient monitoring
          </p>

          <h1
            id="hero-heading"
            className="font-display mb-8 font-bold leading-[1.04] tracking-[-0.03em] text-foreground"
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
            openpulse gives remote clinicians real-time visibility across their
            patient panel — without the friction of legacy EHR software.
          </p>

          {!isAuthenticated ? (
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="text-muted-foreground hover:text-foreground">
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
        className="mx-auto max-w-screen-lg px-6 py-20 md:px-12"
      >
        <h2 id="features-heading" className="sr-only">Key features</h2>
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
              <span className="font-mono text-xs tracking-wide tabular-nums text-muted-foreground/60" aria-hidden="true">
                {f.ordinal}
              </span>
              <h3 className="text-sm font-semibold leading-snug text-foreground">
                {f.name}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {f.description}
              </p>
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
        <p id="stack-heading" className="mb-6 font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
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
              <span className="text-sm font-medium text-foreground">
                {item.name}
              </span>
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
          <p
            className="text-xl leading-[1.5] text-muted-foreground"
            style={{ maxWidth: "38ch" }}
          >
            What clinical software{" "}
            <span className="font-medium text-foreground">
              should have always felt like.
            </span>
          </p>
          <Button asChild size="lg" className="shrink-0">
            <Link to="/login">Sign in to openpulse</Link>
          </Button>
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
