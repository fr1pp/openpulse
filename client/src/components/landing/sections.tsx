import type { ReactNode } from "react";
import { useState } from "react";

import { exampleWard } from "@/lib/example-ward.ts";

import { WardBoard } from "../ward/ward-board.tsx";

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
    <section className="max-w-4xl pt-8 pb-12 sm:pt-16 sm:pb-16">
      <p className="inline-block rounded-box border-2 border-edge bg-surface px-2.5 py-1 eyebrow">
        Remote patient monitoring
      </p>
      <h1 className="mt-5 text-5xl leading-[1.2] tracking-tight text-balance sm:text-7xl sm:leading-[1.1]">
        See who needs you{" "}
        <span className="rounded-box border-2 border-edge bg-main box-decoration-clone px-2 text-on-fill">
          first.
        </span>
      </h1>
      <p className="mt-6 max-w-prose text-lg text-pretty sm:text-xl">
        openpulse streams patients' vital signs to a ward that sorts itself by clinical urgency, and
        gives each patient a simple portal of their own. An open-source honours project, running on
        simulated patients.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">{actions}</div>
    </section>
  );
}

// The real ward over made-up patients. It is a picture: nothing in it can be pressed.
export function ExampleWard() {
  const [now] = useState(() => Date.now());

  return (
    <figure className="box bg-paper">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 rounded-t-[3px] border-b-2 border-edge bg-surface px-inset py-2.5">
        <span className="font-extrabold">The ward, sorted for you</span>
        <span className="text-sm text-ink-2">
          An example with made-up patients
          <span className="sr-only">
            : one who needs someone now, two to keep an eye on and two who are stable
          </span>
        </span>
      </figcaption>
      <div inert className="p-inset sm:p-7">
        <WardBoard rows={exampleWard(now)} now={now} />
      </div>
    </figure>
  );
}

export function Features() {
  return (
    <section aria-labelledby="features-heading" className="py-14">
      <h2 id="features-heading" className="text-3xl tracking-tight">
        What it does
      </h2>
      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature, index) => (
          <li key={feature.title} className="box p-inset">
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-box border-2 border-edge bg-main text-sm font-extrabold text-on-fill"
            >
              {index + 1}
            </span>
            <h3 className="mt-3 text-lg">{feature.title}</h3>
            <p className="mt-1.5 text-sm text-pretty">{feature.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Colophon() {
  return (
    <footer className="mt-auto border-t-2 border-edge bg-surface">
      <p className="mx-auto max-w-page px-gutter py-5 text-sm">
        BSc (Hons) Computing honours project, Glasgow Caledonian University. Not a medical device:
        all patients and readings are simulated.
      </p>
    </footer>
  );
}
