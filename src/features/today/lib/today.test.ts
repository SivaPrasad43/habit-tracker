import { describe, expect, it } from "vitest";

import type { DaySummary } from "@/features/logs/queries";

import { currentWindow, greeting } from "./greeting";
import { nextHabit } from "./next-habit";
import { stripDay } from "./strip-day";

describe("greeting", () => {
  it.each([
    [0, "Good morning, Maya"],
    [11, "Good morning, Maya"],
    [12, "Good afternoon, Maya"],
    [16, "Good afternoon, Maya"],
    [17, "Good evening, Maya"],
  ])("at hour %i says %s", (hour, expected) => {
    expect(greeting(hour, "Maya Lin")).toBe(expected);
  });

  it("works without a name", () => {
    expect(greeting(9, "")).toBe("Good morning");
  });
});

describe("nextHabit", () => {
  const stretch = { dayWindow: "morning", status: null } as const;
  const journal = { dayWindow: "evening", status: null } as const;
  const logged = { dayWindow: "morning", status: "done" } as const;

  it("takes the current part of the day first", () => {
    expect(nextHabit([stretch, journal], currentWindow(16))).toBe(stretch);
    expect(nextHabit([stretch, journal], currentWindow(17))).toBe(journal);
  });

  it("falls back to what is still open", () => {
    expect(nextHabit([logged, journal], "morning")).toBe(journal);
    expect(nextHabit([logged], "morning")).toBeUndefined();
  });
});

describe("stripDay", () => {
  const today = "2026-12-24";
  const empty: DaySummary = {
    day: "2026-12-23",
    scheduled: 0,
    done: 0,
    easier: 0,
    quiet: 0,
    isEasierDay: false,
    isTravel: false,
  };

  it.each<[string, Partial<DaySummary>, string, string]>([
    [
      "counts easier logs as logged",
      { scheduled: 6, done: 4, easier: 1 },
      "logged",
      "5/6",
    ],
    [
      "marks an Easier Day",
      { scheduled: 6, easier: 2, isEasierDay: true },
      "easier",
      "Easier",
    ],
    [
      "calls a day without logs quiet, not missed",
      { scheduled: 6, quiet: 6 },
      "plain",
      "Quiet",
    ],
    [
      "marks an Easier Day that was planned ahead",
      { day: "2026-12-25", scheduled: 6, isEasierDay: true },
      "easier",
      "Easier",
    ],
    [
      "calls an Easier Day without logs quiet",
      { scheduled: 6, quiet: 6, isEasierDay: true },
      "plain",
      "Quiet",
    ],
    ["marks a trip", { scheduled: 6, isTravel: true }, "travel", "Trip"],
    ["leaves an unplanned day empty", {}, "plain", "–"],
    [
      "shows progress today",
      { day: today, scheduled: 6, done: 2 },
      "today",
      "2/6",
    ],
    [
      "shows a trip today until something is logged",
      { day: today, scheduled: 6, isTravel: true },
      "today",
      "Trip",
    ],
    [
      "shows no count today when nothing is planned",
      { day: today },
      "today",
      "–",
    ],
  ])("%s", (_, summary, kind, text) => {
    expect(stripDay({ ...empty, ...summary }, today)).toEqual({ kind, text });
  });
});
