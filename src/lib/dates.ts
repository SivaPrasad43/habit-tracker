/**
 * Calendar days are plain `YYYY-MM-DD` strings in the user's own timezone, the
 * same way the database stores them. They compare and sort as text.
 */
export type Day = string;

const DAY_MS = 24 * 60 * 60 * 1000;

const toUtc = (day: Day) => new Date(`${day}T00:00:00Z`);

/** The calendar day at a moment, as seen in a timezone. */
export function dayIn(at: Date, timezone: string): Day {
  // The Canadian format happens to be YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

export function addDays(day: Day, count: number): Day {
  return new Date(toUtc(day).getTime() + count * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** 0 is Sunday, matching the database. */
export function weekdayOf(day: Day): number {
  return toUtc(day).getUTCDay();
}

/** The Sunday that begins the last few weeks. The current week is one of them. */
export function startOfWeeks(today: Day, weeks: number): Day {
  return addDays(today, -weekdayOf(today) - 7 * (weeks - 1));
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  }).format(toUtc(day));
}

function clockParts(at: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { hour: read("hour"), minute: read("minute") };
}

/** 0 to 23. */
export function hourIn(at: Date, timezone: string): number {
  return clockParts(at, timezone).hour;
}

/** Minutes since midnight. */
export function minuteIn(at: Date, timezone: string): number {
  const { hour, minute } = clockParts(at, timezone);
  return hour * 60 + minute;
}

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * For example `07:05 PM`. Put together by hand because Node and browsers
 * disagree on the space before AM and PM, which would break hydration.
 */
export function formatTime(at: Date, timezone: string): string {
  return formatClock(clockAt(minuteIn(at, timezone)));
}

/** A clock time such as `19:05`, from the minutes since midnight. */
export function clockAt(minuteOfDay: number): string {
  return `${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`;
}

/** The minutes since midnight of a clock time. */
export function minuteOf(clock: string): number {
  const [hour, minute] = clock.split(":").map(Number);
  return hour * 60 + minute;
}

/** Turns `19:05` into `07:05 PM`. */
export function formatClock(clock: string): string {
  const [hour, minute] = clock.split(":").map(Number);
  return `${pad(hour % 12 || 12)}:${pad(minute)} ${hour < 12 ? "AM" : "PM"}`;
}
