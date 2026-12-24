import { WEEKDAYS } from "@/features/habits/lib/weekdays";
import { cn } from "@/lib/utils";

import type { WeekdayCounts } from "../lib/weekly-pattern";

/** From top to bottom. */
const PARTS = [
  { key: "quiet", className: "bg-accent" },
  { key: "easier", className: "bg-easier" },
  { key: "done", className: "bg-lime" },
] as const;

const totalOf = ({ done, easier, quiet }: WeekdayCounts) =>
  done + easier + quiet;

/** One bar per weekday. Its height is how often the habit was planned then. */
export function WeeklyPatternChart({
  weekdays,
}: {
  weekdays: WeekdayCounts[];
}) {
  const highest = Math.max(...weekdays.map(totalOf));
  if (highest === 0) {
    return (
      <p className="text-muted-foreground">
        Shows which weekdays suit this habit, once a few have passed.
      </p>
    );
  }

  return (
    <ol className="grid flex-1 grid-cols-7 gap-2">
      {WEEKDAYS.map(({ short, long }, weekday) => {
        const counts = weekdays[weekday];
        const { done, easier, quiet } = counts;
        const text =
          totalOf(counts) > 0
            ? `${long}: ${done} done, ${easier} easier, ${quiet} quiet`
            : `${long}: not planned`;

        return (
          <li key={short} title={text} className="flex flex-col gap-2">
            <span className="sr-only">{text}</span>
            <span
              aria-hidden="true"
              className="flex min-h-28 flex-1 flex-col justify-end gap-0.5 border-b pb-0.5"
            >
              {PARTS.map(
                ({ key, className }) =>
                  counts[key] > 0 && (
                    <span
                      key={key}
                      className={cn("rounded-xs", className)}
                      style={{ height: `${(counts[key] / highest) * 100}%` }}
                    />
                  ),
              )}
            </span>
            <span
              aria-hidden="true"
              className="text-center font-mono text-xs text-muted-foreground"
            >
              {short.slice(0, 1)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
