// Sends the reminders that are due. Woken by the timer in the database, see
// supabase/migrations/20261225200000_reminders.sql.
import { createClient } from "@supabase/supabase-js";
import { generateRequestDetails, type PushSubscription } from "web-push";

import { type DueHabit, reminderMessage } from "./message.ts";

/** One person. */
type DueReminder = {
  habits: DueHabit[];
  is_easier_day: boolean;
  devices: PushSubscription[];
};
type Delivery = { device: PushSubscription; payload: string };
type Outcome = "sent" | "gone" | "failed";

/** A device that stays offline for longer than this misses the reminder. */
const KEEP_FOR_SECONDS = 60 * 60;
const GIVE_UP_AFTER_MS = 10_000;
const SENT_AT_ONCE = 50;

/** Postgres code for a caller without permission. */
const WRONG_TOKEN = "42501";

function setting(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

const vapidDetails = {
  subject: setting("VAPID_SUBJECT"),
  publicKey: setting("VAPID_PUBLIC_KEY"),
  privateKey: setting("VAPID_PRIVATE_KEY"),
};
const database = createClient(
  setting("SUPABASE_URL"),
  JSON.parse(setting("SUPABASE_SECRET_KEYS")).default,
  { auth: { persistSession: false } },
);

Deno.serve(async (request) => {
  // Anybody can reach this address. The database checks that the timer is calling.
  const { data, error } = await database.rpc("claim_due_reminders", {
    p_token: request.headers.get("X-Reminder-Token"),
  });
  if (error?.code === WRONG_TOKEN) return new Response(null, { status: 401 });
  if (error) {
    console.error("Could not claim the reminders", error);
    return new Response(null, { status: 500 });
  }

  const deliveries = (data as DueReminder[]).flatMap(
    ({ habits, is_easier_day, devices }): Delivery[] => {
      const payload = JSON.stringify(reminderMessage(habits, is_easier_day));
      return devices.map((device) => ({ device, payload }));
    },
  );

  const counts: Record<Outcome, number> = { sent: 0, gone: 0, failed: 0 };
  for (let start = 0; start < deliveries.length; start += SENT_AT_ONCE) {
    const batch = deliveries.slice(start, start + SENT_AT_ONCE);
    for (const outcome of await Promise.all(batch.map(deliver))) {
      counts[outcome] += 1;
    }
  }
  return Response.json(counts);
});

/** Never throws, so one device cannot stop the others. */
async function deliver({ device, payload }: Delivery): Promise<Outcome> {
  // The rest of the address is private to the device and stays out of the logs.
  const { host } = new URL(device.endpoint);
  try {
    const { method, headers, body } = generateRequestDetails(device, payload, {
      vapidDetails,
      TTL: KEEP_FOR_SECONDS,
      urgency: "high",
    });
    const response = await fetch(device.endpoint, {
      method,
      headers: new Headers(
        Object.entries(headers).map(([name, value]): [string, string] => [
          name,
          String(value),
        ]),
      ),
      body: new Uint8Array(body),
      signal: AbortSignal.timeout(GIVE_UP_AFTER_MS),
    });
    if (response.ok) return "sent";

    if (response.status === 404 || response.status === 410) {
      await forget(device);
      return "gone";
    }
    console.error(`${host} answered ${response.status}`, await response.text());
  } catch (error) {
    console.error(`Could not reach ${host}`, error);
  }
  return "failed";
}

/** The browser was uninstalled, or its notifications were turned off. */
async function forget({ endpoint }: PushSubscription) {
  const { error } = await database
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint);
  if (error) console.error("Could not remove a device", error);
}
