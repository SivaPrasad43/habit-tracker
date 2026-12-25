import { expect, it } from "vitest";

import { countOf } from "./count-of";

it("uses the singular for exactly one", () => {
  expect(countOf(0, "day")).toBe("0 days");
  expect(countOf(1, "day")).toBe("1 day");
  expect(countOf(2, "active day")).toBe("2 active days");
});
