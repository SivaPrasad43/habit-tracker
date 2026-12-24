import type { DaySummary } from "@/features/logs/queries";

/** An Easier version keeps the rhythm going, for a little less than a full one. */
const EASIER_WEIGHT = 0.7;

export const RHYTHM_POINTS_DAYS = 14;

/**
 * 0 to 100: how much of what was planned got logged. Travel days and what is
 * still open today do not count against it. Null when nothing was planned.
 */
export function rhythmPoints(
  summaries: readonly Pick<DaySummary, "done" | "easier" | "quiet">[],
): number | null {
  let earned = 0;
  let possible = 0;
  for (const { done, easier, quiet } of summaries) {
    earned += done + easier * EASIER_WEIGHT;
    possible += done + easier + quiet;
  }
  return possible === 0 ? null : Math.round((earned / possible) * 100);
}
