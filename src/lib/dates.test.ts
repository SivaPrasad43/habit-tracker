import { describe, expect, it } from "vitest";

import {
  addDays,
  clockAt,
  dayIn,
  formatClock,
  formatDay,
  formatTime,
  hourIn,
  minuteOf,
  startOfWeeks,
  weekdayOf,
} from "./dates";

describe("dayIn", () => {
  it.each([
    ["2026-12-24T18:29:59Z", "Asia/Kolkata", "2026-12-24"],
    ["2026-12-24T18:30:00Z", "Asia/Kolkata", "2026-12-25"],
    ["2026-12-25T07:59:59Z", "America/Los_Angeles", "2026-12-24"],
    ["2026-12-25T08:00:00Z", "America/Los_Angeles", "2026-12-25"],
    ["2026-12-31T10:00:00Z", "Pacific/Kiritimati", "2027-01-01"],
  ])("%s in %s is %s", (moment, timezone, day) => {
    expect(dayIn(new Date(moment), timezone)).toBe(day);
  });

  it("follows the clock change in spring", () => {
    // Los Angeles moves to summer time on 8 March 2026.
    const timezone = "America/Los_Angeles";
    expect(dayIn(new Date("2026-03-08T07:59:59Z"), timezone)).toBe(
      "2026-03-07",
    );
    expect(dayIn(new Date("2026-03-09T06:59:59Z"), timezone)).toBe(
      "2026-03-08",
    );
    expect(dayIn(new Date("2026-03-09T07:00:00Z"), timezone)).toBe(
      "2026-03-09",
    );
  });
});

describe("addDays", () => {
  it.each([
    ["2026-12-31", 1, "2027-01-01"],
    ["2027-01-01", -1, "2026-12-31"],
    ["2028-02-28", 1, "2028-02-29"],
    ["2026-02-28", 1, "2026-03-01"],
    ["2026-03-07", 2, "2026-03-09"],
    ["2026-12-24", 0, "2026-12-24"],
  ])("%s plus %i is %s", (day, count, expected) => {
    expect(addDays(day, count)).toBe(expected);
  });
});

describe("weekdayOf", () => {
  it("counts from Sunday", () => {
    expect(weekdayOf("2026-12-20")).toBe(0);
    expect(weekdayOf("2026-12-24")).toBe(4);
    expect(weekdayOf("2026-12-26")).toBe(6);
  });
});

describe("formatDay", () => {
  it("shows the same day wherever it runs", () => {
    expect(
      formatDay("2026-12-24", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
    ).toBe("Thursday, December 24");
  });
});

describe("clock", () => {
  it.each([
    ["2026-12-24T18:30:00Z", 0, "12:00 AM"],
    ["2026-12-24T01:35:00Z", 7, "07:05 AM"],
    ["2026-12-24T06:30:00Z", 12, "12:00 PM"],
    ["2026-12-24T18:29:00Z", 23, "11:59 PM"],
  ])("%s in Kolkata is hour %i, shown as %s", (moment, hour, time) => {
    const at = new Date(moment);
    expect(hourIn(at, "Asia/Kolkata")).toBe(hour);
    expect(formatTime(at, "Asia/Kolkata")).toBe(time);
  });
});

describe("clock times", () => {
  it.each([
    [0, "00:00", "12:00 AM"],
    [545, "09:05", "09:05 AM"],
    [720, "12:00", "12:00 PM"],
    [1439, "23:59", "11:59 PM"],
  ])("minute %i is %s, shown as %s", (minute, clock, shown) => {
    expect(clockAt(minute)).toBe(clock);
    expect(minuteOf(clock)).toBe(minute);
    expect(formatClock(clock)).toBe(shown);
  });
});

describe("startOfWeeks", () => {
  it.each([
    ["2026-12-25", 1, "2026-12-20"],
    ["2026-12-20", 1, "2026-12-20"],
    ["2026-12-25", 26, "2026-06-28"],
  ])("%s and %i weeks begin on Sunday %s", (today, weeks, sunday) => {
    expect(startOfWeeks(today, weeks)).toBe(sunday);
    expect(weekdayOf(sunday)).toBe(0);
  });
});
