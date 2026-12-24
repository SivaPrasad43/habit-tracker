"use client";

import type { DaySummary } from "@/features/logs/queries";
import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { stripDay, type StripDay } from "../lib/strip-day";
import { useToday } from "./today-provider";

const KINDS: Record<StripDay["kind"], string> = {
  logged: "border-transparent bg-lime text-lime-foreground",
  easier: "border-transparent bg-easier text-easier-foreground",
  today: "border-transparent bg-primary text-primary-foreground",
  travel: "border-dashed border-muted-foreground/50 text-muted-foreground",
  plain: "border-transparent text-muted-foreground",
};

const LEGEND = [
  { label: "Logged", className: "bg-lime" },
  { label: "Today", className: "bg-primary" },
  { label: "Easier", className: "bg-easier" },
  { label: "Trip", className: "border border-dashed border-muted-foreground" },
];

type WeekStripProps = { days: DaySummary[]; today: Day };

/** Today in the middle, with as many days on each side as the screen has room for. */
export function WeekStrip({ days, today }: WeekStripProps) {
  const { habits } = useToday();
  const middle = days.findIndex(({ day }) => day === today);
  const loggedToday = habits.filter(({ status }) => status !== null).length;

  return (
    <section
      aria-label="Your days"
      className="flex flex-col gap-3 rounded-2xl bg-muted p-3 sm:p-4"
    >
      <div className="flex items-center justify-between gap-4 text-xs">
        <p className="font-mono text-muted-foreground">
          {formatDay(today, { month: "short", year: "numeric" })}
        </p>
        <ul className="flex gap-3" aria-label="Legend">
          {LEGEND.map(({ label, className }) => (
            <li key={label} className="flex items-center gap-1.5 font-medium">
              <span className={cn("size-2.5 rounded-full", className)} />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <ol className="flex justify-between gap-1">
        {days.map((summary, index) => {
          const { day } = summary;
          const isToday = day === today;
          // Today follows the check-offs on screen, not the last page load.
          const { kind, text } = stripDay(
            isToday
              ? {
                  ...summary,
                  scheduled: habits.length,
                  done: loggedToday,
                  easier: 0,
                }
              : summary,
            today,
          );
          const distance = Math.abs(index - middle);

          return (
            <li
              key={day}
              aria-current={isToday ? "date" : undefined}
              className={cn(
                "flex max-w-16 flex-1 flex-col items-center gap-0.5 rounded-full border py-3 text-xs font-medium",
                distance > 3 && "max-sm:hidden",
                distance > 5 && "max-lg:hidden",
                KINDS[kind],
              )}
            >
              <span className="text-base leading-5 font-semibold">
                {formatDay(day, { day: "numeric" })}
              </span>
              <span>{formatDay(day, { weekday: "short" })}</span>
              <span className="font-mono">{text}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
