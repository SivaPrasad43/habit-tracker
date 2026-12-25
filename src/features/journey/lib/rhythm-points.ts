import { addCounts, countedIn, type Counts } from "@/features/logs/lib/counts";

/** An Easier version keeps the rhythm going, for a little less than a full one. */
const EASIER_WEIGHT = 0.7;

export const RHYTHM_POINTS_DAYS = 14;

/**
 * 0 to 100: how much of what was planned got logged. Travel days and what is
 * still open today do not count against it. Null when nothing was planned.
 */
export function rhythmPoints(summaries: readonly Counts[]): number | null {
  const total = addCounts(summaries);
  const possible = countedIn(total);
  const earned = total.done + total.easier * EASIER_WEIGHT;
  return possible === 0 ? null : Math.round((earned / possible) * 100);
}

/** Someone new starts at 0. Later on, no plans means no value. */
export function describePoints(points: number | null, activeDays: number) {
  return points ?? (activeDays === 0 ? 0 : "–");
}
