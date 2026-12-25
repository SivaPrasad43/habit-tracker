import type { HabitValues } from "./schema";
import { EVERY_DAY } from "./lib/weekdays";

/** When to be reminded is personal, so a template leaves that open. */
export type HabitTemplate = Omit<HabitValues, "remindAt">;

/** Ideas shown above the New Habit form. */
export const HABIT_TEMPLATES: readonly HabitTemplate[] = [
  {
    name: "Read",
    targetLabel: "15 pages",
    easierLabel: "2 pages",
    category: "mind",
    icon: "book-open",
    dayWindow: "evening",
    room: "Couch",
    activeDays: EVERY_DAY,
  },
  {
    name: "Sunlight Walk",
    targetLabel: "15 min",
    easierLabel: "3 min outside",
    category: "body",
    icon: "footprints",
    dayWindow: "morning",
    room: "Outside",
    activeDays: EVERY_DAY,
  },
  {
    name: "Inbox Reset",
    targetLabel: "Inbox at zero",
    easierLabel: "3 emails",
    category: "focus",
    icon: "mail",
    dayWindow: "morning",
    room: "Desk",
    activeDays: 0b0111110,
  },
  {
    name: "Magnesium and Tea",
    targetLabel: "1 cup",
    easierLabel: "Just the tea",
    category: "health",
    icon: "coffee",
    dayWindow: "evening",
    room: "Kitchen",
    activeDays: EVERY_DAY,
  },
];

/** One-tap first habits for someone who has none yet. */
export const STARTER_HABITS: readonly HabitTemplate[] = [
  {
    name: "Hydrate",
    targetLabel: "500 ml",
    easierLabel: "1 glass",
    category: "health",
    icon: "glass-water",
    dayWindow: "morning",
    room: "Kitchen",
    activeDays: EVERY_DAY,
  },
  {
    name: "Breathwork",
    targetLabel: "10 min",
    easierLabel: "3 min",
    category: "mind",
    icon: "wind",
    dayWindow: "morning",
    room: "Bed",
    activeDays: EVERY_DAY,
  },
  {
    name: "Evening Journal",
    targetLabel: "1 page",
    easierLabel: "1 line",
    category: "mind",
    icon: "book-open",
    dayWindow: "evening",
    room: "Couch",
    activeDays: EVERY_DAY,
  },
];
