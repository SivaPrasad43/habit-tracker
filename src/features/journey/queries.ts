import "server-only";

import { cache } from "react";

import { requireUser } from "@/features/auth/queries";
import type { Day } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

import type { BadgeKey, EarnedBadges } from "./lib/badges";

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

/** The first day of the latest journey, or null before the first log. */
export async function getJourneyStart(): Promise<Day | null> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("journeys")
    .select("started_on")
    .eq("user_id", user.id)
    .order("started_on", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Could not load the journey", { cause: error });

  return data?.started_on ?? null;
}

export async function getEarnedBadges(): Promise<EarnedBadges> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_badges")
    .select("badge_key, earned_on")
    .eq("user_id", user.id);
  if (error) throw new Error("Could not load the badges", { cause: error });

  return new Map<BadgeKey, Day>(
    data.map(({ badge_key, earned_on }) => [badge_key, earned_on]),
  );
}
