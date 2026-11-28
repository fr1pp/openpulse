import type { Status } from "@openpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@ui-sdk/react/button";

import { PublicHeader } from "@/components/app-shell.tsx";
import { ThemeMenu } from "@/components/menus.tsx";
import { StatusChip } from "@/components/status.tsx";
import { HOME } from "@/lib/guards.ts";
import { meQuery } from "@/lib/queries.ts";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "openpulse · Remote patient monitoring" }] }),
  component: LandingPage,
});

const SAMPLE: ReadonlyArray<{ label: string; value: string; unit: string; status: Status }> = [
  { label: "Heart rate", value: "72", unit: "bpm", status: "normal" },
  { label: "Blood pressure", value: "148/92", unit: "mmHg", status: "concerning" },
  { label: "Oxygen saturation", value: "88", unit: "%", status: "critical" },
  { label: "Temperature", value: "36.7", unit: "°C", status: "normal" },
];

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
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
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

          <figure className="card p-5">
            <figcaption className="mb-4 eyebrow">Example patient</figcaption>
            <dl className="grid grid-cols-2 gap-3">
              {SAMPLE.map((sample) => (
                <div
                  key={sample.label}
                  className="rounded-(--radius-control) border border-line p-4"
                >
                  <dt className="text-sm text-ink-2">{sample.label}</dt>
                  <dd className="mt-1">
                    <span className="text-2xl font-semibold">{sample.value}</span>{" "}
                    <span className="text-sm text-ink-2">{sample.unit}</span>
                    <StatusChip status={sample.status} className="mt-2 flex w-fit" />
                  </dd>
                </div>
              ))}
            </dl>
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
