import type { DayWindow } from "@/features/habits/lib/day-windows";

/** The first open habit, taking the current part of the day first. */
export function nextHabit<
  T extends { dayWindow: DayWindow; status: string | null },
>(habits: readonly T[], currentWindow: DayWindow): T | undefined {
  const open = habits.filter(({ status }) => status === null);
  return open.find(({ dayWindow }) => dayWindow === currentWindow) ?? open[0];
}
