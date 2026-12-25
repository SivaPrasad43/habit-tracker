import type { Enums } from "@/types/database";

export type Category = Enums<"habit_category">;

export const CATEGORIES = {
  health: {
    label: "Health",
    className: "bg-health text-health-foreground",
    markClassName: "bg-health-mark",
    barClassName: "border-health-mark bg-health",
  },
  mind: {
    label: "Mind",
    className: "bg-mind text-mind-foreground",
    markClassName: "bg-mind-mark",
    barClassName: "border-mind-mark bg-mind",
  },
  focus: {
    label: "Focus",
    className: "bg-focus text-focus-foreground",
    markClassName: "bg-focus-mark",
    barClassName: "border-focus-mark bg-focus",
  },
  body: {
    label: "Body",
    className: "bg-body text-body-foreground",
    markClassName: "bg-body-mark",
    barClassName: "border-body-mark bg-body",
  },
} satisfies Record<
  Category,
  {
    label: string;
    className: string;
    markClassName: string;
    /** For charts. Needs a border. */
    barClassName: string;
  }
>;

export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];
