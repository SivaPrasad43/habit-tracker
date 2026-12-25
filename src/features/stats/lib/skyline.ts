import { type Category, CATEGORY_KEYS } from "@/features/habits/lib/categories";
import type { Habit } from "@/features/habits/queries";
import type { HabitEntry } from "@/features/logs/lib/entries";
import { addDays, type Day } from "@/lib/dates";

export const SKYLINE_DAYS = 7;

export type SkylineDay = {
  day: Day;
  planned: number;
  /** One item per logged habit, in the order of the categories. */
  logged: Category[];
};

/** The last seven days, today included, with what was logged on each. */
export function skyline(
  entries: readonly HabitEntry[],
  habits: readonly Pick<Habit, "id" | "category">[],
  today: Day,
): SkylineDay[] {
  const categories = new Map(habits.map(({ id, category }) => [id, category]));

  return Array.from({ length: SKYLINE_DAYS }, (_, index) => {
    const day = addDays(today, index - SKYLINE_DAYS + 1);
    const ofDay = entries.filter((entry) => entry.day === day);
    const logged = ofDay
      .filter(({ status }) => status !== null)
      .flatMap(({ habitId }) => categories.get(habitId) ?? [])
      .sort((a, b) => CATEGORY_KEYS.indexOf(a) - CATEGORY_KEYS.indexOf(b));
    return { day, planned: ofDay.length, logged };
  });
}

/**
 * How the notes of these days sound, for example `Calm · 2.4/5 effort`. Null
 * when nobody wrote any.
 */
export function describeMood(entries: readonly HabitEntry[]): string | null {
  const efforts = entries.flatMap(({ effort }) => effort ?? []);
  const feelings = entries.flatMap(({ feeling }) => feeling ?? []);
  const parts: string[] = [];

  if (feelings.length > 0) parts.push(mostCommon(feelings));
  if (efforts.length > 0) {
    const average = efforts.reduce((sum, n) => sum + n, 0) / efforts.length;
    parts.push(`${average.toFixed(1)}/5 effort`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

/** The first one wins a tie. */
function mostCommon(values: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].reduce((best, next) =>
    next[1] > best[1] ? next : best,
  )[0];
}
