import type { HeatmapDay } from "@/components/shared/heatmap";
import type { HabitEntry } from "@/features/logs/lib/entries";
import { type Trip, tripOn } from "@/features/travel/lib/trips";
import { addDays, type Day } from "@/lib/dates";

type HabitHeatmapRange = { from: Day; today: Day; trips: readonly Trip[] };

/** One cell per day, from the first day through today. */
export function habitHeatmap(
  entries: readonly HabitEntry[],
  { from, today, trips }: HabitHeatmapRange,
): HeatmapDay[] {
  const entryByDay = new Map(entries.map((entry) => [entry.day, entry]));
  const days: HeatmapDay[] = [];
  for (let day = from; day <= today; day = addDays(day, 1)) {
    days.push({ day, ...cell(entryByDay.get(day), day, trips) });
  }
  return days;
}

function cell(
  entry: HabitEntry | undefined,
  day: Day,
  trips: readonly Trip[],
): Omit<HeatmapDay, "day"> {
  if (entry?.status === "done") return { level: 3, text: "Done" };
  if (entry?.status === "easier") return { level: 1, text: "Easier" };
  if (entry?.isQuiet) return { level: 0, text: "Quiet" };
  if (tripOn(trips, day)) return { level: "off", text: "Trip" };
  return { level: "off", text: entry ? "Still open" : "Not planned" };
}
