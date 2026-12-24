import type { HeatLevel, HeatmapDay } from "@/components/shared/heatmap";

import type { DaySummary } from "../queries";

function heatLevel(logged: number, scheduled: number): HeatLevel {
  if (logged === 0) return 0;
  if (logged === scheduled) return 3;
  return logged / scheduled >= 0.5 ? 2 : 1;
}

/** A day's counts as a heatmap cell. */
export function heatmapDay(summary: DaySummary): HeatmapDay {
  const { day, scheduled, isTravel } = summary;
  const logged = summary.done + summary.easier;

  let text = `${logged} of ${scheduled}`;
  if (logged === 0 && isTravel) text = "Trip";
  else if (scheduled === 0) text = "Nothing planned";

  return { day, level: heatLevel(logged, scheduled), text };
}
