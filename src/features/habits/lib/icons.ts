import {
  BookOpen,
  Brain,
  Coffee,
  Dumbbell,
  Footprints,
  GlassWater,
  Mail,
  Moon,
  PersonStanding,
  Sparkles,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";

/** The key is what the database stores. */
export const HABIT_ICONS = {
  sparkles: { label: "Sparkles", icon: Sparkles },
  "book-open": { label: "Book", icon: BookOpen },
  footprints: { label: "Walk", icon: Footprints },
  dumbbell: { label: "Weights", icon: Dumbbell },
  "person-standing": { label: "Stretch", icon: PersonStanding },
  wind: { label: "Breath", icon: Wind },
  brain: { label: "Brain", icon: Brain },
  zap: { label: "Energy", icon: Zap },
  mail: { label: "Mail", icon: Mail },
  "glass-water": { label: "Water", icon: GlassWater },
  coffee: { label: "Cup", icon: Coffee },
  moon: { label: "Moon", icon: Moon },
} satisfies Record<string, { label: string; icon: LucideIcon }>;

export type HabitIconName = keyof typeof HABIT_ICONS;

export const HABIT_ICON_NAMES = Object.keys(HABIT_ICONS) as [
  HabitIconName,
  ...HabitIconName[],
];

export function isHabitIconName(name: string): name is HabitIconName {
  return name in HABIT_ICONS;
}
