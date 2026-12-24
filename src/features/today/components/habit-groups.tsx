"use client";

import type { Route } from "next";

import { HabitTile } from "@/features/habits/components/habit-tile";
import {
  DAY_WINDOW_KEYS,
  DAY_WINDOWS,
  type DayWindow,
} from "@/features/habits/lib/day-windows";
import { formatTime } from "@/lib/dates";

import { useToday } from "./today-provider";

export function HabitGroups() {
  return DAY_WINDOW_KEYS.map((dayWindow) => (
    <HabitGroup key={dayWindow} dayWindow={dayWindow} />
  ));
}

function HabitGroup({ dayWindow }: { dayWindow: DayWindow }) {
  const { habits, isEasierDay, timezone, log, undo } = useToday();
  const group = habits.filter((habit) => habit.dayWindow === dayWindow);
  if (group.length === 0) return null;

  const logged = group.filter(({ status }) => status !== null).length;
  const headingId = `${dayWindow}-habits`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id={headingId}
          className="font-heading text-2xl font-medium tracking-tight"
        >
          {DAY_WINDOWS[dayWindow]}
        </h2>
        <p className="font-mono text-xs text-muted-foreground">
          {logged} of {group.length}
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] sm:gap-4">
        {group.map((habit) => (
          <li key={habit.id} className="grid">
            <HabitTile
              habit={habit}
              loggedTime={
                habit.loggedAt && formatTime(new Date(habit.loggedAt), timezone)
              }
              isEasierDay={isEasierDay}
              href={`/habits/${habit.id}/edit` as Route}
              onLog={(status) => log(habit.id, status)}
              onUndo={() => undo(habit.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
