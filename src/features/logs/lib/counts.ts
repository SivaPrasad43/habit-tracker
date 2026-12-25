/**
 * Planned days by how they ended. Trips and what is still open today are in
 * none of them, so they never count against anyone.
 */
export type Counts = { done: number; easier: number; quiet: number };

export const loggedIn = ({ done, easier }: Counts) => done + easier;

export const countedIn = (counts: Counts) => loggedIn(counts) + counts.quiet;

export function addCounts(all: readonly Counts[]): Counts {
  const total = { done: 0, easier: 0, quiet: 0 };
  for (const { done, easier, quiet } of all) {
    total.done += done;
    total.easier += easier;
    total.quiet += quiet;
  }
  return total;
}

/**
 * 0 to 100: how much of what was planned got logged. An Easier version counts
 * in full. Null when nothing was planned.
 */
export function rhythmPercent(counts: Counts): number | null {
  const counted = countedIn(counts);
  return counted === 0 ? null : Math.round((loggedIn(counts) / counted) * 100);
}
