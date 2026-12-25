import { describe, expect, it } from "vitest";

import { addCounts, rhythmPercent } from "./counts";

describe("rhythmPercent", () => {
  it("counts an Easier version in full", () => {
    expect(rhythmPercent({ done: 1, easier: 2, quiet: 1 })).toBe(75);
  });

  it("has no value when nothing was planned", () => {
    expect(rhythmPercent({ done: 0, easier: 0, quiet: 0 })).toBeNull();
    expect(rhythmPercent(addCounts([]))).toBeNull();
  });
});

describe("addCounts", () => {
  it("adds each kind up", () => {
    const total = addCounts([
      { done: 1, easier: 2, quiet: 3 },
      { done: 10, easier: 20, quiet: 30 },
    ]);
    expect(total).toEqual({ done: 11, easier: 22, quiet: 33 });
  });
});
