import { countLogged, type HabitEntry } from "@/features/logs/lib/entries";

const RHYTHM_DAYS = 10;

/** The days that were logged or passed quietly. Trips and an open today are neither. */
export function countedDays(entries: readonly HabitEntry[]) {
  return entries.filter(({ status, isQuiet }) => status !== null || isQuiet);
}

/** How many of the latest counted days were logged, for example 8 of 10. */
export function currentRhythm(entries: readonly HabitEntry[]) {
  const latest = countedDays(entries).slice(-RHYTHM_DAYS);
  return { logged: countLogged(latest), days: latest.length };
}
