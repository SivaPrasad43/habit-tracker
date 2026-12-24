import type { DayWindow } from "@/features/habits/lib/day-windows";

const EVENING_STARTS = 17;

export function currentWindow(hour: number): DayWindow {
  return hour < EVENING_STARTS ? "morning" : "evening";
}

export function greeting(hour: number, displayName: string) {
  let partOfDay = "evening";
  if (hour < 12) partOfDay = "morning";
  else if (hour < EVENING_STARTS) partOfDay = "afternoon";

  const firstName = displayName.trim().split(/\s+/)[0];
  return `Good ${partOfDay}${firstName ? `, ${firstName}` : ""}`;
}
