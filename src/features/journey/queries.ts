import "server-only";

import { cache } from "react";

import { requireUser } from "@/features/auth/queries";
import { createClient } from "@/lib/supabase/server";

export type JourneyProgress = {
  /** Days with at least one log, ever. */
  activeDays: number;
  /** The same, since the latest journey began. */
  journeyDays: number;
  isComplete: boolean;
};

export const getJourneyProgress = cache(async (): Promise<JourneyProgress> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_journey_progress").single();
  if (error) throw new Error("Could not load the journey", { cause: error });

  return {
    activeDays: data.active_days,
    journeyDays: data.journey_days,
    isComplete: data.is_complete,
  };
});
