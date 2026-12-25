import { describe, expect, it } from "vitest";

import { testEntry, testHabit } from "@/test/fixtures";

import { parseRange, rangesOn } from "./ranges";
import { rhythmTitle } from "./rhythm-title";
import { describeMood, skyline } from "./skyline";

const today = "2026-12-25";

describe("ranges", () => {
  it("include today and the first day", () => {
    const ranges = rangesOn(today);
    expect(ranges["7-days"].firstDay).toBe("2026-12-19");
    expect(ranges["30-days"].firstDay).toBe("2026-11-26");
    expect(ranges.year).toEqual({
      label: "2026",
      period: "2026 so far",
      firstDay: "2026-01-01",
    });
  });

  it.each([undefined, "", "decade", ["year", "7-days"]])(
    "falls back to 30 days for %j",
    (value) => {
      expect(parseRange(value)).toBe("30-days");
    },
  );

  it("reads a known range", () => {
    expect(parseRange("year")).toBe("year");
  });
});

describe("rhythmTitle", () => {
  it.each([
    [null, "Ready When You Are"],
    [0, "One Small Step at a Time"],
    [35, "Finding Your Rhythm"],
    [82, "Steady & Sustainable"],
    [100, "In Full Flow"],
  ])("calls %s %s", (percent, title) => {
    expect(rhythmTitle(percent)).toBe(title);
  });
});

describe("skyline", () => {
  const habits = [
    testHabit({ id: "flow", category: "body" }),
    testHabit({ id: "water", category: "health" }),
    testHabit({ id: "journal", category: "mind" }),
  ];

  it("has the last seven days, with logged habits in category order", () => {
    const days = skyline(
      [
        testEntry({ day: today, habitId: "flow", status: "done" }),
        testEntry({ day: today, habitId: "water", status: "easier" }),
        testEntry({ day: today, habitId: "journal" }),
        testEntry({ day: "2026-12-19", habitId: "water", status: "done" }),
      ],
      habits,
      today,
    );

    expect(days).toHaveLength(7);
    expect(days[0]).toEqual({
      day: "2026-12-19",
      planned: 1,
      logged: ["health"],
    });
    expect(days[1]).toEqual({ day: "2026-12-20", planned: 0, logged: [] });
    expect(days[6]).toEqual({
      day: today,
      planned: 3,
      logged: ["health", "body"],
    });
  });
});

describe("describeMood", () => {
  const note = (effort: number | null, feeling: string | null) =>
    testEntry({ status: "done", effort, feeling });

  it("joins the most common feeling and the average effort", () => {
    const entries = [note(2, "Tired"), note(3, "Calm"), note(3, "Calm")];
    expect(describeMood(entries)).toBe("Calm · 2.7/5 effort");
  });

  it("leaves out what nobody wrote", () => {
    expect(describeMood([note(4, null)])).toBe("4.0/5 effort");
    expect(describeMood([note(null, "Proud")])).toBe("Proud");
    expect(describeMood([note(null, null)])).toBeNull();
  });
});
