import { describe, expect, it } from "vitest";

import { journeyStatus } from "./levels";
import { rhythmPoints } from "./rhythm-points";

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
