import { addDays, type Day } from "@/lib/dates";

/** `YYYY-MM`. Compares and sorts as text, like a day. */
export type Month = string;

/** Reads a month from the address bar. Null when it is not one. */
export function parseMonth(value: unknown): Month | null {
  return typeof value === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(value)
    ? value
    : null;
}

export function monthOf(day: Day): Month {
  return day.slice(0, 7);
}

export function addMonths(month: Month, count: number): Month {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + count)).toISOString().slice(0, 7);
}

export function firstDayOf(month: Month): Day {
  return `${month}-01`;
}

export function daysIn(month: Month): Day[] {
  const days: Day[] = [];
  for (
    let day = firstDayOf(month);
    monthOf(day) === month;
    day = addDays(day, 1)
  ) {
    days.push(day);
  }
  return days;
}

/** The day itself, or the nearest one inside the month. */
export function nearestDayIn(month: Month, day: Day): Day {
  if (monthOf(day) === month) return day;
  const days = daysIn(month);
  return day < days[0] ? days[0] : days[days.length - 1];
}
