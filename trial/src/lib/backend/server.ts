import "server-only";

import { createServerAuth } from "@aws-amplifygen3/auth-js/server";
import { createClient as createBackendClient } from "@aws-amplifygen3/backend-client-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

const url = process.env.AMPLIFY_BACKEND_URL!;
const publishableKey = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;

/** Asked once per request, however many queries follow. */
export const requireSession = cache(async () => {
  const cookieStore = await cookies();
  const startedAt = performance.now();
  const auth = createServerAuth({
    baseUrl: `${url}/auth`,
    publishableKey,
    cookies: cookieStore,
  });
  const { data, error } = await auth.getSession();
  if (error) throw new Error("Could not read the session", { cause: error });
  if (!data.session) redirect("/login");
  return {
    user: data.session.user,
    token: data.session.access_token,
    tookMs: performance.now() - startedAt,
  };
});

/** Acts as the signed-in person, so the access rules of the database apply. */
export async function createClient() {
  const { token } = await requireSession();
  return createBackendClient(url, publishableKey, {
    webTokenProvider: () => token,
  });
}
