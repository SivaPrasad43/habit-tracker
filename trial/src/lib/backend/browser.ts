import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | undefined;

/** Only for signing in and out. Data goes through the server. */
export function backend() {
  client ??= createClient(
    process.env.AMPLIFY_BACKEND_URL!,
    process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
    {
      // What a deployed app does. Locally the default is another way, which would hide problems.
      auth: { authMode: "token", sessionStore: "cookie" },
    },
  );
  return client;
}
