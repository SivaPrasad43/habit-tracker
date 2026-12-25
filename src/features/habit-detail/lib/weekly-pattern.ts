import type { Counts } from "@/features/logs/lib/counts";
import type { HabitEntry } from "@/features/logs/lib/entries";
import { weekdayOf } from "@/lib/dates";

/** Adds up the counted days per weekday, starting on Sunday. */
export function weeklyPattern(entries: readonly HabitEntry[]): Counts[] {
  const weekdays = Array.from({ length: 7 }, () => ({
    done: 0,
    easier: 0,
    quiet: 0,
  }));
  for (const { day, status, isQuiet } of entries) {
    const counts = weekdays[weekdayOf(day)];
    if (status) counts[status] += 1;
    else if (isQuiet) counts.quiet += 1;
  }
  return weekdays;
}
