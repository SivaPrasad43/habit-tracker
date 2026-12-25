"use server";

import type { Route } from "next";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  type ActionResult,
  databaseFailure,
  failed,
  succeeded,
} from "@/lib/action-result";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

import { safeNextPath } from "./lib/safe-next-path";
import { requireUser } from "./queries";

export async function signInWithGoogle(formData: FormData) {
  const callbackUrl = new URL("/auth/callback", env.SITE_URL);
  callbackUrl.searchParams.set("next", safeNextPath(formData.get("next")));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl.href },
  });

  if (error) {
    console.error("Could not start Google sign-in", error);
    redirect("/login?error=failed");
  }
  redirect(data.url as Route);
}

export async function signOut() {
  const supabase = await createClient();
  // This device only; other devices stay signed in.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) console.error("Could not end the session", error);
  redirect("/login");
}

const timezoneSchema = z.string().min(1).max(64);

/** Stores the browser's timezone the first time it is seen. */
export async function saveInitialTimezone(timezone: string) {
  const user = await requireUser();
  const parsed = timezoneSchema.safeParse(timezone);
  if (!parsed.success) return;

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ timezone: parsed.data })
    .eq("id", user.id)
    .is("timezone", null);

  if (error) {
    console.error("Could not save the timezone", error);
    return;
  }
  refresh();
}

/** Postgres code for a failed check, here for a name the database does not know. */
const UNKNOWN_TIMEZONE = "23514";

export async function updateTimezone(timezone: string): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = timezoneSchema.safeParse(timezone);
  if (!parsed.success) return failed("Pick a timezone from the list.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ timezone: parsed.data })
    .eq("id", user.id);
  if (error?.code === UNKNOWN_TIMEZONE) {
    return failed("Cadence does not know that timezone. Pick one close by.");
  }
  if (error) return databaseFailure("save the timezone", error);

  refresh();
  return succeeded;
}
