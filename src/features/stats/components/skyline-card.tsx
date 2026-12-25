import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORIES, CATEGORY_KEYS } from "@/features/habits/lib/categories";
import type { Habit } from "@/features/habits/queries";
import type { HabitEntry } from "@/features/logs/lib/entries";
import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { describeMood, skyline, type SkylineDay } from "../lib/skyline";

type SkylineCardProps = {
  /** Of the last seven days. */
  entries: HabitEntry[];
  habits: Habit[];
  today: Day;
};

/** One block per logged habit, stacked per day. */
export function SkylineCard({ entries, habits, today }: SkylineCardProps) {
  const days = skyline(entries, habits, today);
  const highest = Math.max(1, ...days.map(({ logged }) => logged.length));
  const mood = describeMood(entries);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Weekly Skyline</h2>
        </CardTitle>
        <CardDescription className="font-mono text-xs">
          Last 7 days
        </CardDescription>
        {mood && (
          <CardAction>
            <Badge className="h-6 bg-easier px-3 text-easier-foreground">
              {mood}
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <ol className="grid flex-1 grid-cols-7 gap-2">
          {days.map((skylineDay) => {
            const { day, logged } = skylineDay;
            const text = describeDay(skylineDay);
            return (
              <li key={day} title={text} className="flex flex-col gap-1.5">
                <span className="sr-only">{text}</span>
                <span
                  aria-hidden="true"
                  className="flex min-h-28 flex-1 flex-col-reverse gap-0.5 border-b pb-0.5"
                >
                  {logged.map((category, index) => (
                    <span
                      key={index}
                      className={cn(
                        "max-h-5 rounded-xs border",
                        CATEGORIES[category].barClassName,
                      )}
                      // Less the gap, so that a full stack still fits.
                      style={{ height: `calc(${100 / highest}% - 2px)` }}
                    />
                  ))}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "self-center rounded-full px-1.5 font-mono text-xs leading-5",
                    day === today
                      ? "bg-lime text-lime-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {formatDay(day, { weekday: "narrow" })}
                </span>
              </li>
            );
          })}
        </ol>
        <ul
          aria-label="Legend"
          className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"
        >
          {CATEGORY_KEYS.map((key) => (
            <li key={key} className="flex items-center gap-1.5">
              <span
                className={cn(
                  "size-3 rounded-xs border",
                  CATEGORIES[key].barClassName,
                )}
              />
              {CATEGORIES[key].label}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/** For example `Tue, Dec 22: 3 of 6 logged, 2 Health, 1 Mind`. */
function describeDay({ day, planned, logged }: SkylineDay) {
  const date = formatDay(day, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  if (planned === 0) return `${date}: nothing planned`;

  const perCategory = CATEGORY_KEYS.flatMap((key) => {
    const count = logged.filter((category) => category === key).length;
    return count > 0 ? [`${count} ${CATEGORIES[key].label}`] : [];
  });
  return [
    `${date}: ${logged.length} of ${planned} logged`,
    ...perCategory,
  ].join(", ");
}
