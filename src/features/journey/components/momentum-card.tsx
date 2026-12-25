import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { countOf } from "@/lib/count-of";

import { JOURNEY_LENGTH, journeyStatus } from "../lib/levels";
import { describePoints, RHYTHM_POINTS_DAYS } from "../lib/rhythm-points";
import type { JourneyProgress } from "../queries";

type MomentumCardProps = {
  progress: JourneyProgress;
  /** Null when there was nothing to log lately. */
  points: number | null;
};

export function MomentumCard({ progress, points }: MomentumCardProps) {
  const { activeDays } = progress;
  const { day, level, name, next } = journeyStatus(progress);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Momentum</h2>
        </CardTitle>
        <CardAction className="font-mono text-xs text-muted-foreground">
          {countOf(activeDays, "active day")}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-6">
        <p className="flex items-baseline gap-2">
          <span className="font-heading text-5xl font-medium tracking-tight">
            {describePoints(points, activeDays)}
          </span>
          <span className="text-muted-foreground">
            rhythm pts, last {RHYTHM_POINTS_DAYS} days
          </span>
        </p>
        <div className="flex flex-col gap-2">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="font-medium">
              Level {level} · {name}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              Day {day} of {JOURNEY_LENGTH}
            </span>
          </p>
          <div
            role="progressbar"
            aria-label="60-day journey"
            aria-valuenow={day}
            aria-valuemin={0}
            aria-valuemax={JOURNEY_LENGTH}
            className="h-2 overflow-hidden rounded-full bg-accent"
          >
            <div
              className="h-full rounded-full bg-moss"
              style={{ width: `${(day / JOURNEY_LENGTH) * 100}%` }}
            />
          </div>
          <p className="text-muted-foreground">{next}</p>
        </div>
      </CardContent>
    </Card>
  );
}
