import { BellRing, CalendarDays, Clock } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserClock } from "@/features/auth/queries";
import { DAY_WINDOWS } from "@/features/habits/lib/day-windows";
import { WEEKDAYS } from "@/features/habits/lib/weekdays";
import { getHabits, type Habit } from "@/features/habits/queries";
import { countedIn, loggedIn } from "@/features/logs/lib/counts";
import { getIsEasierDay } from "@/features/logs/queries";
import { MoveReminderButton } from "@/features/reminders/components/move-reminder-button";
import type { Trip } from "@/features/travel/lib/trips";
import { getTripsSince } from "@/features/travel/queries";
import { addDays, type Day, formatClock } from "@/lib/dates";

import {
  findSuggestions,
  nextWeekday,
  type ReminderGap,
  type TimingDip,
  type WeekdayDip,
} from "../lib/suggestions";
import { getHabitWeekdays, getUsualTimes } from "../queries";
import { PlanEasierDayButton } from "./plan-easier-day-button";

const WEEKS = 12;

/** Always looks at the same weeks, because a shorter range would be guessing. */
export async function Suggestions() {
  const { today } = await getUserClock();
  const from = addDays(today, 1 - 7 * WEEKS);
  const [habits, weekdays, usualTimes, trips] = await Promise.all([
    getHabits(),
    getHabitWeekdays(from, today),
    getUsualTimes(from, today),
    getTripsSince(today),
  ]);
  const suggestions = findSuggestions(habits, weekdays, usualTimes);

  return (
    <section aria-labelledby="suggestions" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2
          id="suggestions"
          className="font-heading text-2xl font-medium tracking-tight"
        >
          Gentle Suggestions
        </h2>
        <p className="font-mono text-xs text-muted-foreground">
          From your last {WEEKS} weeks
        </p>
      </div>
      {suggestions.length === 0 ? (
        <p className="rounded-2xl border bg-muted p-6 text-sm text-muted-foreground">
          Nothing stands out yet. When a habit slips on the same weekday for a
          few weeks, one part of the day goes less well, or a reminder comes at
          the wrong time, a small idea shows up here.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {suggestions.map((suggestion) => {
            switch (suggestion.kind) {
              case "reminder":
                return <ReminderCard key="reminder" gap={suggestion} />;
              case "timing":
                return <TimingCard key="timing" dip={suggestion} />;
              case "weekday":
                return (
                  <WeekdayCard
                    key={suggestion.habit.id}
                    dip={suggestion}
                    today={today}
                    trips={trips}
                  />
                );
            }
          })}
        </div>
      )}
    </section>
  );
}

export function SuggestionsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-7.5 w-56" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    </div>
  );
}

function ReminderCard({ gap }: { gap: ReminderGap }) {
  const { habit, usualAt, moveTo } = gap;

  return (
    <SuggestionCard
      icon={<BellRing className="size-4" aria-hidden="true" />}
      title={`${habit.name} · Reminder`}
      figure={`${formatClock(habit.remindAt)} vs ${formatClock(usualAt)}`}
      text={`Your reminder comes at ${formatClock(habit.remindAt)}, but you usually log this around ${formatClock(usualAt)}. A reminder right before is easier to act on.`}
    >
      <MoveReminderButton habit={habit} remindAt={moveTo} />
    </SuggestionCard>
  );
}

function TimingCard({ dip }: { dip: TimingDip }) {
  const { dayWindow, percent, otherPercent, habit } = dip;
  const other = dayWindow === "morning" ? "evening" : "morning";

  return (
    <SuggestionCard
      icon={<Clock className="size-4" aria-hidden="true" />}
      title={`Timing · ${DAY_WINDOWS[dayWindow]}s`}
      figure={`${percent}% vs ${otherPercent}%`}
      text={`${DAY_WINDOWS[other]} habits land ${otherPercent}% of the time, ${dayWindow} ones ${percent}%. Moving ${habit.name} to the ${other}, or making it smaller, could help.`}
    >
      <EditHabitButton habit={habit} label={`Edit ${habit.name}`} />
    </SuggestionCard>
  );
}

type WeekdayCardProps = { dip: WeekdayDip; today: Day; trips: Trip[] };

async function WeekdayCard({ dip, today, trips }: WeekdayCardProps) {
  const { habit, weekday, counts, otherPercent } = dip;
  const { long } = WEEKDAYS[weekday];
  const day = nextWeekday(weekday, today, trips);

  return (
    <SuggestionCard
      icon={<CalendarDays className="size-4" aria-hidden="true" />}
      title={`${habit.name} · ${long}s`}
      figure={`${loggedIn(counts)} of ${countedIn(counts)} logged`}
      text={
        habit.easierLabel
          ? `It lands ${otherPercent}% of the time on other days. On an Easier Day, "${habit.easierLabel}" is enough to keep it moving.`
          : `It lands ${otherPercent}% of the time on other days. An Easier version, small enough for a busy ${long}, could keep it moving.`
      }
    >
      {habit.easierLabel ? (
        <PlanEasierDayButton day={day} isOn={await getIsEasierDay(day)} />
      ) : (
        <EditHabitButton habit={habit} label="Add an Easier Version" />
      )}
    </SuggestionCard>
  );
}

function EditHabitButton({ habit, label }: { habit: Habit; label: string }) {
  return (
    <Button className="max-w-full" asChild>
      <Link href={`/habits/${habit.id}/edit` as Route}>
        <span className="truncate">{label}</span>
      </Link>
    </Button>
  );
}

type SuggestionCardProps = {
  icon: React.ReactNode;
  title: string;
  /** The numbers behind it. */
  figure: string;
  text: string;
  /** What to do about it. */
  children: React.ReactNode;
};

function SuggestionCard({
  icon,
  title,
  figure,
  text,
  children,
}: SuggestionCardProps) {
  return (
    <article className="flex flex-col items-start gap-4 rounded-2xl border bg-muted p-5 text-sm sm:p-6">
      <div className="flex w-full flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="flex items-center gap-2 text-base leading-snug font-semibold">
          {icon}
          {title}
        </h3>
        <p className="font-mono text-xs text-muted-foreground">{figure}</p>
      </div>
      <p className="flex-1 text-pretty text-muted-foreground">{text}</p>
      {children}
    </article>
  );
}
