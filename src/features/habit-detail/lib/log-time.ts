import type { HabitEntry } from "@/features/logs/lib/entries";
import { type Day, dayIn, formatDay, formatTime } from "@/lib/dates";

type LogTimeOptions = { today: Day; timezone: string };

/** One line about when a day was logged, or why it was not. */
export function describeLogTime(
  { day, status, isQuiet, loggedAt }: HabitEntry,
  { today, timezone }: LogTimeOptions,
): string {
  if (!status || !loggedAt) {
    if (isQuiet) return "Quiet day";
    return day === today ? "Still open" : "On a trip";
  }

  const at = new Date(loggedAt);
  const loggedOn = dayIn(at, timezone);
  // A time alone would look like it was logged on the day itself.
  return loggedOn === day
    ? `Logged ${formatTime(at, timezone)}`
    : `Added on ${formatDay(loggedOn, { month: "short", day: "numeric" })}`;
}
