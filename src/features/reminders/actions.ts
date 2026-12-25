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

import { clockSchema, type Device, deviceSchema } from "./schema";

/** Sends reminders to this browser from now on. */
export async function saveDevice(device: Device): Promise<ActionResult> {
  await requireUser();
  const parsed = deviceSchema.safeParse(device);
  if (!parsed.success) return failed("This browser is not supported.");

  const { endpoint, keys } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: endpoint,
    p_p256dh: keys.p256dh,
    p_auth: keys.auth,
  });
  if (error) return databaseFailure("turn on notifications", error);

  return succeeded;
}

export async function removeDevice(endpoint: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = deviceSchema.shape.endpoint.safeParse(endpoint);
  if (!parsed.success) return failed("This browser is not supported.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", parsed.data);
  if (error) return databaseFailure("turn off notifications", error);

  return succeeded;
}

/** Changes the time of a reminder that is already there. */
export async function moveReminder(
  habitId: string,
  remindAt: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const id = z.uuid().safeParse(habitId);
  const time = clockSchema.safeParse(remindAt);
  if (!id.success || !time.success) return failed("That time is not valid.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("habit_reminders")
    .update({ remind_at: time.data })
    .eq("user_id", user.id)
    .eq("habit_id", id.data);
  if (error) return databaseFailure("move the reminder", error);

  refresh();
  return succeeded;
}
