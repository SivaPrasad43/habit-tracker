import { notFound } from "next/navigation";
import { z } from "zod";

import { Skeleton } from "@/components/ui/skeleton";
import { getUserClock } from "@/features/auth/queries";
import { getHabits } from "@/features/habits/queries";
import {
  getHabitEntries,
  getHabitStats,
  getIsEasierDay,
} from "@/features/logs/queries";
import { getTripsSince } from "@/features/travel/queries";
import { addDays, weekdayOf } from "@/lib/dates";

import { usualTime } from "../lib/usual-time";
import { HabitDetailView } from "./habit-detail-view";

const HISTORY_WEEKS = 26;

export async function HabitDetailScreen({ habitId }: { habitId: string }) {
  if (!z.uuid().safeParse(habitId).success) notFound();

  const { today, timezone } = await getUserClock();
  const thisSunday = addDays(today, -weekdayOf(today));
  const historyStart = addDays(thisSunday, -7 * (HISTORY_WEEKS - 1));

  const [habits, entries, stats, isEasierDay, trips] = await Promise.all([
    getHabits(),
    getHabitEntries(historyStart, today, habitId),
    getHabitStats(habitId),
    getIsEasierDay(today),
    getTripsSince(historyStart),
  ]);
  const habit = habits.find(({ id }) => id === habitId);
  if (!habit) notFound();

  return (
    <HabitDetailView
      habit={habit}
      savedEntries={entries}
      stats={stats}
      usualTime={usualTime(entries, timezone)}
      isEasierDay={isEasierDay}
      trips={trips}
      historyStart={historyStart}
      today={today}
      timezone={timezone}
    />
  );
}

export function HabitDetailSkeleton() {
  return (
    <>
      <Skeleton className="h-11 w-24 rounded-full" />
      <Skeleton className="h-36 rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((tile) => (
          <Skeleton key={tile} className="h-21 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-60 rounded-2xl" />
    </>
  );
}
