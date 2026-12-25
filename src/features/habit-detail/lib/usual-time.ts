import type { HabitEntry } from "@/features/logs/lib/entries";
import { dayIn, formatTime, minuteIn } from "@/lib/dates";

/** With fewer logs than this, one odd day would decide the answer. */
const FEWEST_LOGS = 5;

/**
 * The middle of the times this habit was logged, for example `07:30 AM`. Days
 * that were filled in later say nothing about when it was done.
 */
export function usualTime(
  entries: readonly HabitEntry[],
  timezone: string,
): string | null {
  const times = entries
    .flatMap(({ day, loggedAt }) => {
      const at = loggedAt ? new Date(loggedAt) : null;
      return at && dayIn(at, timezone) === day ? [at] : [];
    })
    .map((at) => ({ at, minute: minuteIn(at, timezone) }))
    .sort((a, b) => a.minute - b.minute);
  if (times.length < FEWEST_LOGS) return null;

  return formatTime(times[Math.floor(times.length / 2)].at, timezone);
}
