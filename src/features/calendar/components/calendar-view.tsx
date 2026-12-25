"use client";

import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/shared/page-header";
import type { Category } from "@/features/habits/lib/categories";
import type { Habit } from "@/features/habits/queries";
import { useHabitEntries } from "@/features/logs/hooks/use-habit-entries";
import { countLogged, type HabitEntry } from "@/features/logs/lib/entries";
import { TravelCard } from "@/features/travel/components/travel-card";
import { type Trip, tripsBetween } from "@/features/travel/lib/trips";
import { countOf } from "@/lib/count-of";
import { type Day, formatDay } from "@/lib/dates";

import { calendarDays, inCategory } from "../lib/calendar-day";
import {
  daysIn,
  firstDayOf,
  type Month,
  monthOf,
  nearestDayIn,
} from "../lib/month";
import { CalendarLegend } from "./calendar-legend";
import { CategoryFilter } from "./category-filter";
import { DayPanel } from "./day-panel";
import { MonthGrid } from "./month-grid";
import { MonthNav } from "./month-nav";

type CalendarViewProps = {
  month: Month;
  today: Day;
  savedEntries: HabitEntry[];
  habits: Habit[];
  easierDays: Day[];
  trips: Trip[];
};

export function CalendarView({
  month,
  today,
  savedEntries,
  habits,
  easierDays,
  trips,
}: CalendarViewProps) {
  const { entries, setStatus } = useHabitEntries(savedEntries, {
    today,
    trips,
  });
  const [category, setCategory] = useState<Category | null>(null);
  const [pickedDay, setPickedDay] = useState(today);
  // After moving to another month, the picked day is no longer on screen.
  const selectedDay = nearestDayIn(
    month,
    monthOf(pickedDay) === month ? pickedDay : today,
  );

  const allDays = calendarDays({
    days: daysIn(month),
    habits,
    entries,
    easierDays,
    trips,
  });
  const days = allDays.map((day) => inCategory(day, category));
  const selected = days.find(({ day }) => day === selectedDay) ?? days[0];

  const activeDays = allDays.filter((day) => countLogged(day.entries) > 0);
  const travelDays = allDays.filter(({ isTravel }) => isTravel);
  const lastDay = allDays[allDays.length - 1].day;
  const tripsThisMonth = tripsBetween(trips, firstDayOf(month), lastDay);

  return (
    <>
      <PageHeader
        eyebrow={
          month === monthOf(today) ? (
            "Monthly rhythm"
          ) : (
            <Link
              href="/calendar"
              scroll={false}
              className="relative rounded-sm font-medium text-foreground underline underline-offset-4 outline-none after:absolute after:inset-x-0 after:-inset-y-3 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Back to this month
            </Link>
          )
        }
        title={formatDay(firstDayOf(month), { month: "long", year: "numeric" })}
        description={`${countOf(activeDays.length, "active day")}, ${countOf(easierDays.length, "Easier Day")} and ${countOf(travelDays.length, "Travel day")} this month. Pick any day to see or log its habits.`}
      >
        <MonthNav month={month} />
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border bg-muted p-3 sm:rounded-full sm:px-4">
        <CategoryFilter category={category} onChange={setCategory} />
        <CalendarLegend />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.9fr_1fr]">
        <MonthGrid
          days={days}
          today={today}
          selectedDay={selected.day}
          onSelect={setPickedDay}
        />
        <div className="flex flex-col gap-6">
          <DayPanel
            selected={selected}
            today={today}
            category={category}
            hasHabits={habits.length > 0}
            onSetStatus={setStatus}
          />
          <TravelCard
            trips={trips.filter(
              (trip) => trip.endDate >= today || tripsThisMonth.includes(trip),
            )}
            mainTrip={tripsThisMonth[0]}
          />
        </div>
      </div>
    </>
  );
}
