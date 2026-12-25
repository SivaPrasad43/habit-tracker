import type { Category } from "@/features/habits/lib/categories";
import type { Habit } from "@/features/habits/queries";
import { countLogged, type HabitEntry } from "@/features/logs/lib/entries";
import { type Trip, tripOn } from "@/features/travel/lib/trips";
import type { Day } from "@/lib/dates";

export type CalendarEntry = HabitEntry & { habit: Habit };

export type CalendarDay = {
  day: Day;
  /** In the order habits are shown everywhere. */
  entries: CalendarEntry[];
  isEasierDay: boolean;
  isTravel: boolean;
};

type CalendarData = {
  days: readonly Day[];
  habits: readonly Habit[];
  entries: readonly HabitEntry[];
  easierDays: readonly Day[];
  trips: readonly Trip[];
};

export function calendarDays({
  days,
  habits,
  entries,
  easierDays,
  trips,
}: CalendarData): CalendarDay[] {
  const entriesByDay = new Map<Day, CalendarEntry[]>(
    days.map((day) => [day, []]),
  );
  const order = new Map(habits.map(({ id }, index) => [id, index]));
  for (const entry of entries) {
    const habit = habits[order.get(entry.habitId) ?? -1];
    if (habit) entriesByDay.get(entry.day)?.push({ ...entry, habit });
  }
  const byOrder = (a: CalendarEntry, b: CalendarEntry) =>
    (order.get(a.habitId) ?? 0) - (order.get(b.habitId) ?? 0);

  return [...entriesByDay].map(([day, dayEntries]) => ({
    day,
    entries: dayEntries.sort(byOrder),
    isEasierDay: easierDays.includes(day),
    isTravel: tripOn(trips, day) !== undefined,
  }));
}

/** The same day with only the habits of one category. Null keeps them all. */
export function inCategory(
  calendarDay: CalendarDay,
  category: Category | null,
): CalendarDay {
  if (!category) return calendarDay;
  return {
    ...calendarDay,
    entries: calendarDay.entries.filter(
      ({ habit }) => habit.category === category,
    ),
  };
}

export type DayLook = {
  kind: "complete" | "easier" | "partial" | "travel" | "plain";
  /** Short text for the cell. */
  text: string;
  /** What a screen reader says after the date. */
  description: string;
};

/** How a day looks in the month. A day without logs is never marked as missed. */
export function dayLook(
  { day, entries, isEasierDay, isTravel }: CalendarDay,
  today: Day,
): DayLook {
  const logged = countLogged(entries);
  const text = `${logged}/${entries.length}`;
  const description = `${logged} of ${entries.length} logged`;

  if (logged > 0) {
    if (isEasierDay) {
      return {
        kind: "easier",
        text: "Easier",
        description: `Easier Day, ${description}`,
      };
    }
    const kind = logged === entries.length ? "complete" : "partial";
    return { kind, text, description };
  }
  if (isTravel) {
    return { kind: "travel", text: "Paused", description: "paused for a trip" };
  }
  if (entries.length === 0) {
    return { kind: "plain", text: "–", description: "nothing planned" };
  }
  if (day > today) {
    return isEasierDay
      ? { kind: "easier", text: "Easier", description: "planned, Easier Day" }
      : { kind: "plain", text: "", description: "planned" };
  }
  if (day === today) return { kind: "plain", text, description };
  return { kind: "plain", text: "Quiet", description: "quiet" };
}
