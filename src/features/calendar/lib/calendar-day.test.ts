import { describe, expect, it } from "vitest";

import { testEntry, testHabit } from "@/test/fixtures";

import {
  type CalendarDay,
  calendarDays,
  dayLook,
  inCategory,
} from "./calendar-day";

const today = "2026-12-24";
const breathwork = testHabit();
const hydrate = testHabit({ id: "hydrate", category: "health" });

describe("calendarDays", () => {
  it("puts entries on their day, in the order of the habits", () => {
    const [first, second] = calendarDays({
      days: ["2026-12-22", "2026-12-23"],
      habits: [hydrate, breathwork],
      entries: [
        testEntry({ day: "2026-12-23" }),
        testEntry({ day: "2026-12-23", habitId: "hydrate" }),
        testEntry({ day: "2026-12-23", habitId: "deleted a moment ago" }),
      ],
      easierDays: ["2026-12-22"],
      trips: [{ id: "trip", startDate: "2026-12-23", endDate: "2026-12-26" }],
    });

    expect(first).toEqual({
      day: "2026-12-22",
      entries: [],
      isEasierDay: true,
      isTravel: false,
    });
    expect(second.entries.map(({ habitId }) => habitId)).toEqual([
      "hydrate",
      "breathwork",
    ]);
    expect(second).toMatchObject({ isEasierDay: false, isTravel: true });
  });
});

function calendarDay(values: Partial<CalendarDay> = {}): CalendarDay {
  return {
    day: "2026-12-23",
    entries: [],
    isEasierDay: false,
    isTravel: false,
    ...values,
  };
}
const open = { ...testEntry(), habit: breathwork };
const done = { ...testEntry({ status: "done" }), habit: hydrate };

describe("inCategory", () => {
  it("keeps only the habits of that category", () => {
    const day = calendarDay({ entries: [open, done] });
    expect(inCategory(day, "health").entries).toEqual([done]);
    expect(inCategory(day, null)).toBe(day);
  });
});

describe("dayLook", () => {
  it.each<[string, Partial<CalendarDay>, string, string]>([
    ["is complete when all are logged", { entries: [done] }, "complete", "1/1"],
    ["counts what is logged", { entries: [done, open] }, "partial", "1/2"],
    [
      "marks an Easier Day",
      { entries: [done, open], isEasierDay: true },
      "easier",
      "Easier",
    ],
    [
      "shows logs made on a trip",
      { entries: [done, open], isTravel: true },
      "partial",
      "1/2",
    ],
    ["pauses a trip", { entries: [open], isTravel: true }, "travel", "Paused"],
    ["is quiet, never missed", { entries: [open] }, "plain", "Quiet"],
    ["is empty without plans", {}, "plain", "–"],
    ["counts from zero today", { day: today, entries: [open] }, "plain", "0/1"],
    [
      "marks an Easier Day that was planned ahead",
      { day: "2026-12-25", entries: [open], isEasierDay: true },
      "easier",
      "Easier",
    ],
    [
      "says nothing about the future",
      { day: "2026-12-25", entries: [open] },
      "plain",
      "",
    ],
  ])("%s", (_, day, kind, text) => {
    expect(dayLook(calendarDay(day), today)).toMatchObject({ kind, text });
  });
});
