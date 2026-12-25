// Creates the key pair that identifies this server to the push services of the browsers.
//
//   pnpm reminders:keys
//
// The private key goes to supabase/functions/.env and the public one to .env.local as well. Both
// files are ignored by git. An existing pair is kept, because browsers that turned notifications
// on only accept messages signed with the key they saw then.

import { generateKeyPairSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const FUNCTIONS_ENV = "supabase/functions/.env";
const APP_ENV = ".env.local";

const read = (path) => (existsSync(path) ? readFileSync(path, "utf8") : "");
const valueOf = (text, name) =>
  text.match(new RegExp(`^${name}=(.+)$`, "m"))?.[1];

/** Replaces the line of a variable, or adds it at the end. */
function withValue(text, name, value) {
  const line = `${name}=${value}`;
  const existing = new RegExp(`^${name}=.*$`, "m");
  if (existing.test(text)) return text.replace(existing, () => line);
  return `${text}${text && !text.endsWith("\n") ? "\n" : ""}${line}\n`;
}

function createKeys() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const { x, y, d } = privateKey.export({ format: "jwk" });
  const point = [
    Buffer.of(4),
    Buffer.from(x, "base64url"),
    Buffer.from(y, "base64url"),
  ];
  return {
    publicKey: Buffer.concat(point).toString("base64url"),
    secretKey: d,
  };
}

let functionsEnv = read(FUNCTIONS_ENV);
if (valueOf(functionsEnv, "VAPID_PRIVATE_KEY")) {
  console.log(`Kept the keys in ${FUNCTIONS_ENV}`);
} else {
  const { publicKey, secretKey } = createKeys();
  functionsEnv = withValue(functionsEnv, "VAPID_PUBLIC_KEY", publicKey);
  functionsEnv = withValue(functionsEnv, "VAPID_PRIVATE_KEY", secretKey);
  // Where a push service can reach the operator. Use a real address on a hosted project.
  functionsEnv = withValue(
    functionsEnv,
    "VAPID_SUBJECT",
    "mailto:cadence@example.com",
  );
  writeFileSync(FUNCTIONS_ENV, functionsEnv, { mode: 0o600 });
  console.log(`Wrote new keys to ${FUNCTIONS_ENV}`);
}

const appEnv = read(APP_ENV);
const publicKey = valueOf(functionsEnv, "VAPID_PUBLIC_KEY");
writeFileSync(
  APP_ENV,
  withValue(appEnv, "NEXT_PUBLIC_VAPID_PUBLIC_KEY", publicKey),
);
console.log(`Wrote the public key to ${APP_ENV}`);
console.log(
  "Restart Supabase (pnpm db:stop && pnpm db:start) and the app to use them.",
);
