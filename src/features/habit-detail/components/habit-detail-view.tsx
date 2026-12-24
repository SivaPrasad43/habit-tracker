"use client";

import { Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BackButton } from "@/components/shared/back-button";
import { Heatmap } from "@/components/shared/heatmap";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RestoreButton } from "@/features/habits/components/habit-actions";
import type { Habit } from "@/features/habits/queries";
import { useHabitEntries } from "@/features/logs/hooks/use-habit-entries";
import {
  countLogged,
  type HabitEntry,
  NO_REFLECTION,
} from "@/features/logs/lib/entries";
import type { HabitStats } from "@/features/logs/queries";
import type { Trip } from "@/features/travel/lib/trips";
import { countOf } from "@/lib/count-of";
import type { Day } from "@/lib/dates";

import { habitHeatmap } from "../lib/habit-heatmap";
import { countedDays, currentRhythm } from "../lib/rhythm";
import { weeklyPattern } from "../lib/weekly-pattern";
import { HabitHero } from "./habit-hero";
import { HabitHistory } from "./habit-history";
import { ReflectionCard } from "./reflection-card";
import { StatusLegend } from "./status-legend";
import { WeeklyPatternChart } from "./weekly-pattern-chart";

type HabitDetailViewProps = {
  habit: Habit;
  /** From the start of the history through today, oldest first. */
  savedEntries: HabitEntry[];
  stats: HabitStats;
  usualTime: string | null;
  isEasierDay: boolean;
  trips: Trip[];
  historyStart: Day;
  today: Day;
  timezone: string;
};

export function HabitDetailView({
  habit,
  savedEntries,
  stats,
  usualTime,
  isEasierDay,
  trips,
  historyStart,
  today,
  timezone,
}: HabitDetailViewProps) {
  const { entries, setStatus } = useHabitEntries(savedEntries, {
    today,
    trips,
  });
  const [pickedDay, setPickedDay] = useState<Day | null>(null);

  const latestFirst = entries.toReversed();
  const selected =
    latestFirst.find(({ day }) => day === pickedDay) ??
    latestFirst.find(({ status }) => status !== null) ??
    latestFirst[0];
  const plannedToday = entries.find(({ day }) => day === today);
  const counted = countedDays(entries);
  const rhythm = currentRhythm(entries);

  return (
    <>
      <div className="-mb-2 flex items-center justify-between gap-4">
        <BackButton />
        {habit.isArchived ? (
          <RestoreButton habit={habit} />
        ) : (
          <Button variant="outline" asChild>
            <Link href={`/habits/${habit.id}/edit`}>
              <Pencil aria-hidden="true" />
              Edit Habit
            </Link>
          </Button>
        )}
      </div>

      <HabitHero
        habit={habit}
        usualTime={usualTime}
        isEasierDay={isEasierDay}
        isPlannedToday={plannedToday !== undefined}
        todaysEntry={
          plannedToday ?? {
            ...NO_REFLECTION,
            habitId: habit.id,
            day: today,
            status: null,
            isQuiet: false,
            loggedAt: null,
          }
        }
        timezone={timezone}
        onSetStatus={setStatus}
      />

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Current rhythm" className="bg-mind/60">
          {rhythm.days > 0
            ? `${rhythm.logged} of last ${countOf(rhythm.days, "day")}`
            : "No days yet"}
        </Stat>
        <Stat label="Best rhythm" className="bg-health/60">
          {countOf(stats.bestRun, "day")}
        </Stat>
        <Stat label="Total active days" className="bg-focus/60">
          {countOf(stats.activeDays, "day")}
        </Stat>
        <Stat label="Easier version used" className="bg-body/60">
          {countOf(stats.easierDays, "day")}
        </Stat>
      </dl>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>26-Week Momentum</h2>
            </CardTitle>
            <CardDescription className="font-mono text-xs max-sm:col-span-full">
              {counted.length > 0
                ? `${countLogged(counted)} of ${countOf(counted.length, "day")} · ${Math.round((countLogged(counted) / counted.length) * 100)}%`
                : "Fills in as days go by"}
            </CardDescription>
            <CardAction className="max-sm:col-span-full max-sm:col-start-1 max-sm:row-span-1 max-sm:row-start-3 max-sm:justify-self-start max-sm:pt-1">
              <StatusLegend />
            </CardAction>
          </CardHeader>
          {/* The reversed row makes a narrow screen start at the latest weeks. */}
          <CardContent
            role="region"
            aria-label="26-week history"
            tabIndex={0}
            className="-my-2 flex flex-row-reverse overflow-x-auto py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          >
            <div className="min-w-130 flex-1">
              <Heatmap
                label={`${habit.name}, day by day`}
                days={habitHeatmap(entries, {
                  from: historyStart,
                  today,
                  trips,
                })}
                today={today}
                showMonths
              />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Weekly Pattern</h2>
            </CardTitle>
            <CardDescription className="font-mono text-xs">
              Last 26 weeks
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            <WeeklyPatternChart weekdays={weeklyPattern(entries)} />
          </CardContent>
        </Card>
      </div>

      {selected && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <HabitHistory
            entries={latestFirst}
            hasEasierVersion={habit.easierLabel !== ""}
            selectedDay={selected.day}
            today={today}
            timezone={timezone}
            onSelect={setPickedDay}
            onSetStatus={setStatus}
          />
          <ReflectionCard
            // Another day is another note.
            key={selected.day}
            entry={selected}
            timezone={timezone}
          />
        </div>
      )}
    </>
  );
}

type StatProps = {
  label: string;
  className: string;
  children: React.ReactNode;
};

function Stat({ label, className, children }: StatProps) {
  return (
    <div className={`flex flex-col gap-1 rounded-2xl p-4 ${className}`}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="font-heading text-xl font-medium tracking-tight sm:text-2xl">
        {children}
      </dd>
    </div>
  );
}
