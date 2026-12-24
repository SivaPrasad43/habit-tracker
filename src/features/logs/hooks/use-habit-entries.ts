"use client";

import { useOptimistic, useTransition } from "react";

import { type Trip, tripOn } from "@/features/travel/lib/trips";
import type { Day } from "@/lib/dates";
import { runAction } from "@/lib/run-action";

import { logHabit } from "../actions";
import { type HabitEntry, type LogStatus, NO_REFLECTION } from "../lib/entries";
import { removeLog } from "../lib/remove-log";

/** Sets a log, or removes it with null. */
export type SetStatus = (entry: HabitEntry, status: LogStatus | null) => void;

/**
 * Entries that can be changed on screen. A change shows at once and falls back
 * by itself if the server refuses it.
 */
export function useHabitEntries(
  savedEntries: HabitEntry[],
  { today, trips }: { today: Day; trips: readonly Trip[] },
) {
  const [, startTransition] = useTransition();
  const [entries, showChange] = useOptimistic(savedEntries, replaceEntry);

  const setStatus: SetStatus = (entry, status) => {
    const { habitId, day } = entry;
    startTransition(async () => {
      if (status) {
        showChange({
          ...entry,
          status,
          isQuiet: false,
          loggedAt: entry.loggedAt ?? new Date().toISOString(),
        });
        await runAction(() => logHabit({ habitId, day, status }));
      } else {
        showChange({
          ...entry,
          ...NO_REFLECTION,
          status,
          isQuiet: day < today && !tripOn(trips, day),
          loggedAt: null,
        });
        await removeLog(entry);
      }
    });
  };

  return { entries, setStatus };
}

function replaceEntry(entries: HabitEntry[], changed: HabitEntry) {
  const isChanged = ({ habitId, day }: HabitEntry) =>
    habitId === changed.habitId && day === changed.day;

  // A habit can also be logged on a day it was not planned.
  return entries.some(isChanged)
    ? entries.map((entry) => (isChanged(entry) ? changed : entry))
    : [...entries, changed];
}
