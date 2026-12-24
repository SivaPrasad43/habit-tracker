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

// Whose habit it is and whether the day is allowed are checked by the database.

const logSchema = z.object({
  habitId: z.uuid(),
  day: z.iso.date(),
  status: z.enum(["done", "easier"]),
  note: z.string().trim().min(1).max(1000).optional(),
});

/** Logs a habit for a day, or changes the log that is already there. */
export async function logHabit(
  input: z.input<typeof logSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = logSchema.safeParse(input);
  if (!parsed.success) return failed("That log is not valid.");
  const { habitId, day, status, note } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("habit_logs").upsert(
    {
      habit_id: habitId,
      log_date: day,
      status,
      logged_at: new Date().toISOString(),
      ...(note && { note }),
    },
    { onConflict: "habit_id,log_date" },
  );
  if (error) return databaseFailure("log the habit", error);

  refresh();
  return succeeded;
}

const undoSchema = logSchema.pick({ habitId: true, day: true });

export async function undoLog(
  input: z.input<typeof undoSchema>,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = undoSchema.safeParse(input);
  if (!parsed.success) return failed("That log is not valid.");
  const { habitId, day } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase
    .from("habit_logs")
    .delete()
    .eq("user_id", user.id)
    .eq("habit_id", habitId)
    .eq("log_date", day);
  if (error) return databaseFailure("undo the log", error);

  refresh();
  return succeeded;
}

const easierDaySchema = z.object({ day: z.iso.date(), isOn: z.boolean() });

export async function setEasierDay(
  input: z.input<typeof easierDaySchema>,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = easierDaySchema.safeParse(input);
  if (!parsed.success) return failed("That day is not valid.");
  const { day, isOn } = parsed.data;

  const supabase = await createClient();
  const table = supabase.from("easier_days");
  const { error } = isOn
    ? await table.upsert(
        { day },
        { onConflict: "user_id,day", ignoreDuplicates: true },
      )
    : await table.delete().eq("user_id", user.id).eq("day", day);
  if (error) return databaseFailure("change the easier day", error);

  refresh();
  return succeeded;
}
