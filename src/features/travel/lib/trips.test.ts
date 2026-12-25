import { expect, it } from "vitest";

import { describeTrip, tripOn, tripsBetween } from "./trips";

const trip = { id: "trip", startDate: "2026-12-30", endDate: "2027-01-02" };

it("counts the first and the last day as travelling", () => {
  expect(tripOn([trip], "2026-12-29")).toBeUndefined();
  expect(tripOn([trip], "2026-12-30")).toBe(trip);
  expect(tripOn([trip], "2027-01-02")).toBe(trip);
  expect(tripOn([trip], "2027-01-03")).toBeUndefined();
});

it("finds trips that touch a range", () => {
  expect(tripsBetween([trip], "2026-12-01", "2026-12-31")).toEqual([trip]);
  expect(tripsBetween([trip], "2027-01-01", "2027-01-31")).toEqual([trip]);
  expect(tripsBetween([trip], "2027-01-03", "2027-01-31")).toEqual([]);
});

it.each([
  ["2026-12-27", "2026-12-30", "Dec 27 – 30"],
  ["2026-12-30", "2027-01-02", "Dec 30 – Jan 2"],
  ["2026-12-27", "2027-12-27", "Dec 27 – Dec 27"],
  ["2026-12-27", "2026-12-27", "Dec 27"],
])("describes %s to %s", (startDate, endDate, expected) => {
  expect(describeTrip({ startDate, endDate })).toBe(expected);
});
