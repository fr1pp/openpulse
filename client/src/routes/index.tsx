import type { Status } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";

import { PublicHeader } from "@/components/app-shell.tsx";
import { ThemeMenu } from "@/components/menus.tsx";
import { Sparkline } from "@/components/sparkline.tsx";
import { StatusChip, StatusIcon } from "@/components/status.tsx";
import { cx } from "@/lib/format.ts";
import { HOME } from "@/lib/guards.ts";
import { meQuery } from "@/lib/queries.ts";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "openpulse · Remote patient monitoring" }] }),
  component: LandingPage,
});

interface Example {
  name: string;
  about: string;
  status: Status;
  measure: string;
  value: string;
  unit: string;
  trend: readonly number[];
}

const EXAMPLE_WARD: readonly Example[] = [
  {
    name: "Robert Chen",
    about: "71y · After heart surgery",
    status: "critical",
    measure: "SpO₂",
    value: "88",
    unit: "%",
    trend: [96, 96, 95, 96, 95, 94, 94, 93, 92, 91, 90, 89, 88],
  },
  {
    name: "Priya Sharma",
    about: "32y · Hypertension",
    status: "concerning",
    measure: "BP",
    value: "148/92",
    unit: "mmHg",
    trend: [131, 133, 132, 135, 137, 136, 139, 141, 143, 142, 145, 147, 148],
  },
  {
    name: "Liam Torres",
    about: "18y · Type 1 diabetes",
    status: "normal",
    measure: "HR",
    value: "72",
    unit: "bpm",
    trend: [70, 73, 71, 74, 72, 69, 71, 73, 70, 72, 74, 71, 72],
  },
];

const EXAMPLE_WASH: Record<Status, string> = {
  critical: "wash-critical",
  concerning: "wash-concerning",
  normal: "",
  unknown: "",
};

const FEATURES = [
  {
    title: "Live vital signs",
    body: "Heart rate, blood pressure, oxygen saturation and temperature arrive over a WebSocket as they are recorded.",
  },
  {
    title: "Triage at a glance",
    body: "Every reading is judged against clinical thresholds, and the ward sorts itself so the most urgent patient is first.",
  },
  {
    title: "History in context",
    body: "Charts from the last hour to the last week draw each reading over its normal, concerning and critical bands.",
  },
  {
    title: "A portal for patients",
    body: "Patients sign in with a 4-character code or a QR card and see their own readings in plain words.",
  },
];

function LandingPage() {
  const { data: user } = useQuery(meQuery);
  const home = user ? HOME[user.role] : null;

  return (
    <div className="min-h-dvh">
      <PublicHeader>
        <ThemeMenu />
        {home ? (
          <Button data-variant="solid" render={<Link to={home} />} className="no-underline">
            {user?.role === "patient" ? "My readings" : "Open the ward"}
          </Button>
        ) : (
          <Button render={<Link to="/login" />} className="no-underline">
            Sign in
          </Button>
        )}
      </PublicHeader>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="eyebrow">Remote patient monitoring</p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
              See who needs you first.
            </h1>
            <p className="mt-5 max-w-prose text-lg text-ink-2">
              openpulse streams patients' vital signs to a ward view that sorts itself by clinical
              urgency, and gives each patient a simple portal of their own. An open-source honours
              project, running on simulated patients.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {home ? (
                <Button
                  data-variant="solid"
                  data-size="lg"
                  render={<Link to={home} />}
                  className="no-underline"
                >
                  {user?.role === "patient" ? "Go to my readings" : "Go to the ward"}
                </Button>
              ) : (
                <>
                  <Button
                    data-variant="solid"
                    data-size="lg"
                    render={<Link to="/login" />}
                    className="no-underline"
                  >
                    Clinician sign in
                  </Button>
                  <Button
                    data-size="lg"
                    render={<Link to="/portal/login" />}
                    className="no-underline"
                  >
                    Patient access
                  </Button>
                </>
              )}
            </div>
          </div>

          <figure className="overflow-hidden card shadow-[0_24px_48px_-28px_color-mix(in_oklab,var(--ink)_35%,transparent)]">
            <figcaption className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
              <span className="eyebrow">Example ward</span>
              <span className="text-xs text-ink-2">Most urgent first</span>
            </figcaption>
            <ol>
              {EXAMPLE_WARD.map((patient) => (
                <li
                  key={patient.name}
                  className="flex items-center gap-3 border-b border-line px-5 py-3.5 last:border-0"
                >
                  <StatusIcon status={patient.status} className="size-5" />
                  <p className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{patient.name}</span>
                    <span className="block truncate text-xs text-ink-2">{patient.about}</span>
                  </p>
                  <p
                    className={cx(
                      "flex w-32 shrink-0 items-center justify-between gap-3 rounded-md px-2.5 py-1.5 sm:w-48",
                      EXAMPLE_WASH[patient.status],
                    )}
                  >
                    <span>
                      <span className="block text-[0.6875rem] text-ink-2">{patient.measure}</span>
                      <span className="font-semibold tabular-nums">{patient.value}</span>{" "}
                      <span className="text-xs text-ink-2">{patient.unit}</span>
                    </span>
                    <Sparkline values={patient.trend} className="hidden w-16 sm:block" />
                  </p>
                  <span className="hidden w-26 md:block lg:hidden xl:block">
                    <StatusChip status={patient.status} />
                  </span>
                </li>
              ))}
            </ol>
          </figure>
        </section>

        <section aria-labelledby="features-heading" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="features-heading" className="eyebrow">
              What it does
            </h2>
            <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => (
                <li key={feature.title}>
                  <h3 className="font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm text-ink-2">{feature.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-ink-2 sm:px-6">
          BSc (Hons) Computing honours project, Glasgow Caledonian University. Not a medical device:
          all patients and readings are simulated.
        </p>
      </footer>
    </div>
  );
}
