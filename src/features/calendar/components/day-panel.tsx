"use client";

import { CirclePlus } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORIES, type Category } from "@/features/habits/lib/categories";
import {
  DAY_WINDOW_KEYS,
  DAY_WINDOWS,
} from "@/features/habits/lib/day-windows";
import { LogToggle } from "@/features/logs/components/log-toggle";
import type { SetStatus } from "@/features/logs/hooks/use-habit-entries";
import { countLogged } from "@/features/logs/lib/entries";
import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

import type { CalendarDay, CalendarEntry } from "../lib/calendar-day";

type DayPanelProps = {
  selected: CalendarDay;
  today: Day;
  category: Category | null;
  /** False for someone who has not added any habit yet. */
  hasHabits: boolean;
  onSetStatus: SetStatus;
};

/** The habits of the picked day. Past days and today can be changed. */
export function DayPanel({
  selected,
  today,
  category,
  hasHabits,
  onSetStatus,
}: DayPanelProps) {
  const { day, entries } = selected;
  const isFuture = day > today;
  const badge = dayBadge(selected, today);

  return (
    <Card>
      <CardHeader>
        <CardDescription className="font-mono text-xs">
          {formatDay(day, { weekday: "short", month: "short", day: "numeric" })}
          {day === today && " · Today"}
        </CardDescription>
        <CardTitle>
          <h2
            aria-live="polite"
            className="font-heading text-2xl font-medium tracking-tight"
          >
            {isFuture
              ? `${entries.length} Planned`
              : `${countLogged(entries)} of ${entries.length} Logged`}
          </h2>
        </CardTitle>
        {badge && (
          <CardAction>
            <Badge
              variant="secondary"
              className={cn("h-6 px-3", badge.className)}
            >
              {badge.label}
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!hasHabits && <NoHabitsYet />}
        {hasHabits && entries.length === 0 && (
          <p className="rounded-lg bg-muted p-4 text-muted-foreground">
            {category
              ? `No ${CATEGORIES[category].label} habits on this day.`
              : "Nothing planned on this day."}
          </p>
        )}
        {entries.length > 0 && !isFuture && <WindowCounts entries={entries} />}
        {entries.length > 0 && (
          <ul className="flex flex-col gap-2">
            {entries.map((entry) => (
              <EntryRow
                key={entry.habitId}
                entry={entry}
                isFuture={isFuture}
                onSetStatus={onSetStatus}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function dayBadge(
  { day, entries, isEasierDay, isTravel }: CalendarDay,
  today: Day,
) {
  if (isTravel) return { label: "Trip" };
  if (isEasierDay) {
    return {
      label: "Easier Day",
      className: "bg-easier text-easier-foreground",
    };
  }
  if (countLogged(entries) > 0) {
    return {
      label: "Active Day",
      className: "bg-easier text-easier-foreground",
    };
  }
  if (entries.length === 0 || day > today) return null;
  return { label: day === today ? "Still open" : "Quiet Day" };
}

function WindowCounts({ entries }: { entries: CalendarEntry[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 rounded-lg bg-muted px-4 py-3">
      {DAY_WINDOW_KEYS.map((dayWindow) => {
        const inWindow = entries.filter(
          ({ habit }) => habit.dayWindow === dayWindow,
        );
        return (
          <div key={dayWindow}>
            <dt className="text-xs text-muted-foreground">
              {DAY_WINDOWS[dayWindow]}
            </dt>
            <dd className="font-mono text-xs">
              {countLogged(inWindow)} / {inWindow.length}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

type EntryRowProps = {
  entry: CalendarEntry;
  isFuture: boolean;
  onSetStatus: SetStatus;
};

function EntryRow({ entry, isFuture, onSetStatus }: EntryRowProps) {
  const { habit, status } = entry;

  return (
    <li
      className={cn(
        "flex min-h-15 items-center justify-between gap-2 rounded-lg px-4 py-2 transition-colors duration-150",
        status ? CATEGORIES[habit.category].className : "bg-muted",
      )}
    >
      <div className="min-w-0">
        <Link
          href={`/habits/${habit.id}` as Route}
          className="relative rounded-sm font-semibold break-words underline-offset-4 outline-none after:absolute after:inset-x-0 after:-inset-y-2 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
        >
          {habit.name}
        </Link>
        <p className="font-mono text-xs">{DAY_WINDOWS[habit.dayWindow]}</p>
      </div>
      {!isFuture && (
        <LogToggle
          label={habit.name}
          status={status}
          hasEasierVersion={habit.easierLabel !== ""}
          onChange={(next) => onSetStatus(entry, next)}
        />
      )}
    </li>
  );
}

function NoHabitsYet() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border bg-muted p-6 text-center">
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">No habits yet</h3>
        <p className="text-muted-foreground">
          Once you add your first habit, each day fills with category marks and
          counts.
        </p>
      </div>
      <Button variant="action" asChild>
        <Link href="/habits/new">
          <CirclePlus aria-hidden="true" />
          Create First Habit
        </Link>
      </Button>
    </div>
  );
}
