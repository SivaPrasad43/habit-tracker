import type { Enums } from "@/types/database";

export type DayWindow = Enums<"day_window">;

export const DAY_WINDOWS = {
  morning: "Morning",
  evening: "Evening",
} satisfies Record<DayWindow, string>;

export const DAY_WINDOW_KEYS = Object.keys(DAY_WINDOWS) as DayWindow[];
