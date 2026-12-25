import { ProgressRing } from "@/components/shared/progress-ring";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  addCounts,
  countedIn,
  loggedIn,
  rhythmPercent,
} from "@/features/logs/lib/counts";
import type { DaySummary } from "@/features/logs/queries";
import { countOf } from "@/lib/count-of";

import { rhythmTitle } from "../lib/rhythm-title";

type RhythmCardProps = { period: string; days: DaySummary[] };

export function RhythmCard({ period, days }: RhythmCardProps) {
  const total = addCounts(days);
  const percent = rhythmPercent(total);
  const activeDays = days.filter((day) => loggedIn(day) > 0).length;
  const easierDays = days.filter(({ isEasierDay }) => isEasierDay).length;

  return (
    <Card className="bg-linear-to-br from-health/60 to-focus/60">
      <CardHeader>
        <CardTitle>
          <h2>Overall Rhythm</h2>
        </CardTitle>
        <CardAction className="font-mono text-xs text-muted-foreground">
          {period}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 items-center gap-5">
        <ProgressRing percent={percent ?? 0}>
          {percent === null ? "–" : `${percent}%`}
        </ProgressRing>
        <div className="flex flex-col gap-1">
          <p className="text-base leading-snug font-semibold">
            {rhythmTitle(percent)}
          </p>
          <ul className="font-mono text-xs leading-5">
            <li>
              {percent === null
                ? "Nothing planned yet"
                : `${loggedIn(total)} of ${countedIn(total)} logged`}
            </li>
            <li>{countOf(activeDays, "active day")}</li>
            <li>{countOf(easierDays, "Easier Day")}</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
