import { type NextRequest, NextResponse } from "next/server";

import { updateSession, withSession } from "@/lib/supabase/proxy";

const PUBLIC_PATHS = ["/login", "/auth/callback"];

export async function proxy(request: NextRequest) {
  const { response, isSignedIn } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (isSignedIn || PUBLIC_PATHS.includes(pathname)) return response;

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", `${pathname}${search}`);
  return withSession(NextResponse.redirect(loginUrl), response);
}

export const config = {
  // Everything except build output, static files and what browsers load without a session.
  matcher: [
    "/((?!_next/static|_next/image|sw\\.js$|manifest\\.webmanifest$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
