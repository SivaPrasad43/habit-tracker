import { Skeleton } from "@/components/ui/skeleton";

import { JOURNEY_LENGTH, journeyStatus } from "../lib/levels";
import { getJourneyProgress } from "../queries";

export async function JourneyCaption() {
  const { level, day } = journeyStatus(await getJourneyProgress());

  return (
    <>
      <span className="sm:hidden">
        Lv {level} · Day {day}/{JOURNEY_LENGTH}
      </span>
      <span className="max-sm:hidden">
        Level {level} · Day {day} of {JOURNEY_LENGTH}
      </span>
    </>
  );
}

export function JourneyCaptionSkeleton() {
  return <Skeleton className="block h-4 w-28" />;
}
