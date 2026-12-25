import { describe, expect, it } from "vitest";

import { habitSchema, NEW_HABIT } from "./schema";
import { HABIT_TEMPLATES, STARTER_HABITS } from "./templates";

const habit = { ...NEW_HABIT, name: "Read", targetLabel: "15 pages" };
const problems = (values: unknown) =>
  habitSchema.safeParse(values).error?.issues.map(({ path }) => path[0]) ?? [];

describe("habitSchema", () => {
  it("accepts a habit without the optional parts", () => {
    expect(problems(habit)).toEqual([]);
  });

  it("asks for a name and a target", () => {
    expect(problems(NEW_HABIT)).toEqual(["name", "targetLabel"]);
    expect(problems({ ...habit, name: "   " })).toEqual(["name"]);
  });

  it("removes spaces around text", () => {
    expect(habitSchema.parse({ ...habit, name: "  Read " }).name).toBe("Read");
  });

  it.each([
    ["name", 80],
    ["targetLabel", 60],
    ["easierLabel", 60],
    ["room", 40],
  ])("limits %s to %i characters", (field, max) => {
    expect(problems({ ...habit, [field]: "x".repeat(max) })).toEqual([]);
    expect(problems({ ...habit, [field]: "x".repeat(max + 1) })).toEqual([
      field,
    ]);
  });

  it.each([0, 128, 1.5])("refuses %s as active days", (activeDays) => {
    expect(problems({ ...habit, activeDays })).toEqual(["activeDays"]);
  });

  it.each(["00:00", "07:15", "23:59"])("accepts %s as a reminder", (time) => {
    expect(problems({ ...habit, remindAt: time })).toEqual([]);
  });

  it.each(["7:15", "24:00", "07:15:30", "soon"])(
    "refuses %s as a reminder",
    (time) => {
      expect(problems({ ...habit, remindAt: time })).toEqual(["remindAt"]);
    },
  );

  it("accepts every template as it is", () => {
    for (const template of [...HABIT_TEMPLATES, ...STARTER_HABITS]) {
      expect(problems({ ...template, remindAt: "" })).toEqual([]);
    }
  });
});
