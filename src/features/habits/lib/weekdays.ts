import { addDays, type Day, weekdayOf } from "@/lib/dates";

/**
 * A habit's weekdays are stored as a seven-bit number. Sunday is bit 0.
 */
export const WEEKDAYS = [
  { short: "Sun", long: "Sunday" },
  { short: "Mon", long: "Monday" },
  { short: "Tue", long: "Tuesday" },
  { short: "Wed", long: "Wednesday" },
  { short: "Thu", long: "Thursday" },
  { short: "Fri", long: "Friday" },
  { short: "Sat", long: "Saturday" },
] as const;

export const EVERY_DAY = 0b1111111;
const WORKDAYS = 0b0111110;
const WEEKEND = 0b1000001;

export function includesWeekday(activeDays: number, weekday: number) {
  return ((activeDays >> weekday) & 1) === 1;
}

export function toggleWeekday(activeDays: number, weekday: number) {
  return activeDays ^ (1 << weekday);
}

export function countWeekdays(activeDays: number) {
  return WEEKDAYS.filter((_, weekday) => includesWeekday(activeDays, weekday))
    .length;
}

export function describeWeekdays(activeDays: number) {
  if (activeDays === EVERY_DAY) return "Every day";
  if (activeDays === WORKDAYS) return "Weekdays";
  if (activeDays === WEEKEND) return "Weekends";
  return WEEKDAYS.filter((_, weekday) => includesWeekday(activeDays, weekday))
    .map(({ short }) => short)
    .join(", ");
}

/** The first planned day on or after the given one. Needs at least one weekday. */
export function firstPlannedDay(activeDays: number, from: Day): Day {
  let day = from;
  while (!includesWeekday(activeDays, weekdayOf(day))) day = addDays(day, 1);
  return day;
}
