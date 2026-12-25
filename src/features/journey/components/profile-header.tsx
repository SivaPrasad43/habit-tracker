import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { UserAvatar } from "@/features/auth/components/user-avatar";
import { countOf } from "@/lib/count-of";
import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { BADGE_KEYS } from "../lib/badges";
import { FIRST_CHECKPOINT, journeyStatus, lastCheckpoint } from "../lib/levels";
import { describePoints, RHYTHM_POINTS_DAYS } from "../lib/rhythm-points";
import type { JourneyProgress } from "../queries";

type ProfileHeaderProps = {
  name: string;
  avatarUrl: string | null;
  progress: JourneyProgress;
  /** Null when no journey was ever started. */
  startedOn: Day | null;
  /** Null when there was nothing to log lately. */
  points: number | null;
  badgeCount: number;
};

export function ProfileHeader({
  name,
  avatarUrl,
  progress,
  startedOn,
  points,
  badgeCount,
}: ProfileHeaderProps) {
  const { activeDays, journeyDays } = progress;
  const { level, name: levelName } = journeyStatus(progress);
  const checkpoint = lastCheckpoint(progress);
  const hasStarted = journeyDays > 0;

  const facts = [
    countOf(activeDays, "active day"),
    checkpoint
      ? `Checkpoint saved at Day ${checkpoint}`
      : `First checkpoint at Day ${FIRST_CHECKPOINT}`,
  ];
  // A journey outlives its logs when those are all removed again.
  if (hasStarted && startedOn) {
    const date = formatDay(startedOn, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    facts.push(`Started ${date}`);
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <UserAvatar
            name={name}
            avatarUrl={avatarUrl}
            className="size-14 bg-accent text-lg"
          />
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="font-heading text-3xl font-semibold tracking-tight wrap-anywhere">
                {name}
              </h1>
              <Badge
                variant={hasStarted ? "default" : "secondary"}
                className={cn(hasStarted && "bg-lime text-lime-foreground")}
              >
                Level {level} · {levelName}
              </Badge>
            </div>
            <p className="text-pretty text-muted-foreground">
              {facts.join(" · ")}
            </p>
          </div>
        </div>
        <dl className="flex shrink-0 gap-8">
          <Figure
            label="Momentum"
            hint={`Rhythm points, last ${RHYTHM_POINTS_DAYS} days`}
          >
            {describePoints(points, activeDays)}
            {points !== null || activeDays === 0 ? " pts" : ""}
          </Figure>
          <Figure label="Badges">
            {badgeCount} / {BADGE_KEYS.length}
          </Figure>
        </dl>
      </CardContent>
    </Card>
  );
}

type FigureProps = { label: string; hint?: string; children: React.ReactNode };

function Figure({ label, hint, children }: FigureProps) {
  return (
    <div className="flex flex-col gap-0.5" title={hint}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-heading text-2xl font-medium tracking-tight">
        {children}
      </dd>
    </div>
  );
}
