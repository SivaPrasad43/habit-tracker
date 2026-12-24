import { describe, expect, it } from "vitest";

import { addMonths, daysIn, nearestDayIn, parseMonth } from "./month";

describe("parseMonth", () => {
  it("reads a month", () => {
    expect(parseMonth("2026-12")).toBe("2026-12");
  });

  it.each([undefined, "", "2026-13", "2026-1", "2026-12-01", ["2026-12"]])(
    "refuses %j",
    (value) => {
      expect(parseMonth(value)).toBeNull();
    },
  );
});

it("moves between years", () => {
  expect(addMonths("2026-12", 1)).toBe("2027-01");
  expect(addMonths("2026-01", -1)).toBe("2025-12");
});

it("knows how long a month is", () => {
  expect(daysIn("2026-12")).toHaveLength(31);
  expect(daysIn("2026-02")).toHaveLength(28);
  expect(daysIn("2028-02").at(-1)).toBe("2028-02-29");
});

it("picks the nearest day of another month", () => {
  expect(nearestDayIn("2026-12", "2026-12-24")).toBe("2026-12-24");
  expect(nearestDayIn("2026-11", "2026-12-24")).toBe("2026-11-30");
  expect(nearestDayIn("2027-01", "2026-12-24")).toBe("2027-01-01");
});
