import { describe, expect, it } from "vitest";

import { testHabit } from "@/test/fixtures";

import {
  findSuggestions,
  type HabitWeekday,
  nextWeekday,
  type UsualTime,
} from "./suggestions";

const THURSDAY = 4;
const breathwork = testHabit();
const journal = testHabit({ id: "journal", dayWindow: "evening" });

/** Twelve weeks of a daily habit. Each number is how often it was logged on a weekday. */
function weeks(habitId: string, logged: number[]): HabitWeekday[] {
  return logged.map((done, weekday) => ({
    habitId,
    weekday,
    done,
    easier: 0,
    quiet: 12 - done,
  }));
}

describe("findSuggestions", () => {
  it("finds the weekday a habit slips on", () => {
    const weekdays = weeks("breathwork", [11, 11, 11, 11, 3, 11, 11]);
    expect(findSuggestions([breathwork], weekdays, [])).toEqual([
      {
        kind: "weekday",
        habit: breathwork,
        weekday: THURSDAY,
        counts: expect.objectContaining({ done: 3, quiet: 9 }),
        otherPercent: 92,
        gap: 67,
      },
    ]);
  });

  it("takes one weekday per habit, the widest gap first", () => {
    const walk = testHabit({ id: "walk" });
    const found = findSuggestions(
      [breathwork, walk],
      [
        ...weeks("breathwork", [12, 6, 12, 12, 5, 12, 12]),
        ...weeks("walk", [12, 12, 12, 12, 12, 12, 1]),
      ],
      [],
    );
    expect(found).toMatchObject([
      { habit: { id: "walk" }, weekday: 6 },
      { habit: { id: "breathwork" }, weekday: THURSDAY },
    ]);
  });

  it("puts a weaker part of the day first, with the habit that has the most room", () => {
    const reading = testHabit({ id: "reading", dayWindow: "evening" });
    const [first] = findSuggestions(
      [breathwork, reading, journal],
      [
        ...weeks("breathwork", [11, 11, 11, 11, 11, 11, 11]),
        ...weeks("reading", [9, 9, 9, 9, 9, 9, 9]),
        ...weeks("journal", [6, 6, 6, 6, 6, 6, 6]),
      ],
      [],
    );
    expect(first).toEqual({
      kind: "timing",
      dayWindow: "evening",
      percent: 63,
      otherPercent: 92,
      habit: journal,
    });
  });

  it.each<[string, ReturnType<typeof testHabit>, HabitWeekday[]]>([
    ["an even week", breathwork, weeks("breathwork", [9, 8, 9, 8, 7, 9, 9])],
    [
      "too few weeks",
      breathwork,
      weeks("breathwork", [11, 11, 11, 11, 3, 11, 11]).map((counts) =>
        counts.weekday === THURSDAY ? { ...counts, done: 0, quiet: 3 } : counts,
      ),
    ],
    [
      "an archived habit",
      testHabit({ isArchived: true }),
      weeks("breathwork", [11, 11, 11, 11, 3, 11, 11]),
    ],
    [
      "a weekday that is no longer planned",
      testHabit({ activeDays: 0b1101111 }),
      weeks("breathwork", [11, 11, 11, 11, 3, 11, 11]),
    ],
    ["a habit with a single weekday", breathwork, weeks("breathwork", [2])],
    ["no history", breathwork, []],
  ])("has nothing to say about %s", (_, habit, weekdays) => {
    expect(findSuggestions([habit], weekdays, [])).toEqual([]);
  });

  it("offers to move the reminder that is furthest off", () => {
    const early = testHabit({ remindAt: "07:00" });
    const late = testHabit({ id: "journal", remindAt: "23:00" });
    const usual: UsualTime[] = [
      { habitId: "breathwork", minute: 8 * 60, logs: 40 },
      { habitId: "journal", minute: 20 * 60 + 52, logs: 5 },
    ];
    expect(findSuggestions([early, late], [], usual)).toEqual([
      { kind: "reminder", habit: late, usualAt: "20:52", moveTo: "20:45" },
    ]);
  });

  it.each([
    ["is close enough", "07:16", 5],
    ["rests on too few logs", "12:00", 4],
    ["is gone", "", 40],
  ])("leaves a reminder alone that %s", (_, remindAt, logs) => {
    const usual = [{ habitId: "breathwork", minute: 8 * 60, logs }];
    expect(findSuggestions([testHabit({ remindAt })], [], usual)).toEqual([]);
  });
});

describe("nextWeekday", () => {
  it("is never today", () => {
    // Christmas 2026 is a Friday.
    expect(nextWeekday(5, "2026-12-25", [])).toBe("2027-01-01");
    expect(nextWeekday(6, "2026-12-25", [])).toBe("2026-12-26");
  });

  it("skips a trip", () => {
    const trip = { id: "trip", startDate: "2026-12-28", endDate: "2027-01-01" };
    expect(nextWeekday(THURSDAY, "2026-12-25", [trip])).toBe("2027-01-07");
  });
});
