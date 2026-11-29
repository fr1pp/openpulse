import type { ReactNode } from "react";
import { useState } from "react";

import { exampleWard } from "@/lib/example-ward.ts";

import { Panel } from "../ui/panel.tsx";
import { WardList } from "../ward/ward-list.tsx";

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

export function Hero({ actions }: { actions: ReactNode }) {
  return (
    <section className="mx-auto max-w-3xl pt-8 pb-10 text-center sm:pt-14 sm:pb-12">
      <p className="eyebrow">Remote patient monitoring</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
        See who needs you first.
      </h1>
      <p className="mx-auto mt-4 max-w-prose text-lg text-pretty text-ink-2">
        openpulse streams patients' vital signs to a ward view that sorts itself by clinical
        urgency, and gives each patient a simple portal of their own. An open-source honours
        project, running on simulated patients.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">{actions}</div>
    </section>
  );
}

// The real ward list over made-up patients. It is a picture: nothing in it can be pressed.
export function ExampleWard() {
  const [now] = useState(() => Date.now());

  return (
    <figure className="shadow-[0_28px_56px_-36px_color-mix(in_oklab,var(--ink)_45%,transparent)]">
      <figcaption className="sr-only">
        Five example patients, most urgent first, each with heart rate, blood pressure, oxygen
        saturation and temperature. Readings outside the normal range are marked.
      </figcaption>
      <Panel
        title="Example ward"
        actions={<span className="text-xs text-ink-2">Most urgent first</span>}
      >
        <div inert>
          <WardList rows={exampleWard(now)} now={now} />
        </div>
      </Panel>
    </figure>
  );
}

export function Features() {
  return (
    <section aria-labelledby="features-heading" className="py-12">
      <h2 id="features-heading" className="eyebrow">
        What it does
      </h2>
      <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="border-t-2 border-edge pt-4">
            <h3 className="font-semibold">{feature.title}</h3>
            <p className="mt-1.5 text-sm text-ink-2">{feature.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Colophon() {
  return (
    <footer className="mt-auto border-t-2 border-edge">
      <p className="mx-auto max-w-page px-gutter py-5 text-sm text-ink-2">
        BSc (Hons) Computing honours project, Glasgow Caledonian University. Not a medical device:
        all patients and readings are simulated.
      </p>
    </footer>
  );
}
