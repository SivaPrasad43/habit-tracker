import type { Enums } from "@/types/database";

export type Category = Enums<"habit_category">;

export const CATEGORIES = {
  health: { label: "Health", className: "bg-health text-health-foreground" },
  mind: { label: "Mind", className: "bg-mind text-mind-foreground" },
  focus: { label: "Focus", className: "bg-focus text-focus-foreground" },
  body: { label: "Body", className: "bg-body text-body-foreground" },
} satisfies Record<Category, { label: string; className: string }>;

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];
