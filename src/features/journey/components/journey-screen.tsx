import { Skeleton } from "@/components/ui/skeleton";
import { getProfile, getUserClock } from "@/features/auth/queries";
import { getHabits } from "@/features/habits/queries";
import { getDaySummaries } from "@/features/logs/queries";
import { addDays } from "@/lib/dates";

import { RHYTHM_POINTS_DAYS, rhythmPoints } from "../lib/rhythm-points";
import {
  getEarnedBadges,
  getJourneyProgress,
  getJourneyStart,
} from "../queries";
import { BadgesCard } from "./badges-card";
import { JourneyMap } from "./journey-map";
import { ProfileHeader } from "./profile-header";

export async function JourneyScreen() {
  const [{ displayName, avatarUrl }, { today }] = await Promise.all([
    getProfile(),
    getUserClock(),
  ]);
  const [progress, startedOn, badges, lastDays, habits] = await Promise.all([
    getJourneyProgress(),
    getJourneyStart(),
    getEarnedBadges(),
    getDaySummaries(addDays(today, 1 - RHYTHM_POINTS_DAYS), today),
    getHabits(),
  ]);

  return (
    <>
      <ProfileHeader
        name={displayName}
        avatarUrl={avatarUrl}
        progress={progress}
        startedOn={startedOn}
        points={rhythmPoints(lastDays)}
        badgeCount={badges.size}
      />
      <JourneyMap
        progress={progress}
        hasHabits={habits.some(({ isArchived }) => !isArchived)}
      />
      <BadgesCard earned={badges} journeyDays={progress.journeyDays} />
    </>
  );
}

export function JourneyScreenSkeleton() {
  return (
    <>
      <Skeleton className="h-40 rounded-2xl sm:h-28" />
      <Skeleton className="h-200 rounded-2xl sm:h-136" />
      <Skeleton className="h-88 rounded-2xl sm:h-48" />
    </>
  );
}
