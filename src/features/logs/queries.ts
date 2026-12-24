import "server-only";

import { cache } from "react";

import { requireUser } from "@/features/auth/queries";
import type { Category } from "@/features/habits/lib/categories";
import type { DayWindow } from "@/features/habits/lib/day-windows";
import type { Day } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database";

export type LogStatus = Enums<"log_status">;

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

export type DayHabit = {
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
