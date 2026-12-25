import "server-only";

import { requireUser } from "@/features/auth/queries";
import type { Category } from "@/features/habits/lib/categories";
import type { Counts } from "@/features/logs/lib/counts";
import type { Day } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

import type { HabitWeekday, UsualTime } from "./lib/suggestions";

export type CategoryCounts = Counts & { category: Category };

/** Categories without anything planned or logged in the range are left out. */
export async function getCategoryCounts(
  from: Day,
  to: Day,
): Promise<CategoryCounts[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_category_stats", {
    p_from: from,
    p_to: to,
  });
  if (error) throw new Error("Could not load the categories", { cause: error });

  return data;
}

/** At most seven rows per habit, however long the range is. */
export async function getHabitWeekdays(
  from: Day,
  to: Day,
): Promise<HabitWeekday[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_habit_weekdays", {
    p_from: from,
    p_to: to,
  });
  if (error) throw new Error("Could not load the weekdays", { cause: error });

  return data.map(({ habit_id, ...counts }) => ({
    ...counts,
    habitId: habit_id,
  }));
}

/** When habits with a reminder usually get logged. */
export async function getUsualTimes(from: Day, to: Day): Promise<UsualTime[]> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_usual_log_times", {
    p_from: from,
    p_to: to,
  });
  if (error)
    throw new Error("Could not load the usual times", { cause: error });

  return data.map(({ habit_id, usual_minute, logs }) => ({
    habitId: habit_id,
    minute: usual_minute,
    logs,
  }));
}
