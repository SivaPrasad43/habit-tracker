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

import { tripSchema, type TripValues } from "./schema";

/** Postgres code for breaking an exclusion constraint. */
const OVERLAP = "23P01";

/** Plans a trip, or changes the dates of the one with the given id. */
export async function saveTrip(
  values: TripValues,
  tripId?: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const trip = tripSchema.safeParse(values);
  const id = z.uuid().optional().safeParse(tripId);
  if (!trip.success || !id.success) return failed("Those dates are not valid.");

  const supabase = await createClient();
  const table = supabase.from("travel_periods");
  const dates = {
    start_date: trip.data.startDate,
    end_date: trip.data.endDate,
  };
  const { data, error } = id.data
    ? await table
        .update(dates)
        .eq("user_id", user.id)
        .eq("id", id.data)
        .select("id")
    : await table.insert(dates).select("id");
  if (error?.code === OVERLAP) {
    return failed("Those dates overlap another trip.");
  }
  if (error) return databaseFailure("save the trip", error);
  if (data.length === 0) return failed("That trip no longer exists.");

  refresh();
  return succeeded;
}

export async function deleteTrip(tripId: string): Promise<ActionResult> {
  const user = await requireUser();
  const id = z.uuid().safeParse(tripId);
  if (!id.success) return failed("That trip is not valid.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("travel_periods")
    .delete()
    .eq("user_id", user.id)
    .eq("id", id.data);
  if (error) return databaseFailure("remove the trip", error);

  refresh();
  return succeeded;
}
