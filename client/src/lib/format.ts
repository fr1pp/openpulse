const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function relativeTime(iso: string, now: number = Date.now()): string {
  const elapsed = Math.max(0, now - new Date(iso).getTime());
  if (elapsed < 10 * SECOND) return "just now";
  if (elapsed < MINUTE) return `${Math.floor(elapsed / SECOND)}s ago`;
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}m ago`;
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}h ago`;
  return `${Math.floor(elapsed / DAY)}d ago`;
}

// A length of time in words: "40 s", "18 min", "2 h 34 min", "7 days".
export function duration(ms: number): string {
  const elapsed = Math.max(0, ms);
  if (elapsed < MINUTE) return `${Math.floor(elapsed / SECOND)} s`;
  if (elapsed >= 2 * DAY) return `${Math.round(elapsed / DAY)} days`;
  const hours = Math.floor(elapsed / HOUR);
  const minutes = Math.floor((elapsed % HOUR) / MINUTE);
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}

const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const clockWithSeconds = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});
const dayAndClock = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const birthDate = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const clockTime = (time: string | number) => clock.format(new Date(time));
export const preciseTime = (time: string | number) => clockWithSeconds.format(new Date(time));
const hourOnly = new Intl.DateTimeFormat(undefined, { hour: "numeric" });
// The time of a row in a table of readings, as short as its range allows.
export function rowTime(time: string | number, range: "1h" | "6h" | "1d" | "7d"): string {
  const date = new Date(time);
  if (range === "1h" || range === "6h") return clock.format(date);
  if (range === "1d") return `${weekday.format(date)} ${clock.format(date)}`;
  return `${weekday.format(date)} ${date.getDate()}, ${hourOnly.format(date)}`;
}
export const dateAndTime = (time: string | number) => dayAndClock.format(new Date(time));
export function dayLabel(time: string | number): string {
  const date = new Date(time);
  return `${weekday.format(date)} ${date.getDate()}`;
}
export const dateOfBirthLabel = (dateOfBirth: string) =>
  birthDate.format(new Date(`${dateOfBirth}T00:00:00Z`));

export function initials(person: { firstName: string; lastName: string }): string {
  return `${person.firstName.charAt(0)}${person.lastName.charAt(0)}`.toUpperCase();
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
