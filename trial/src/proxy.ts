import {
  createServerAuth,
  getSessionCookie,
  type SessionCookie,
} from "@aws-amplifygen3/auth-js/server";
import { type NextRequest, NextResponse } from "next/server";

const baseUrl = `${process.env.AMPLIFY_BACKEND_URL}/auth`;

/** Keeps the session alive and sends visitors to the login page. Pages check the user again. */
export async function proxy(request: NextRequest) {
  const written: SessionCookie[] = [];
  let isSignedIn = Boolean(getSessionCookie(request, { baseUrl }));

  // Only for page loads: a background request could bring back a session that just ended.
  if (isSignedIn && request.headers.get("sec-fetch-dest") === "document") {
    const auth = createServerAuth({
      baseUrl,
      publishableKey: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!,
      cookies: request.cookies,
      setCookies: (cookies) => void written.push(...cookies),
    });
    const { data } = await auth.getUser();
    isSignedIn = Boolean(data.user);
  }

  const response = isSignedIn
    ? NextResponse.next()
    : NextResponse.redirect(new URL("/login", request.url));
  for (const { name, value, options } of written) {
    response.cookies.set(name, value, options);
  }
  return response;
}

// "/" stays out: sign-ins end there with a code that only the browser can use.
export const config = { matcher: ["/today/:path*"] };
