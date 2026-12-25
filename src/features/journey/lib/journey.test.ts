import { describe, expect, it } from "vitest";

import { type BadgeKey, shownBadges } from "./badges";
import { journeyLevels, journeyStatus, lastCheckpoint } from "./levels";
import { describePoints, rhythmPoints } from "./rhythm-points";

describe("journeyStatus", () => {
  it.each([
    [0, 1, "First Spark", "Log your first active day to start Level 1"],
    [1, 1, "First Spark", "7 days to Level 2"],
    [7, 1, "First Spark", "1 day to Level 2"],
    [8, 2, "Morning Anchor", "7 days to Level 3"],
    [24, 3, "Steady Ground", "1 day to Level 4"],
    [25, 4, "Quiet Resilience", "6 days to Level 5"],
    [55, 8, "60-Day Horizon", "5 days to the finish"],
    [59, 8, "60-Day Horizon", "1 day to the finish"],
    [60, 8, "60-Day Horizon", "Journey complete"],
  ])("day %i is level %i, %s", (journeyDays, level, name, next) => {
    expect(journeyStatus({ journeyDays, isComplete: false })).toEqual({
      day: journeyDays,
      level,
      name,
      next,
    });
  });

  it("stays finished after the last day", () => {
    const finished = journeyStatus({ journeyDays: 75, isComplete: true });
    expect(finished).toMatchObject({ day: 60, next: "Journey complete" });
  });
});

describe("rhythmPoints", () => {
  it("is full when everything planned was done", () => {
    expect(rhythmPoints([{ done: 6, easier: 0, quiet: 0 }])).toBe(100);
  });

  it("gives an easier version seven tenths", () => {
    expect(rhythmPoints([{ done: 0, easier: 4, quiet: 0 }])).toBe(70);
  });

  it("adds the days together before dividing", () => {
    const days = [
      { done: 1, easier: 0, quiet: 0 },
      { done: 0, easier: 0, quiet: 3 },
    ];
    expect(rhythmPoints(days)).toBe(25);
  });

  it("has no value when nothing was planned", () => {
    expect(rhythmPoints([])).toBeNull();
    expect(rhythmPoints([{ done: 0, easier: 0, quiet: 0 }])).toBeNull();
  });
});

describe("describePoints", () => {
  it("shows the points when there are any", () => {
    expect(describePoints(84, 24)).toBe(84);
    expect(describePoints(0, 24)).toBe(0);
  });

  it("starts at 0, but has no value after two weeks without plans", () => {
    expect(describePoints(null, 0)).toBe(0);
    expect(describePoints(null, 24)).toBe("–");
  });
});

describe("journeyLevels", () => {
  const levelsOn = (journeyDays: number) =>
    journeyLevels({ journeyDays, isComplete: false });

  it("covers all 60 days without gaps", () => {
    const days = levelsOn(0).map(({ firstDay, lastDay }) => [
      firstDay,
      lastDay,
    ]);
    expect(days).toEqual([
      [1, 7],
      [8, 14],
      [15, 24],
      [25, 30],
      [31, 38],
      [39, 46],
      [47, 54],
      [55, 60],
    ]);
  });

  it.each([
    [0, 0, 1],
    [6, 0, 1],
    [7, 0, 1],
    [8, 1, 2],
    [24, 2, 3],
    [59, 7, 8],
  ])("on day %i has %i saved and is at level %i", (day, saved, current) => {
    const levels = levelsOn(day);
    expect(levels.filter(({ state }) => state === "saved")).toHaveLength(saved);
    expect(
      levels.filter(({ state }) => state === "current").map((l) => l.level),
    ).toEqual([current]);
  });

  it("says what comes next", () => {
    expect(levelsOn(0)[0].text).toBe("Up next");
    expect(levelsOn(24).map(({ text }) => text)).toEqual([
      "Checkpoint saved",
      "Checkpoint saved",
      "Current · Day 24",
      "1 day away",
      "Unlocks Day 31",
      "Unlocks Day 39",
      "Unlocks Day 47",
      "Unlocks Day 55",
    ]);
  });

  it("has every level saved at the end", () => {
    const states = levelsOn(60).map(({ state }) => state);
    expect(new Set(states)).toEqual(new Set(["saved"]));
  });
});

describe("lastCheckpoint", () => {
  it.each([
    [0, null],
    [6, null],
    [7, 7],
    [23, 14],
    [24, 24],
    [60, 60],
  ])("on day %i is %s", (journeyDays, expected) => {
    expect(lastCheckpoint({ journeyDays, isComplete: false })).toBe(expected);
  });
});

describe("shownBadges", () => {
  it("shows when a badge was earned and what the others take", () => {
    const earned = new Map<BadgeKey, string>([
      ["seven_day_fire", "2026-12-05"],
      ["twenty_one_day_save", "2026-12-21"],
    ]);
    const texts = shownBadges(earned, 24).map(({ name, text }) => [name, text]);

    expect(texts).toEqual([
      ["7 Day Fire", "Earned Dec 5, 2026"],
      ["21 Day Save", "Earned Dec 21, 2026"],
      ["Easier Grace", "Use an Easier Day"],
      ["30 Day Hero", "6 days away"],
      ["Travel Pro", "Log after a trip"],
      ["60 Day Peak", "36 days away"],
    ]);
  });
});
