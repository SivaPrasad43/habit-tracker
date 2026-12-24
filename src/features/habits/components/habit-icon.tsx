import { HABIT_ICONS, isHabitIconName } from "../lib/icons";

type HabitIconProps = { name: string; className?: string };

/** Decorative: the habit's name always stands next to it. */
export function HabitIcon({ name, className }: HabitIconProps) {
  const { icon: Icon } = HABIT_ICONS[isHabitIconName(name) ? name : "sparkles"];
  return <Icon className={className} aria-hidden="true" />;
}
