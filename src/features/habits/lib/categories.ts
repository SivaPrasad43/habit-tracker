import type { Enums } from "@/types/database";

export type Category = Enums<"habit_category">;

export const CATEGORIES = {
  health: {
    label: "Health",
    className: "bg-health text-health-foreground",
    markClassName: "bg-health-mark",
  },
  mind: {
    label: "Mind",
    className: "bg-mind text-mind-foreground",
    markClassName: "bg-mind-mark",
  },
  focus: {
    label: "Focus",
    className: "bg-focus text-focus-foreground",
    markClassName: "bg-focus-mark",
  },
  body: {
    label: "Body",
    className: "bg-body text-body-foreground",
    markClassName: "bg-body-mark",
  },
} satisfies Record<
  Category,
  { label: string; className: string; markClassName: string }
>;

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];
