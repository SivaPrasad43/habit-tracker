"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/features/auth/queries";
import {
  type ActionResult,
  databaseFailure,
  failed,
  succeeded,
} from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

import { habitSchema, type HabitValues } from "./schema";

const habitIdSchema = z.uuid();
const INVALID_HABIT = failed("That habit is not valid.");

/** Adds a habit, or changes the one with the given id. */
export async function saveHabit(
  values: HabitValues,
  habitId?: string,
): Promise<ActionResult> {
  await requireUser();
  const habit = habitSchema.safeParse(values);
  const id = habitIdSchema.optional().safeParse(habitId);
  if (!habit.success || !id.success) return INVALID_HABIT;

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_habit", {
    p_habit_id: id.data,
    p_name: habit.data.name,
    p_category: habit.data.category,
    p_day_window: habit.data.dayWindow,
    p_active_days: habit.data.activeDays,
    p_target_label: habit.data.targetLabel,
    p_icon: habit.data.icon,
    // Empty text means "none", which the database stores as null.
    p_easier_label: habit.data.easierLabel || undefined,
    p_room: habit.data.room || undefined,
    p_remind_at: habit.data.remindAt || undefined,
  });
  if (error) return databaseFailure("save the habit", error);

  refresh();
  return succeeded;
}

export async function archiveHabit(habitId: string): Promise<ActionResult> {
  await requireUser();
  const id = habitIdSchema.safeParse(habitId);
  if (!id.success) return INVALID_HABIT;

  const supabase = await createClient();
  const { error } = await supabase.rpc("archive_habit", {
    p_habit_id: id.data,
  });
  if (error) return databaseFailure("archive the habit", error);

  refresh();
  return succeeded;
}

export async function restoreHabit(habitId: string): Promise<ActionResult> {
  await requireUser();
  const id = habitIdSchema.safeParse(habitId);
  if (!id.success) return INVALID_HABIT;

  const supabase = await createClient();
  const { error } = await supabase.rpc("restore_habit", {
    p_habit_id: id.data,
  });
  if (error) return databaseFailure("restore the habit", error);

  refresh();
  return succeeded;
}

/** Deletes a habit with its whole history. There is no way back. */
export async function deleteHabit(habitId: string): Promise<ActionResult> {
  const user = await requireUser();
  const id = habitIdSchema.safeParse(habitId);
  if (!id.success) return INVALID_HABIT;

  const supabase = await createClient();
  const { error } = await supabase
    .from("habits")
    .delete()
    .eq("user_id", user.id)
    .eq("id", id.data);
  if (error) return databaseFailure("delete the habit", error);

  refresh();
  return succeeded;
}
