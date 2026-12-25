// Plays the part of AWS while developing: serves the function's address and rings its alarms.
//
//   node --env-file=.env.reminders functions/reminders/local.mjs
import { createServer } from "node:http";

import { createClient } from "@aws-amplifygen3/backend-client-js";

import { createHandler } from "./handler.mjs";

const PORT = 3112;
const {
  AMPLIFY_BACKEND_URL,
  AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  VAPID_SUBJECT,
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY,
} = process.env;
if (new URL(AMPLIFY_BACKEND_URL).hostname !== "localhost") {
  throw new Error("Refusing to run: the backend is not on this computer");
}

const alarms = new Map();
async function setAlarm(at) {
  const minute = at.toISOString().slice(0, 16);
  if (alarms.has(minute)) return;
  console.log(`Alarm set for ${minute}Z`);
  alarms.set(
    minute,
    setTimeout(() => {
      alarms.delete(minute);
      console.log(`Alarm rings: ${minute}Z`);
      handler({ kind: "alarm" }).catch(console.error);
    }, at.getTime() - Date.now()),
  );
}

const handler = createHandler({
  // The local backend takes a signature made with any credentials.
  asService: () =>
    createClient(AMPLIFY_BACKEND_URL, {
      awsCredentialsProvider: async () => ({
        accessKeyId: "local",
        secretAccessKey: "local",
      }),
    }),
  asPerson: (token) =>
    createClient(AMPLIFY_BACKEND_URL, AMPLIFY_BACKEND_PUBLISHABLE_KEY, {
      webTokenProvider: () => token,
    }),
  setAlarm,
  vapidDetails: async () => ({
    subject: VAPID_SUBJECT,
    publicKey: VAPID_PUBLIC_KEY,
    privateKey: VAPID_PRIVATE_KEY,
  }),
});

createServer(async (request, response) => {
  try {
    const { statusCode } = await handler({
      requestContext: { http: { method: request.method } },
      headers: request.headers,
    });
    response.writeHead(statusCode).end();
  } catch (error) {
    console.error(error);
    response.writeHead(502).end();
  }
}).listen(PORT, "localhost", () => {
  console.log(`Reminder function on http://localhost:${PORT}`);
  handler({ kind: "daily" }).catch(console.error);
});
