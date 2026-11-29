import { LIMITS, MEASURE_INFO } from "@openpulse/shared";
import type { Measure, Status, VitalKey, VitalReading } from "@openpulse/shared";

import { capitalize, clockTime, duration } from "./format.ts";
import type { Concern } from "./triage.ts";

// The words the portal uses with a patient, in place of clinical terms and status names.

export function plainState(concern: Concern): string {
  return concern.level === "critical" ? `Too ${concern.word}` : `A little ${concern.word}`;
}

function range(key: VitalKey): string {
  const { concerningBelow, concerningAbove } = LIMITS[key];
  if (concerningBelow === null) return `${concerningAbove} or below`;
  return concerningAbove === null
    ? `${concerningBelow} or above`
    : `${concerningBelow}–${concerningAbove}`;
}

export function usualRange(measure: Measure): string {
  return MEASURE_INFO[measure].keys.map(range).join(" over ");
}

export interface PlainVerdict {
  status: Status;
  title: string;
  body: string;
}

const HELP = "If you feel unwell, call them. In an emergency call 999.";
const names = new Intl.ListFormat("en", { type: "conjunction" });
const name = (concern: Concern) => MEASURE_INFO[concern.measure].plainLabel.toLowerCase();

// The patient's state as a headline and a short paragraph, worst news first.
export function plainVerdict(
  latest: VitalReading | null,
  concerns: readonly Concern[],
  now: number,
): PlainVerdict {
  if (!latest) {
    return {
      status: "unknown",
      title: "Waiting for your first reading",
      body: "Your readings show here as soon as your monitor sends one.",
    };
  }
  const [main, ...others] = concerns;
  if (!main) {
    return {
      status: "normal",
      title: "Everything is in your usual range",
      body: `These are the readings your care team sees. ${HELP}`,
    };
  }

  const howLong = main.open
    ? `for more than ${duration(now - main.since)}`
    : `since ${clockTime(main.since)}`;
  const sentences = [
    `It has been ${main.side === "low" ? "below" : "above"} your usual range ${howLong}.`,
  ];
  if (others.length > 0) {
    sentences.push(
      `${capitalize(`your ${names.format(others.map(name))}`)} ${others.length === 1 ? "is" : "are"} outside the usual range too.`,
    );
  }
  sentences.push(
    main.level === "critical"
      ? "Tell your care team now. In an emergency call 999."
      : `Your care team can see this too. ${HELP}`,
  );
  return {
    status: main.level,
    title: `Your ${name(main)} is ${plainState(main).toLowerCase()}`,
    body: sentences.join(" "),
  };
}
