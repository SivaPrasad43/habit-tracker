import { Skeleton } from "@/components/ui/skeleton";
import { getUserClock } from "@/features/auth/queries";
import { getHabits } from "@/features/habits/queries";
import { getEasierDays, getHabitEntries } from "@/features/logs/queries";
import { getTripsSince } from "@/features/travel/queries";

import { daysIn, monthOf, parseMonth } from "../lib/month";
import { CalendarView } from "./calendar-view";

/** `month` comes from the address bar, so it can be anything. */
export async function CalendarScreen({ month: asked }: { month: unknown }) {
  const { today } = await getUserClock();
  const month = parseMonth(asked) ?? monthOf(today);
  const days = daysIn(month);
  const [firstDay, lastDay] = [days[0], days[days.length - 1]];

  const [entries, habits, easierDays, trips] = await Promise.all([
    getHabitEntries(firstDay, lastDay),
    getHabits(),
    getEasierDays(firstDay, lastDay),
    getTripsSince(firstDay < today ? firstDay : today),
  ]);

  return (
    <CalendarView
      month={month}
      today={today}
      savedEntries={entries}
      habits={habits}
      easierDays={easierDays}
      trips={trips}
    />
  );
}

export function CalendarScreenSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-9 w-60 sm:h-12 sm:w-80" />
      </div>
      <Skeleton className="h-17 rounded-2xl" />
      <div className="grid items-start gap-6 lg:grid-cols-[1.9fr_1fr]">
        <Skeleton className="h-96 rounded-2xl sm:h-140" />
        <Skeleton className="h-120 rounded-2xl" />
      </div>
    </>
  );
}
