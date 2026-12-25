"use server";

import { revalidatePath } from "next/cache";

import { createClient, requireSession } from "@/lib/backend/server";

export async function saveReminder(remindAt: string, timezone: string) {
  if (!/^\d{2}:\d{2}$/.test(remindAt)) return { ok: false };
  const { user, token } = await requireSession();
  const backend = await createClient();

  const profile = await backend
    .from("profiles")
    .update({ timezone })
    .eq("id", user.id);
  if (profile.error)
    throw new Error("Could not save the timezone", { cause: profile.error });

  const reminder = await backend
    .from("reminders")
    .upsert(
      { user_id: user.id, remind_at: remindAt },
      { onConflict: "user_id" },
    );
  if (reminder.error)
    throw new Error("Could not save the reminder", { cause: reminder.error });

  // The function sets the alarm. If it cannot be reached, its daily check does.
  const response = await fetch(process.env.REMINDERS_URL!, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  }).catch((error) =>
    console.error("Could not reach the reminder function", error),
  );

  revalidatePath("/today");
  return { ok: response?.ok ?? false };
}

export async function saveDevice(device: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}) {
  const backend = await createClient();
  const { error } = await backend.rpc("save_push_subscription", {
    p_endpoint: device.endpoint,
    p_p256dh: device.keys.p256dh,
    p_auth: device.keys.auth,
  });
  if (error) throw new Error("Could not save the device", { cause: error });
  revalidatePath("/today");
}
