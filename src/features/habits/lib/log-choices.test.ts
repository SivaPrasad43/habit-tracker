import { describe, expect, it } from "vitest";

import { describeChoice, logChoices } from "./log-choices";

const habit = { targetLabel: "10 min", easierLabel: "3 min" };
const full = { status: "done", amount: "10 min" };
const easier = { status: "easier", amount: "3 min" };

describe("logChoices", () => {
  it("leads with the full version", () => {
    expect(logChoices(habit, false)).toEqual({ main: full, other: easier });
  });

  it("leads with the easier version on an Easier Day", () => {
    expect(logChoices(habit, true)).toEqual({ main: easier, other: full });
  });

  it("has one choice when there is no easier version", () => {
    const plain = { ...habit, easierLabel: null };
    expect(logChoices(plain, true)).toEqual({ main: full, other: null });
  });

  it("names both versions", () => {
    const { main, other } = logChoices(habit, false);
    expect(describeChoice(main)).toBe("Full: 10 min");
    expect(other && describeChoice(other)).toBe("Easier: 3 min");
  });
});
