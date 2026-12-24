import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Heatmap, HeatmapLegend } from "@/components/shared/heatmap";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile, getUserClock } from "@/features/auth/queries";
import { getHabits } from "@/features/habits/queries";
import { MomentumCard } from "@/features/journey/components/momentum-card";
import {
  RHYTHM_POINTS_DAYS,
  rhythmPoints,
} from "@/features/journey/lib/rhythm-points";
import { getJourneyProgress } from "@/features/journey/queries";
import { heatmapDay } from "@/features/logs/lib/heatmap-day";
import {
  getDaySummaries,
  getHabitsForDay,
  getIsEasierDay,
} from "@/features/logs/queries";
import { TravelBanner } from "@/features/travel/components/travel-banner";
import { tripOn } from "@/features/travel/lib/trips";
import { getTripsSince } from "@/features/travel/queries";
import { addDays, formatDay, hourIn, weekdayOf } from "@/lib/dates";

import { currentWindow, greeting } from "../lib/greeting";
import { ComebackBanner } from "./comeback-banner";
import { FirstHabit } from "./first-habit";
import { HabitGroups } from "./habit-groups";
import { TodayProvider } from "./today-provider";
import { UpNextCard } from "./up-next-card";
import { WeekStrip } from "./week-strip";

const HEATMAP_WEEKS = 12;
/** Days shown before and after today in the strip. */
const STRIP_REACH = 7;

export async function TodayScreen() {
  const [{ displayName }, { now, timezone, today }] = await Promise.all([
    getProfile(),
    getUserClock(),
  ]);
  const yesterday = addDays(today, -1);
  const thisSunday = addDays(today, -weekdayOf(today));
  const heatmapStart = addDays(thisSunday, -7 * (HEATMAP_WEEKS - 1));

  const [
    summaries,
    todaysHabits,
    yesterdaysHabits,
    isEasierDay,
    progress,
    allHabits,
    trips,
  ] = await Promise.all([
    getDaySummaries(heatmapStart, addDays(today, STRIP_REACH)),
    getHabitsForDay(today),
    getHabitsForDay(yesterday),
    getIsEasierDay(today),
    getJourneyProgress(),
    getHabits(),
    getTripsSince(today),
  ]);

  const todayIndex = summaries.findIndex(({ day }) => day === today);
  const untilToday = summaries.slice(0, todayIndex + 1);
  // Nothing is quiet on a travel day, so there is nothing to come back to.
  const quietYesterday = summaries[todayIndex - 1].isTravel
    ? []
    : yesterdaysHabits.filter(({ status }) => status === null);
  const hour = hourIn(now, timezone);
  const trip = tripOn(trips, today);

  return (
    <TodayProvider
      day={today}
      timezone={timezone}
      isEasierDay={isEasierDay}
      habits={todaysHabits}
    >
      <PageHeader
        eyebrow={formatDay(today, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
        title={greeting(hour, displayName)}
      />
      <WeekStrip
        days={summaries.slice(todayIndex - STRIP_REACH)}
        today={today}
      />

      {trip && <TravelBanner trip={trip} />}
      {todaysHabits.length > 0 ? (
        <>
          {!trip && <UpNextCard currentWindow={currentWindow(hour)} />}
          <HabitGroups />
        </>
      ) : allHabits.some(({ isArchived }) => !isArchived) ? (
        !trip && (
          <EmptyState
            title="Nothing planned today"
            description="None of your habits fall on this day. Enjoy the space."
          />
        )
      ) : (
        <FirstHabit />
      )}
      {allHabits.length > 0 && (
        <Button variant="link" className="-my-4 self-start px-0" asChild>
          <Link href="/habits">See all habits</Link>
        </Button>
      )}

      {quietYesterday.length > 0 && (
        <ComebackBanner
          key={quietYesterday[0].id}
          habit={quietYesterday[0]}
          others={quietYesterday.length - 1}
          day={yesterday}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
        <MomentumCard
          progress={progress}
          points={rhythmPoints(untilToday.slice(-RHYTHM_POINTS_DAYS))}
        />
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>{HEATMAP_WEEKS}-Week Rhythm</h2>
            </CardTitle>
            <CardAction>
              <HeatmapLegend />
            </CardAction>
          </CardHeader>
          <CardContent>
            <Heatmap
              label={`Habits logged per day over ${HEATMAP_WEEKS} weeks`}
              days={untilToday.map(heatmapDay)}
              today={today}
            />
          </CardContent>
        </Card>
      </div>
    </TodayProvider>
  );
}

export function TodayScreenSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-9 w-72 sm:h-12" />
      </div>
      <Skeleton className="h-34 rounded-2xl" />
      <Skeleton className="h-28 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((tile) => (
          <Skeleton key={tile} className="h-21 rounded-2xl sm:h-33" />
        ))}
      </div>
    </>
  );
}
