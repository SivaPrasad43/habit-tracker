// Runs the reminder function against the real local database. Calls to push services are caught
// here, so nothing leaves this computer.
//
//   node --env-file=.env.reminders check-reminders.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test, { after, before, beforeEach } from "node:test";

import { createClient } from "@aws-amplifygen3/backend-client-js";

import { createHandler } from "./functions/reminders/handler.mjs";

const url = "http://localhost:58331";
const key = "hpk_v1.local";
const LIVE = "https://fcm.googleapis.com/fcm/send/check-live";
const DEAD = "https://fcm.googleapis.com/fcm/send/check-dead";
const BROKEN = "https://fcm.googleapis.com/fcm/send/check-broken";
const ANSWERS = { [LIVE]: 201, [DEAD]: 410, [BROKEN]: 500 };

const pushed = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (address, options) => {
  if (
    new URL(address instanceof Request ? address.url : address).hostname ===
    "localhost"
  ) {
    return realFetch(address, options);
  }
  assert.ok(address in ANSWERS, "only the devices of this check are called");
  pushed.push({ address, options });
  return new Response(null, { status: ANSWERS[address] });
};

const asService = () =>
  createClient(url, {
    awsCredentialsProvider: async () => ({
      accessKeyId: "local",
      secretAccessKey: "local",
    }),
  });

/** One running copy of the function, with its own list of the alarms it asked for. */
function startSender() {
  const alarms = [];
  const handler = createHandler({
    asService,
    asPerson: (token) =>
      createClient(url, key, { webTokenProvider: () => token }),
    setAlarm: async (at) => void alarms.push(at.toISOString()),
    vapidDetails: async () => ({
      subject: process.env.VAPID_SUBJECT,
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    }),
  });
  return { alarms, handler };
}

let person;

before(async () => {
  const signedIn = await fetch(`${url}/auth/sign-in/email`, {
    method: "POST",
    headers: { "content-type": "application/json", apikey: key },
    body: JSON.stringify({
      email: "test-b@example.com",
      password: readFileSync(".secrets/test_password", "utf8"),
    }),
  });
  const cookie = signedIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const { token } = await (
    await fetch(`${url}/auth/token`, { headers: { apikey: key, cookie } })
  ).json();
  const { sub } = JSON.parse(Buffer.from(token.split(".")[1], "base64url"));
  person = {
    id: sub,
    token,
    client: createClient(url, key, { webTokenProvider: () => token }),
  };
});

const cleanUp = async () => {
  await asService()
    .from("push_subscriptions")
    .delete()
    .eq("user_id", person.id);
  await person.client.from("reminders").delete().eq("user_id", person.id);
};
after(cleanUp);

beforeEach(async () => {
  await cleanUp();
  pushed.length = 0;
});

async function addDevice(endpoint) {
  // A real key pair, because the message is really encrypted.
  const pair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );
  const publicKey = await crypto.subtle.exportKey("raw", pair.publicKey);
  const { error } = await person.client.rpc("save_push_subscription", {
    p_endpoint: endpoint,
    p_p256dh: Buffer.from(publicKey).toString("base64url"),
    p_auth: Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString(
      "base64url",
    ),
  });
  assert.equal(error, null, error?.message);
}

async function makeDue(minutesAgo) {
  const saved = await person.client
    .from("reminders")
    .insert({ user_id: person.id, remind_at: "08:00" });
  assert.equal(saved.error, null, saved.error?.message);
  // Nobody may set this column through the data API, the reminder function included.
  execFileSync("aws", [
    ...["amplifygen3", "local", "db", "query"],
    `update public.reminders set next_run_at = now() - interval '${Number(minutesAgo)} minutes'
     where user_id = '${person.id}'`,
  ]);
}

const nextRun = async () => {
  const { data } = await person.client
    .from("reminders")
    .select("next_run_at")
    .single();
  return new Date(data.next_run_at).toISOString();
};

test("five copies at once send one reminder", async () => {
  await addDevice(LIVE);
  await makeDue(1);
  const senders = Array.from({ length: 5 }, startSender);
  await Promise.all(senders.map(({ handler }) => handler({ kind: "alarm" })));
  assert.equal(pushed.length, 1);
  assert.deepEqual(
    senders.flatMap(({ alarms }) => alarms),
    [await nextRun()],
  );
  assert.ok(Date.parse(await nextRun()) > Date.now());
});

test("the message is encrypted", async () => {
  await addDevice(LIVE);
  await makeDue(1);
  await startSender().handler({ kind: "alarm" });
  const [{ options }] = pushed;
  assert.equal(options.headers["Content-Encoding"], "aes128gcm");
  assert.match(options.headers.Authorization, /^vapid t=/);
  assert.ok(!Buffer.from(options.body).includes("Amplify"));
});

test("a dead device is removed, a failing one is kept, the others still get it", async () => {
  await Promise.all([LIVE, DEAD, BROKEN].map(addDevice));
  await makeDue(1);
  const result = await startSender().handler({ kind: "alarm" });
  assert.deepEqual(result, { sent: 1, gone: 1, failed: 1, alarms: 1 });
  const { data } = await person.client
    .from("push_subscriptions")
    .select("endpoint");
  assert.deepEqual(data.map(({ endpoint }) => endpoint).sort(), [BROKEN, LIVE]);
});

test("a reminder more than an hour late is skipped, but planned again", async () => {
  await addDevice(LIVE);
  await makeDue(90);
  const { alarms, handler } = startSender();
  await handler({ kind: "alarm" });
  assert.equal(pushed.length, 0);
  assert.deepEqual(alarms, [await nextRun()]);
});

test("the daily check brings back a missing alarm", async () => {
  await makeDue(10);
  const { alarms, handler } = startSender();
  await handler({ kind: "daily" });
  assert.equal(alarms.length, 1);
  const wait = Date.parse(alarms[0]) - Date.now();
  assert.ok(wait > 0 && wait <= 65_000, "rings within about a minute");
});

test("saving a reminder sets that person's alarm and nobody else can ask for it", async () => {
  await person.client
    .from("reminders")
    .insert({ user_id: person.id, remind_at: "08:00" });
  const { alarms, handler } = startSender();
  const ask = (headers) =>
    handler({ requestContext: { http: { method: "POST" } }, headers });

  assert.equal((await ask({})).statusCode, 401);
  assert.equal(
    (await ask({ authorization: "Bearer made.up.token" })).statusCode,
    401,
  );
  assert.deepEqual(alarms, []);

  assert.equal(
    (await ask({ authorization: `Bearer ${person.token}` })).statusCode,
    204,
  );
  assert.deepEqual(alarms, [await nextRun()]);
});
