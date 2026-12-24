import "server-only";

import { requireUser } from "@/features/auth/queries";
import type { Day } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

import type { Trip } from "./lib/trips";

/** Trips that end on or after a day, planned ones included, in order. */
export async function getTripsSince(from: Day): Promise<Trip[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("travel_periods")
    .select("id, start_date, end_date")
    .eq("user_id", user.id)
    .gte("end_date", from)
    .order("start_date");
  if (error) throw new Error("Could not load the trips", { cause: error });

  return data.map(({ id, start_date, end_date }) => ({
    id,
    startDate: start_date,
    endDate: end_date,
  }));
}
