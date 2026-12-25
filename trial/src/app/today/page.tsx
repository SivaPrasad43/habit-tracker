import { Suspense } from "react";

import { createClient, requireSession } from "@/lib/backend/server";

import { DeviceButton } from "./device-button";
import { ReminderForm } from "./reminder-form";
import { SignOutButton } from "./sign-out-button";

type Profile = {
  display_name: string;
  avatar_url: string | null;
  timezone: string | null;
};

export default function TodayPage() {
  return (
    <>
      <h1>Today</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <Person />
      </Suspense>
    </>
  );
}

async function Person() {
  const { user, tookMs } = await requireSession();
  const startedAt = performance.now();
  const [profile, reminder, devices] = await Promise.all([
    getOrCreateProfile(user),
    getReminder(),
    countDevices(),
  ]);
  const dataMs = performance.now() - startedAt;

  return (
    <>
      <p>
        {profile.avatar_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatar_url} alt="" width={40} height={40} />
        )}{" "}
        Signed in as {profile.display_name} ({profile.timezone ?? "no timezone"}
        )
      </p>
      <section>
        <h2>Reminder</h2>
        <ReminderForm remindAt={reminder?.remind_at.slice(0, 5) ?? ""} />
        {reminder && <p>Next: {reminder.next_run_at}</p>}
        <DeviceButton />
        <p>{devices} devices get it.</p>
      </section>
      <section>
        <SignOutButton />
        <p>
          <small>
            Session {Math.round(tookMs)} ms, data {Math.round(dataMs)} ms,
            server up for {Math.round(process.uptime())} s
          </small>
        </p>
      </section>
    </>
  );
}

async function getOrCreateProfile(user: {
  id: string;
  name?: string;
  image?: string | null;
}): Promise<Profile> {
  const backend = await createClient();
  const read = () =>
    backend
      .from("profiles")
      .select("display_name, avatar_url, timezone")
      .eq("id", user.id)
      .maybeSingle<Profile>();

  const existing = await read();
  if (existing.error)
    throw new Error("Could not load the profile", { cause: existing.error });
  if (existing.data) return existing.data;

  // Two pages can get here at once at the first sign-in, so an existing row is fine.
  const { error } = await backend.from("profiles").upsert(
    {
      id: user.id,
      display_name: (user.name ?? "").slice(0, 80),
      avatar_url: user.image?.startsWith("https://") ? user.image : null,
    },
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) throw new Error("Could not create the profile", { cause: error });

  const created = await read();
  if (!created.data)
    throw new Error("The profile is missing", { cause: created.error });
  return created.data;
}

async function getReminder() {
  const backend = await createClient();
  const { data, error } = await backend
    .from("reminders")
    .select("remind_at, next_run_at")
    .maybeSingle<{ remind_at: string; next_run_at: string }>();
  if (error) throw new Error("Could not load the reminder", { cause: error });
  return data;
}

async function countDevices() {
  const backend = await createClient();
  const { count, error } = await backend
    .from("push_subscriptions")
    .select("endpoint", { count: "exact", head: true });
  if (error) throw new Error("Could not count the devices", { cause: error });
  return count ?? 0;
}
