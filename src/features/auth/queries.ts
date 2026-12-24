import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/** The signed-in user, or a redirect to the login page. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) redirect("/login");

  return { id: data.claims.sub, email: data.claims.email ?? null };
});

export type Profile = {
  displayName: string;
  email: string | null;
  avatarUrl: string | null;
  /** Null until the browser has reported it. */
  timezone: string | null;
};

export const getProfile = cache(async (): Promise<Profile> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, avatar_url, timezone")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error("Could not load the profile", { cause: error });
  // The account was deleted while its session was still valid.
  if (!data) redirect("/login");

  return {
    displayName: data.display_name,
    email: user.email,
    avatarUrl: data.avatar_url,
    timezone: data.timezone,
  };
});
