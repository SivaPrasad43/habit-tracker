import {
  Flame,
  Leaf,
  type LucideIcon,
  Medal,
  MountainSnow,
  Plane,
  ShieldCheck,
} from "lucide-react";

import { countOf } from "@/lib/count-of";
import { type Day, formatDay } from "@/lib/dates";
import type { Enums } from "@/types/database";

export type BadgeKey = Enums<"badge_key">;

/** The day each badge was earned. The database decides when that is. */
export type EarnedBadges = ReadonlyMap<BadgeKey, Day>;

type BadgeLook = {
  name: string;
  icon: LucideIcon;
  /** Once it is earned. */
  className: string;
  /** What it takes: a day of the journey, or something to do. */
  goal: number | string;
};

const BADGES = {
  seven_day_fire: {
    name: "7 Day Fire",
    icon: Flame,
    className: "bg-lime text-lime-foreground",
    goal: 7,
  },
  twenty_one_day_save: {
    name: "21 Day Save",
    icon: ShieldCheck,
    className: "bg-health text-health-foreground",
    goal: 21,
  },
  easier_grace: {
    name: "Easier Grace",
    icon: Leaf,
    className: "bg-mind text-mind-foreground",
    goal: "Use an Easier Day",
  },
  thirty_day_hero: {
    name: "30 Day Hero",
    icon: Medal,
    className: "bg-focus text-focus-foreground",
    goal: 30,
  },
  travel_pro: {
    name: "Travel Pro",
    icon: Plane,
    className: "bg-body text-body-foreground",
    goal: "Log after a trip",
  },
  sixty_day_peak: {
    name: "60 Day Peak",
    icon: MountainSnow,
    className: "bg-lime text-lime-foreground",
    goal: 60,
  },
} satisfies Record<BadgeKey, BadgeLook>;

export const BADGE_KEYS = Object.keys(BADGES) as BadgeKey[];

export type ShownBadge = Omit<BadgeLook, "goal"> & {
  key: BadgeKey;
  isEarned: boolean;
  text: string;
};

/** Every badge, as it looks for someone on a day of the journey. */
export function shownBadges(
  earned: EarnedBadges,
  journeyDays: number,
): ShownBadge[] {
  return BADGE_KEYS.map((key) => {
    const { goal, ...look }: BadgeLook = BADGES[key];
    const earnedOn = earned.get(key);
    let text = typeof goal === "string" ? goal : "";
    if (earnedOn) {
      const date = formatDay(earnedOn, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      text = `Earned ${date}`;
    } else if (typeof goal === "number") {
      text = `${countOf(goal - journeyDays, "day")} away`;
    }
    return { ...look, key, isEarned: earnedOn !== undefined, text };
  });
}
