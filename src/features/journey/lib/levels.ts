import { countOf } from "@/lib/count-of";

import type { JourneyProgress } from "../queries";

const LEVELS = [
  { name: "First Spark", lastDay: 7 },
  { name: "Morning Anchor", lastDay: 14 },
  { name: "Steady Ground", lastDay: 24 },
  { name: "Quiet Resilience", lastDay: 30 },
  { name: "Rhythm Keeper", lastDay: 38 },
  { name: "Deep Focus", lastDay: 46 },
  { name: "Second Nature", lastDay: 54 },
  { name: "60-Day Horizon", lastDay: 60 },
];

export const JOURNEY_LENGTH = 60;

type Progress = Pick<JourneyProgress, "journeyDays" | "isComplete">;

/** Where someone stands on the 60-day journey, ready to show. */
export function journeyStatus({ journeyDays, isComplete }: Progress) {
  const day = isComplete
    ? JOURNEY_LENGTH
    : Math.min(journeyDays, JOURNEY_LENGTH);
  const index = LEVELS.findIndex(({ lastDay }) => day <= lastDay);
  const { name, lastDay } = LEVELS[index];
  const level = index + 1;

  let next = `${countOf(lastDay + 1 - day, "day")} to Level ${level + 1}`;
  if (day === 0) next = "Log your first active day to start Level 1";
  else if (day === JOURNEY_LENGTH) next = "Journey complete";
  else if (level === LEVELS.length) {
    next = `${countOf(JOURNEY_LENGTH - day, "day")} to the finish`;
  }

  return { day, level, name, next };
}

/** The last day of the latest level that was finished, or null before the first. */
export function lastCheckpoint(progress: Progress): number | null {
  const { day } = journeyStatus(progress);
  return LEVELS.findLast(({ lastDay }) => lastDay <= day)?.lastDay ?? null;
}

/** The day each level is finished, in order. */
export const LEVEL_ENDS = LEVELS.map(({ lastDay }) => lastDay);

export const [FIRST_CHECKPOINT] = LEVEL_ENDS;

export type JourneyLevel = {
  level: number;
  name: string;
  firstDay: number;
  lastDay: number;
  state: "saved" | "current" | "locked";
  text: string;
};

/** Every level of the map, as it looks for someone. */
export function journeyLevels(progress: Progress): JourneyLevel[] {
  const { day, level: currentLevel } = journeyStatus(progress);

  return LEVELS.map(({ name, lastDay }, index) => {
    const level = index + 1;
    const firstDay = index === 0 ? 1 : LEVELS[index - 1].lastDay + 1;
    const shown = { level, name, firstDay, lastDay };

    if (level < currentLevel || day === JOURNEY_LENGTH) {
      return { ...shown, state: "saved", text: "Checkpoint saved" };
    }
    if (level === currentLevel) {
      const text = day === 0 ? "Up next" : `Current · Day ${day}`;
      return { ...shown, state: "current", text };
    }
    const text =
      level === currentLevel + 1
        ? `${countOf(firstDay - day, "day")} away`
        : `Unlocks Day ${firstDay}`;
    return { ...shown, state: "locked", text };
  });
}
