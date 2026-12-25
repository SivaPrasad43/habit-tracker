import { z } from "zod";

import { clockSchema } from "@/features/reminders/schema";

import { CATEGORY_KEYS } from "./lib/categories";
import { DAY_WINDOW_KEYS } from "./lib/day-windows";
import { HABIT_ICON_NAMES } from "./lib/icons";
import { EVERY_DAY } from "./lib/weekdays";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max + 1} characters`);

/** Used by the form and again on the server. Limits match the database. */
export const habitSchema = z.object({
  name: text(80).min(1, "Give your habit a name"),
  targetLabel: text(60).min(1, "Say what a full day looks like"),
  easierLabel: text(60),
  category: z.enum(CATEGORY_KEYS),
  icon: z.enum(HABIT_ICON_NAMES),
  dayWindow: z.enum(DAY_WINDOW_KEYS),
  room: text(40),
  activeDays: z.int().min(1, "Pick at least one day").max(EVERY_DAY),
  /** Empty without a reminder. */
  remindAt: clockSchema.or(z.literal("")),
});

export type HabitValues = z.infer<typeof habitSchema>;

export const NEW_HABIT: HabitValues = {
  name: "",
  targetLabel: "",
  easierLabel: "",
  category: "health",
  icon: "sparkles",
  dayWindow: "morning",
  room: "",
  activeDays: EVERY_DAY,
  remindAt: "",
};
