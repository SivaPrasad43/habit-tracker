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

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

/** Where someone stands on the 60-day journey, ready to show. */
export function journeyStatus({
  journeyDays,
  isComplete,
}: Pick<JourneyProgress, "journeyDays" | "isComplete">) {
  const day = isComplete
    ? JOURNEY_LENGTH
    : Math.min(journeyDays, JOURNEY_LENGTH);
  const index = LEVELS.findIndex(({ lastDay }) => day <= lastDay);
  const { name, lastDay } = LEVELS[index];
  const level = index + 1;

  let next = `${days(lastDay + 1 - day)} to Level ${level + 1}`;
  if (day === 0) next = "Log your first active day to start Level 1";
  else if (day === JOURNEY_LENGTH) next = "Journey complete";
  else if (level === LEVELS.length) {
    next = `${days(JOURNEY_LENGTH - day)} to the finish`;
  }

  return { day, level, name, next };
}
