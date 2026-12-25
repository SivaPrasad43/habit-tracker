// Tries the database through the real local data API as the owner, as somebody else, signed out
// and as the reminder function. Leaves nothing behind but the two test users' profiles.
//
//   node check-access.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { after, before } from "node:test";

import { createClient } from "@aws-amplifygen3/backend-client-js";

const url = "http://localhost:58331";
const key = "hpk_v1.local";
const password = readFileSync(".secrets/test_password", "utf8");

async function signIn(email) {
  const signedIn = await fetch(`${url}/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: key },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(signedIn.status, 200, `${email} can sign in`);
  const cookie = signedIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const answer = await fetch(`${url}/auth/token`, {
    headers: { apikey: key, cookie },
  });
  const { token } = await answer.json();
  const { sub } = JSON.parse(Buffer.from(token.split(".")[1], "base64url"));
  return {
    id: sub,
    client: createClient(url, key, { webTokenProvider: () => token }),
  };
}

const visitor = createClient(url, key);
const service = createClient(url, {
  awsCredentialsProvider: async () => ({
    accessKeyId: "local",
    secretAccessKey: "local",
  }),
});
const device = {
  p_endpoint: "https://fcm.googleapis.com/fcm/send/check-access",
  p_p256dh: "k".repeat(87),
  p_auth: "a".repeat(22),
};
let a, b;

const cleanUp = async () => {
  await a.client.from("reminders").delete().eq("user_id", a.id);
  await a.client.from("travel_periods").delete().eq("user_id", a.id);
  await service
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", device.p_endpoint);
};

before(async () => {
  [a, b] = await Promise.all([
    signIn("test-a@example.com"),
    signIn("test-b@example.com"),
  ]);
  // The same person may have tried the app by hand.
  await cleanUp();
  for (const { id, client } of [a, b]) {
    const { error } = await client
      .from("profiles")
      .upsert(
        { id, display_name: "Test" },
        { onConflict: "id", ignoreDuplicates: true },
      );
    assert.equal(error, null);
  }
  for (const [table, row] of [
    ["reminders", { user_id: a.id, remind_at: "08:00" }],
    [
      "travel_periods",
      { user_id: a.id, start_date: "2030-01-01", end_date: "2030-01-05" },
    ],
  ]) {
    const { error } = await a.client.from(table).insert(row);
    assert.equal(error, null, `${table}: ${error?.message}`);
  }
  assert.equal(
    (await a.client.rpc("save_push_subscription", device)).error,
    null,
  );
});

after(cleanUp);

const TABLES = {
  profiles: "id",
  reminders: "user_id",
  push_subscriptions: "user_id",
  travel_periods: "user_id",
};

for (const [table, owner] of Object.entries(TABLES)) {
  test(`${table}: only the owner sees the row`, async () => {
    const own = await a.client.from(table).select().eq(owner, a.id);
    assert.equal(own.data?.length, 1);
    const others = await b.client.from(table).select().eq(owner, a.id);
    assert.deepEqual(others.data, []);
    assert.equal((await visitor.from(table).select()).error?.code, "42501");
  });

  test(`${table}: nobody else can delete it`, async () => {
    await b.client.from(table).delete().eq(owner, a.id);
    await visitor.from(table).delete().eq(owner, a.id);
    assert.equal(
      (await a.client.from(table).select().eq(owner, a.id)).data.length,
      1,
    );
  });
}

test("nobody can write rows for somebody else", async () => {
  const writes = await Promise.all([
    b.client
      .from("reminders")
      .upsert({ user_id: a.id, remind_at: "09:00" }, { onConflict: "user_id" }),
    b.client
      .from("travel_periods")
      .insert({
        user_id: a.id,
        start_date: "2031-01-01",
        end_date: "2031-01-02",
      }),
    b.client
      .from("push_subscriptions")
      .insert({
        user_id: a.id,
        endpoint: "https://google.com/x",
        p256dh: "k".repeat(87),
        auth: "a".repeat(22),
      }),
    a.client
      .from("reminders")
      .update({ next_run_at: "2020-01-01" })
      .eq("user_id", a.id),
    a.client.from("reminders").update({ user_id: b.id }).eq("user_id", a.id),
  ]);
  for (const { error } of writes) assert.ok(error);
  const { data } = await a.client
    .from("reminders")
    .select("remind_at")
    .single();
  assert.equal(data.remind_at, "08:00:00");
  await b.client
    .from("profiles")
    .update({ timezone: "Asia/Tokyo" })
    .eq("id", a.id);
  assert.notEqual(
    (await a.client.from("profiles").select("timezone").single()).data.timezone,
    "Asia/Tokyo",
  );
});

test("trips of one person cannot overlap, with a text user id", async () => {
  const { error } = await a.client
    .from("travel_periods")
    .insert({
      user_id: a.id,
      start_date: "2030-01-04",
      end_date: "2030-01-09",
    });
  // Signed-in people get this instead of Postgres's own 23P01.
  assert.equal(error?.code, "WRITE_CONFLICT");
});

test("only the reminder function can claim", async () => {
  for (const { rpc } of [a, b]
    .map(({ client }) => ({ rpc: (n, p) => client.rpc(n, p) }))
    .concat({ rpc: (n, p) => visitor.rpc(n, p) })) {
    assert.equal((await rpc("claim_due_reminders")).error?.code, "42501");
    assert.equal(
      (await rpc("upcoming_reminders", { p_before: "2040-01-01" })).error?.code,
      "42501",
    );
  }
  const upcoming = await service.rpc("upcoming_reminders", {
    p_before: "2040-01-01",
  });
  assert.equal(upcoming.error, null);
  assert.ok(upcoming.data.length >= 1);
});

test("the private schema is out of reach", async () => {
  assert.ok((await a.client.schema("private").rpc("next_reminder", {})).error);
});
