import { describe, expect, it } from "vitest";

import { heatmapDay } from "./heatmap-day";

const day = {
  day: "2026-12-23",
  scheduled: 6,
  done: 0,
  easier: 0,
  quiet: 0,
  isEasierDay: false,
  isTravel: false,
};

describe("heatmapDay", () => {
  it.each([
    [{ quiet: 6 }, 0, "0 of 6"],
    [{ done: 2 }, 1, "2 of 6"],
    [{ done: 2, easier: 1 }, 2, "3 of 6"],
    [{ done: 5 }, 2, "5 of 6"],
    [{ done: 5, easier: 1 }, 3, "6 of 6"],
    [{ isTravel: true }, 0, "Trip"],
    [{ isTravel: true, done: 1 }, 1, "1 of 6"],
    [{ scheduled: 0 }, 0, "Nothing planned"],
  ])("%o is level %i, read as %s", (counts, level, text) => {
    expect(heatmapDay({ ...day, ...counts })).toEqual({
      day: "2026-12-23",
      level,
      text,
    });
  });
});
