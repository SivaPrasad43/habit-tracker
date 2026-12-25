// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { config, proxy } from "./proxy";

type SetAll = (
  cookies: { name: string; value: string; options: object }[],
  headers: Record<string, string>,
) => void;

const session = vi.hoisted(() => ({ isSignedIn: false, isRefreshed: false }));

vi.mock("@/lib/env", () => ({ env: {} }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    _url: string,
    _key: string,
    { cookies }: { cookies: { setAll: SetAll } },
  ) => ({
    auth: {
      getClaims: async () => {
        if (session.isRefreshed) {
          cookies.setAll([{ name: "sb-token", value: "new", options: {} }], {
            "Cache-Control": "private, no-store",
          });
        }
        return { data: session.isSignedIn ? { claims: { sub: "1" } } : null };
      },
    },
  }),
}));

const visit = (path: string) =>
  proxy(new NextRequest(`http://localhost:3100${path}`));

beforeEach(() => {
  session.isSignedIn = false;
  session.isRefreshed = false;
});

describe("proxy", () => {
  it.each(["/today", "/habits/new", "/login/other", "/auth", "/anything"])(
    "sends visitors from %s to the login page",
    async (path) => {
      const response = await visit(path);
      const location = new URL(response.headers.get("location") ?? "");
      expect(location.pathname).toBe("/login");
      expect(location.searchParams.get("next")).toBe(path);
    },
  );

  it("remembers the query string", async () => {
    const response = await visit("/stats?range=30&view=week");
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.searchParams.get("next")).toBe("/stats?range=30&view=week");
  });

  it.each(["/login", "/login?error=failed", "/auth/callback?code=abc"])(
    "lets visitors open %s",
    async (path) => {
      expect((await visit(path)).headers.get("location")).toBeNull();
    },
  );

  it("lets signed-in people through", async () => {
    session.isSignedIn = true;
    expect((await visit("/today")).headers.get("location")).toBeNull();
  });

  it.each([true, false])(
    "keeps changed session cookies and never caches them (signed in: %s)",
    async (isSignedIn) => {
      session.isSignedIn = isSignedIn;
      session.isRefreshed = true;
      const response = await visit("/today");
      expect(response.cookies.get("sb-token")?.value).toBe("new");
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    },
  );

  it("skips only build output and static files", () => {
    const matcher = new RegExp(`^${config.matcher[0]}$`);
    expect(matcher.test("/today")).toBe(true);
    expect(matcher.test("/habits/png")).toBe(true);
    expect(matcher.test("/_next/static/chunk.js")).toBe(false);
    expect(matcher.test("/icon.svg")).toBe(false);
    expect(matcher.test("/sw.js")).toBe(false);
    expect(matcher.test("/manifest.webmanifest")).toBe(false);
  });
});
