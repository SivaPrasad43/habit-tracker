import { describe, expect, it } from "vitest";

import { safeNextPath } from "./safe-next-path";

describe("safeNextPath", () => {
  it.each(["/calendar", "/habits/new?from=today", "/stats?range=30"])(
    "keeps the in-app path %s",
    (path) => {
      expect(safeNextPath(path)).toBe(path);
    },
  );

  it.each([
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/\t/evil.test",
    "/.//evil.test",
    "/x/..//evil.test",
    "javascript:alert(1)",
    "today",
    "",
    null,
    undefined,
    ["/calendar", "/stats"],
  ])("falls back to Today for %j", (value) => {
    expect(safeNextPath(value)).toBe("/today");
  });

  it.each(["/", "/login", "/login?next=/calendar"])(
    "does not send people back to %s",
    (path) => {
      expect(safeNextPath(path)).toBe("/today");
    },
  );
});
