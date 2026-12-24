import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { env } from "@/lib/env";
import type { Database } from "@/types/database";

/** Supabase client acting as the signed-in user. Create a new one per request. */
export async function createClient() {
  const cookieStore = await cookies();
  // The client reads the clock as soon as it exists, to check the session's
  // expiry. That may only happen at request time, never while prerendering.
  await io();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Server Components cannot write cookies. The proxy refreshes the
            // session before they render, so there is nothing to save here.
          }
        },
      },
    },
  );
}
