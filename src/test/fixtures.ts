import type { Habit } from "@/features/habits/queries";
import { type HabitEntry, NO_REFLECTION } from "@/features/logs/lib/entries";

export function testHabit(values: Partial<Habit> = {}): Habit {
  return {
    id: "breathwork",
    name: "Breathwork",
    category: "mind",
    icon: "wind",
    room: "Bed",
    dayWindow: "morning",
    targetLabel: "10 min",
    easierLabel: "3 min",
    activeDays: 127,
    remindAt: "",
    isArchived: false,
    ...values,
  };
}

/** A quiet day. Give it a status to make it a logged one. */
export function testEntry(values: Partial<HabitEntry> = {}): HabitEntry {
  const { day = "2026-12-23", status = null } = values;
  return {
    ...NO_REFLECTION,
    habitId: "breathwork",
    day,
    status,
    isQuiet: status === null,
    loggedAt: status && `${day}T07:30:00Z`,
    ...values,
  };
}
