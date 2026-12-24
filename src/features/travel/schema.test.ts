import { describe, expect, it } from "vitest";

import { tripSchema } from "./schema";

/** The first message per field. */
function errorsOf(startDate: string, endDate: string) {
  const { error } = tripSchema.safeParse({ startDate, endDate });
  return Object.fromEntries(
    (error?.issues ?? []).map(({ path, message }) => [path[0], message]),
  );
}

describe("tripSchema", () => {
  it("accepts a trip of one day and one across the new year", () => {
    expect(errorsOf("2026-12-24", "2026-12-24")).toEqual({});
    expect(errorsOf("2026-12-30", "2027-01-02")).toEqual({});
  });

  it("asks for days that are missing or do not exist", () => {
    expect(errorsOf("", "")).toEqual({
      startDate: "Pick the first day",
      endDate: "Pick the last day",
    });
    expect(errorsOf("2026-02-30", "2026-03-02")).toEqual({
      startDate: "Pick the first day",
    });
  });

  it("refuses a trip that ends before it starts", () => {
    expect(errorsOf("2026-12-24", "2026-12-23")).toEqual({
      endDate: "The last day is before the first",
    });
  });

  it("refuses a trip longer than a year, the sign of a mistyped date", () => {
    expect(errorsOf("2026-12-24", "2027-12-24")).toEqual({});
    expect(errorsOf("2026-12-24", "2027-12-25")).toEqual({
      endDate: "A trip can last up to a year",
    });
  });
});
