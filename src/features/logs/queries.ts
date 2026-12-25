import "server-only";

import { cache } from "react";

import { requireUser } from "@/features/auth/queries";
import type { Category } from "@/features/habits/lib/categories";
import type { DayWindow } from "@/features/habits/lib/day-windows";
import type { Day } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

import type { HabitEntry, LogStatus, Reflection } from "./lib/entries";

export type DaySummary = {
  day: Day;
  /** Planned or logged. */
  scheduled: number;
  done: number;
  easier: number;
  /** Planned, passed and not logged. Never today, never while travelling. */
  quiet: number;
  isEasierDay: boolean;
  isTravel: boolean;
};

/** One entry for every day in the range, including empty ones. */
export async function getDaySummaries(
  from: Day,
  to: Day,
): Promise<DaySummary[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_day_summaries", {
    p_from: from,
    p_to: to,
  });
  if (error) throw new Error("Could not load the days", { cause: error });

  return data.map(({ is_easier_day, is_travel, ...counts }) => ({
    ...counts,
    isEasierDay: is_easier_day,
    isTravel: is_travel,
  }));
}

/** The API returns at most this many rows at once, and does not say when it stops short. */
const PAGE_SIZE = 1000;

/** Every habit and day in the range that was planned or logged, oldest first. */
export async function getHabitEntries(
  from: Day,
  to: Day,
  habitId?: string,
): Promise<HabitEntry[]> {
  await requireUser();
  const supabase = await createClient();
  const entries: HabitEntry[] = [];

  while (true) {
    const { data, error } = await supabase
      .rpc("get_habit_entries", {
        p_from: from,
        p_to: to,
        p_habit_id: habitId,
      })
      .range(entries.length, entries.length + PAGE_SIZE - 1);
    if (error) throw new Error("Could not load the history", { cause: error });

    for (const { habit_id, is_quiet, logged_at, ...entry } of data) {
      entries.push({
        ...entry,
        habitId: habit_id,
        isQuiet: is_quiet,
        loggedAt: logged_at,
      });
    }
    if (data.length < PAGE_SIZE) return entries;
  }
}

export type HabitStats = {
  activeDays: number;
  easierDays: number;
  /** Most logged days without a quiet one in between. */
  bestRun: number;
};

/** All-time numbers of one habit. */
export async function getHabitStats(habitId: string): Promise<HabitStats> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("get_habit_stats", { p_habit_id: habitId })
    .single();
  if (error) throw new Error("Could not load the numbers", { cause: error });

  return {
    activeDays: data.active_days,
    easierDays: data.easier_days,
    bestRun: data.best_run,
  };
}

export type DayHabit = Reflection & {
  id: string;
  name: string;
  category: Category;
  icon: string;
  room: string | null;
  dayWindow: DayWindow;
  targetLabel: string;
  easierLabel: string | null;
  /** Null while nothing is logged. */
  status: LogStatus | null;
  loggedAt: string | null;
};

/** Habits planned or logged on a day, in the order they are shown. */
export async function getHabitsForDay(day: Day): Promise<DayHabit[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_habits_for_day", {
    p_day: day,
  });
  if (error) throw new Error("Could not load the habits", { cause: error });

  return data.map((row) => ({
    id: row.habit_id,
    name: row.name,
    category: row.category,
    icon: row.icon,
    room: row.room,
    dayWindow: row.day_window,
    targetLabel: row.target_label,
    easierLabel: row.easier_label,
    status: row.status,
    loggedAt: row.logged_at,
    effort: row.effort,
    feeling: row.feeling,
    note: row.note,
  }));
}

export const getIsEasierDay = cache(async (day: Day): Promise<boolean> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("easier_days")
    .select("day")
    .eq("user_id", user.id)
    .eq("day", day)
    .maybeSingle();
  if (error) throw new Error("Could not load the easier day", { cause: error });

  return data !== null;
});

/** The Easier Days in a range. */
export async function getEasierDays(from: Day, to: Day): Promise<Day[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("easier_days")
    .select("day")
    .eq("user_id", user.id)
    .gte("day", from)
    .lte("day", to);
  if (error)
    throw new Error("Could not load the easier days", { cause: error });

  return data.map(({ day }) => day);
}
