import { Suspense } from "react";

import {
  Heatmap,
  HeatmapLegend,
  HeatmapScroller,
} from "@/components/shared/heatmap";
import { PageHeader } from "@/components/shared/page-header";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserClock } from "@/features/auth/queries";
import { getHabits } from "@/features/habits/queries";
import { getJourneyProgress } from "@/features/journey/queries";
import { heatmapDay } from "@/features/logs/lib/heatmap-day";
import { getDaySummaries, getHabitEntries } from "@/features/logs/queries";
import { addDays, startOfWeeks } from "@/lib/dates";

import { parseRange, rangesOn } from "../lib/ranges";
import { SKYLINE_DAYS } from "../lib/skyline";
import { getCategoryCounts } from "../queries";
import { CategoryCard } from "./category-card";
import { RangeSwitch } from "./range-switch";
import { RhythmCard } from "./rhythm-card";
import { SkylineCard } from "./skyline-card";
import { Suggestions, SuggestionsSkeleton } from "./suggestions";
import { UNLOCK_DAYS, UnlockBanner } from "./unlock-banner";

const HEATMAP_WEEKS = 26;

/** `range` comes from the address bar, so it can be anything. */
export async function StatsScreen({ range: asked }: { range: unknown }) {
  const { today } = await getUserClock();
  const ranges = rangesOn(today);
  const rangeKey = parseRange(asked);
  const { firstDay, period } = ranges[rangeKey];
  const heatmapStart = startOfWeeks(today, HEATMAP_WEEKS);

  const [summaries, categories, lastDays, habits, { activeDays }] =
    await Promise.all([
      // One read for the ring and the heatmap, whichever starts earlier.
      getDaySummaries(firstDay < heatmapStart ? firstDay : heatmapStart, today),
      getCategoryCounts(firstDay, today),
      getHabitEntries(addDays(today, 1 - SKYLINE_DAYS), today),
      getHabits(),
      getJourneyProgress(),
    ]);
  const isUnlocked = activeDays >= UNLOCK_DAYS;

  return (
    <>
      <PageHeader
        eyebrow="Long-term rhythm"
        title="Stats & Insights"
        description="Trips and what is still open today never count against you."
      >
        <RangeSwitch ranges={ranges} current={rangeKey} />
      </PageHeader>

      {!isUnlocked && (
        <UnlockBanner
          activeDays={activeDays}
          hasHabits={habits.some(({ isArchived }) => !isArchived)}
        />
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <RhythmCard
          period={period}
          days={summaries.filter(({ day }) => day >= firstDay)}
        />
        <CategoryCard categories={categories} />
        <SkylineCard entries={lastDays} habits={habits} today={today} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{HEATMAP_WEEKS}-Week Activity</h2>
          </CardTitle>
          <CardDescription>
            How much of each day got logged, across all habits.
          </CardDescription>
          <CardAction>
            <HeatmapLegend />
          </CardAction>
        </CardHeader>
        <CardContent>
          <HeatmapScroller label={`${HEATMAP_WEEKS}-week activity`}>
            <Heatmap
              label={`Habits logged per day over ${HEATMAP_WEEKS} weeks`}
              days={summaries
                .filter(({ day }) => day >= heatmapStart)
                .map(heatmapDay)}
              today={today}
              showMonths
            />
          </HeatmapScroller>
        </CardContent>
      </Card>

      {isUnlocked && (
        <Suspense fallback={<SuggestionsSkeleton />}>
          <Suggestions />
        </Suspense>
      )}
    </>
  );
}

export function StatsScreenSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-9 w-64 sm:h-12 sm:w-88" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((card) => (
          <Skeleton key={card} className="h-68 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-60 rounded-2xl" />
    </>
  );
}
