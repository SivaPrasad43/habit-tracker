import "server-only";

import { cache } from "react";

import { requireUser } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

import { isHabitIconName } from "./lib/icons";
import type { HabitValues } from "./schema";

export type Habit = HabitValues & { id: string; isArchived: boolean };

/** Every habit, archived ones included, in the order they are shown. */
export const getHabits = cache(async (): Promise<Habit[]> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("habits")
    .select(
      `id, name, category, icon, room, day_window, target_label, easier_label,
       archived_on, habit_schedules!inner(active_days), habit_reminders(remind_at)`,
    )
    .eq("user_id", user.id)
    // The schedule that is current. A habit always has exactly one.
    .is("habit_schedules.effective_to", null)
    .order("day_window")
    .order("sort_order");
  if (error) throw new Error("Could not load the habits", { cause: error });

  return data.map((row) => ({
    id: row.id,
    name: row.name,
    category: row.category,
    icon: isHabitIconName(row.icon) ? row.icon : "sparkles",
    room: row.room ?? "",
    dayWindow: row.day_window,
    targetLabel: row.target_label,
    easierLabel: row.easier_label ?? "",
    activeDays: row.habit_schedules[0].active_days,
    // At most one. The database adds seconds, which are always zero.
    remindAt: row.habit_reminders[0]?.remind_at.slice(0, 5) ?? "",
    isArchived: row.archived_on !== null,
  }));
});
