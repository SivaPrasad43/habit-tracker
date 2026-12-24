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

import { logKeySchema, logSchema, reflectionSchema } from "./schema";

// Whose habit it is and whether the day is allowed are checked by the database.

const INVALID_LOG = failed("That log is not valid.");

/**
 * Logs a habit for a day, or changes the log that is already there. What is
 * left out keeps its value, so changing the status never loses a note.
 */
export async function logHabit(
  input: z.input<typeof logSchema>,
): Promise<ActionResult> {
  await requireUser();
  const parsed = logSchema.safeParse(input);
  if (!parsed.success) return INVALID_LOG;
  const { habitId, day, status, loggedAt, effort, feeling, note } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("habit_logs").upsert(
    {
      habit_id: habitId,
      log_date: day,
      status,
      logged_at: loggedAt,
      effort,
      feeling,
      // Empty text means "none", which the database stores as null.
      note: note === undefined ? undefined : note || null,
    },
    { onConflict: "habit_id,log_date" },
  );
  if (error) return databaseFailure("log the habit", error);

  refresh();
  return succeeded;
}

export async function undoLog(
  input: z.input<typeof logKeySchema>,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = logKeySchema.safeParse(input);
  if (!parsed.success) return INVALID_LOG;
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

const savedReflectionSchema = logKeySchema.extend(reflectionSchema.shape);

/** Saves what someone wrote about a day that is already logged. */
export async function saveReflection(
  input: z.input<typeof savedReflectionSchema>,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = savedReflectionSchema.safeParse(input);
  if (!parsed.success) return failed("That note is not valid.");
  const { habitId, day, effort, feeling, note } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("habit_logs")
    .update({ effort, feeling, note: note || null })
    .eq("user_id", user.id)
    .eq("habit_id", habitId)
    .eq("log_date", day)
    .select("habit_id");
  if (error) return databaseFailure("save the note", error);
  if (data.length === 0) return failed("Log this day first, then add a note.");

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
