"use client";

import { CircleCheckBig, Leaf } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CATEGORIES } from "@/features/habits/lib/categories";
import { DAY_WINDOWS } from "@/features/habits/lib/day-windows";
import { describeChoice, logChoices } from "@/features/habits/lib/log-choices";
import { describeWeekdays } from "@/features/habits/lib/weekdays";
import type { Habit } from "@/features/habits/queries";
import type { SetStatus } from "@/features/logs/hooks/use-habit-entries";
import type { HabitEntry } from "@/features/logs/lib/entries";
import { formatClock, formatTime } from "@/lib/dates";
import { cn, ignoreDoubleClick } from "@/lib/utils";

type HabitHeroProps = {
  habit: Habit;
  usualTime: string | null;
  isEasierDay: boolean;
  isPlannedToday: boolean;
  todaysEntry: HabitEntry;
  timezone: string;
  onSetStatus: SetStatus;
};

/** The habit at a glance, with today's check-off. */
export function HabitHero({
  habit,
  usualTime,
  isEasierDay,
  isPlannedToday,
  todaysEntry,
  timezone,
  onSetStatus,
}: HabitHeroProps) {
  const { label, className } = CATEGORIES[habit.category];

  return (
    <section
      aria-label={habit.name}
      className={cn(
        "flex flex-col justify-between gap-5 rounded-2xl p-5 sm:p-6 md:flex-row md:items-center",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-mono text-xs">
          {[label, DAY_WINDOWS[habit.dayWindow], habit.room]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight break-words sm:text-5xl">
          {habit.name}
        </h1>
        <p className="text-sm">
          {[
            habit.targetLabel,
            habit.easierLabel && `Easier: ${habit.easierLabel}`,
            describeWeekdays(habit.activeDays),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {(usualTime || habit.remindAt) && (
          <p className="text-sm">
            {[
              habit.remindAt && `Reminder at ${formatClock(habit.remindAt)}.`,
              usualTime && `Usually logged around ${usualTime}.`,
            ]
              .filter(Boolean)
              .join(" ")}
          </p>
        )}
      </div>
      {habit.isArchived ? (
        <p className="text-sm font-medium">Archived. Its history stays.</p>
      ) : (
        <TodaysCheck
          habit={habit}
          isEasierDay={isEasierDay}
          isPlannedToday={isPlannedToday}
          entry={todaysEntry}
          timezone={timezone}
          onSetStatus={onSetStatus}
        />
      )}
    </section>
  );
}

type TodaysCheckProps = Pick<
  HabitHeroProps,
  "habit" | "isEasierDay" | "isPlannedToday" | "timezone" | "onSetStatus"
> & { entry: HabitEntry };

function TodaysCheck({
  habit,
  isEasierDay,
  isPlannedToday,
  entry,
  timezone,
  onSetStatus,
}: TodaysCheckProps) {
  const { status, loggedAt } = entry;
  const { main, other } = logChoices(habit, isEasierDay);

  return (
    <div className="flex shrink-0 flex-col gap-2 md:items-end">
      <div className="flex flex-wrap gap-2">
        <Button
          className="max-md:flex-1"
          aria-pressed={status !== null}
          onClick={ignoreDoubleClick(() =>
            onSetStatus(entry, status ? null : main.status),
          )}
        >
          {(status ?? main.status) === "easier" ? (
            <Leaf aria-hidden="true" />
          ) : (
            <CircleCheckBig aria-hidden="true" />
          )}
          {status ? "Undo Today" : "Mark as Complete"}
        </Button>
        {!status && other && (
          <Button
            variant="outline"
            className="max-w-full"
            onClick={ignoreDoubleClick(() => onSetStatus(entry, other.status))}
          >
            <span className="truncate">{describeChoice(other)}</span>
          </Button>
        )}
      </div>
      {status ? (
        <p className="font-mono text-xs">
          {status === "easier" ? "Easier version logged" : "Logged"}
          {loggedAt && ` at ${formatTime(new Date(loggedAt), timezone)}`}
        </p>
      ) : (
        !isPlannedToday && (
          <p className="font-mono text-xs">
            Not planned today. It still counts.
          </p>
        )
      )}
    </div>
  );
}
