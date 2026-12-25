// Signs you in to the local app as a seeded user, without Google.
//
//   pnpm dev:login        Maya, with half a year of history
//   pnpm dev:login new    a new user with no habits
//   pnpm dev:login day6   6 active days; day7 and day60 work the same way
//
// It serves one page that sets the session cookies for http://localhost:3100 and then stops.
// Browsers share cookies between ports of the same host, which is why this works. It reads the
// admin key from the local Supabase stack, so it cannot be used against a hosted project.

import { execFileSync } from "node:child_process";
import { createServer } from "node:http";

import { createServerClient, serializeCookieHeader } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

const APP_URL = "http://localhost:3100";
const PEOPLE = ["maya", "new", "day6", "day7", "day60"];

const person = process.argv[2] ?? "maya";
if (!PEOPLE.includes(person)) {
  console.error(`Unknown person "${person}". Use one of: ${PEOPLE.join(", ")}`);
  process.exit(1);
}

const local = readLocalStack();
if (new URL(local.API_URL).hostname !== "127.0.0.1") {
  throw new Error("Refusing to run: Supabase is not on this machine");
}

function readLocalStack() {
  try {
    const status = execFileSync("supabase", ["status", "-o", "json"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return JSON.parse(status);
  } catch {
    console.error(
      "Local Supabase is not running. Start it with `pnpm db:start`, " +
        "and run this script as `pnpm dev:login`.",
    );
    process.exit(1);
  }
}

async function createSessionCookies() {
  const admin = createClient(local.API_URL, local.SECRET_KEY);
  const link = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: `${person}@cadence.test`,
  });
  if (link.error) throw link.error;

  const cookies = [];
  const browser = createServerClient(local.API_URL, local.PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => [],
      setAll: (cookiesToSet) => cookies.push(...cookiesToSet),
    },
  });
  const session = await browser.auth.verifyOtp({
    type: "magiclink",
    token_hash: link.data.properties.hashed_token,
  });
  if (session.error) throw session.error;

  return cookies.map(({ name, value, options }) =>
    serializeCookieHeader(name, value, options),
  );
}

const server = createServer(async (request, response) => {
  if (request.url !== "/") {
    response.writeHead(404).end();
    return;
  }
  try {
    response
      .writeHead(303, {
        Location: `${APP_URL}/today`,
        "Set-Cookie": await createSessionCookies(),
        "Cache-Control": "no-store",
      })
      .end();
    console.log(`Signed in as ${person}.`);
  } catch (error) {
    response.writeHead(500).end("Sign-in failed. See the terminal.");
    console.error(error);
    process.exitCode = 1;
  }
  server.close();
  server.closeAllConnections();
});

server.listen(0, "localhost", () => {
  console.log(`Open http://localhost:${server.address().port} to sign in`);
});
