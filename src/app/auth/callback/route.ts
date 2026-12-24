import { type NextRequest, NextResponse } from "next/server";

import { safeNextPath } from "@/features/auth/lib/safe-next-path";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Google sends people back here with a one-time code to swap for a session. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return redirectTo(next);
    console.error("Could not finish Google sign-in", error);
  }

  const cancelled = searchParams.get("error") === "access_denied";
  const params = new URLSearchParams({
    error: cancelled ? "cancelled" : "failed",
    next,
  });
  return redirectTo(`/login?${params}`);
}

function redirectTo(path: string) {
  return NextResponse.redirect(new URL(path, env.SITE_URL), {
    // The response carries session cookies.
    headers: { "Cache-Control": "private, no-store" },
  });
}
