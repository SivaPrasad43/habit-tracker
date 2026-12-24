import { describe, expect, it } from "vitest";

import {
  countWeekdays,
  describeWeekdays,
  EVERY_DAY,
  firstPlannedDay,
  includesWeekday,
  toggleWeekday,
} from "./weekdays";

const SUNDAY = 0b0000001;
const MONDAY = 0b0000010;
const SATURDAY = 0b1000000;

describe("weekday numbers", () => {
  it("uses the same bits as the database", () => {
    expect(includesWeekday(SUNDAY, 0)).toBe(true);
    expect(includesWeekday(SATURDAY, 6)).toBe(true);
    expect(includesWeekday(SUNDAY, 6)).toBe(false);
  });

  it("switches one day on and off", () => {
    expect(toggleWeekday(MONDAY, 0)).toBe(SUNDAY | MONDAY);
    expect(toggleWeekday(SUNDAY | MONDAY, 0)).toBe(MONDAY);
  });

  it("counts the days", () => {
    expect(countWeekdays(EVERY_DAY)).toBe(7);
    expect(countWeekdays(0)).toBe(0);
  });
});

describe("describeWeekdays", () => {
  it.each([
    [EVERY_DAY, "Every day"],
    [0b0111110, "Weekdays"],
    [SUNDAY | SATURDAY, "Weekends"],
    [0b0101010, "Mon, Wed, Fri"],
    [0, ""],
  ])("%i reads as %s", (activeDays, expected) => {
    expect(describeWeekdays(activeDays)).toBe(expected);
  });
});

describe("firstPlannedDay", () => {
  it.each([
    [EVERY_DAY, "2026-12-24"],
    [MONDAY, "2026-12-28"],
    [0b0010000, "2026-12-24"],
    [0b0001000, "2026-12-30"],
  ])("%i from Thursday 24 December is %s", (activeDays, expected) => {
    expect(firstPlannedDay(activeDays, "2026-12-24")).toBe(expected);
  });
});
