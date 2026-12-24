import { describe, expect, it } from "vitest";

import { addDays } from "@/lib/dates";
import { testEntry } from "@/test/fixtures";

import { habitHeatmap } from "./habit-heatmap";
import { describeLogTime } from "./log-time";
import { currentRhythm } from "./rhythm";
import { usualTime } from "./usual-time";
import { weeklyPattern } from "./weekly-pattern";

const today = "2026-12-24";
const openToday = testEntry({ day: today, isQuiet: false });

/** One entry per letter: d(one), e(asier), q(uiet) or t(rip), ending yesterday. */
function history(letters: string) {
  return [...letters].map((letter, index) =>
    testEntry({
      day: addDays(today, index - letters.length),
      status: letter === "d" ? "done" : letter === "e" ? "easier" : null,
      ...(letter === "t" && { isQuiet: false }),
    }),
  );
}

describe("currentRhythm", () => {
  it("looks at the last ten days", () => {
    expect(currentRhythm(history("qqqddddeddqd"))).toEqual({
      logged: 8,
      days: 10,
    });
  });

  it("is not lowered by trips or by today still being open", () => {
    expect(currentRhythm([...history("ddttd"), openToday])).toEqual({
      logged: 3,
      days: 3,
    });
  });

  it("starts empty", () => {
    expect(currentRhythm([])).toEqual({ logged: 0, days: 0 });
  });
});

describe("weeklyPattern", () => {
  it("adds up each weekday and leaves trips out", () => {
    // Ends on Wednesday, December 23.
    const pattern = weeklyPattern([...history("dtdeqdqd"), openToday]);
    expect(pattern[3]).toEqual({ done: 2, easier: 0, quiet: 0 });
    expect(pattern[4]).toEqual({ done: 0, easier: 0, quiet: 0 });
    expect(pattern[6]).toEqual({ done: 0, easier: 1, quiet: 0 });
    expect(pattern[0]).toEqual({ done: 0, easier: 0, quiet: 1 });
  });
});

describe("usualTime", () => {
  const at = (time: string, index: number, loggedOn?: string) => {
    const day = `2026-12-${10 + index}`;
    return testEntry({
      day,
      status: "done",
      loggedAt: `${loggedOn ?? day}T${time}:00Z`,
    });
  };
  const times = ["07:00", "07:10", "07:20", "07:30", "17:00"];

  it("takes the middle one, in the time zone of the person", () => {
    const entries = times.map((time, index) => at(time, index));
    expect(usualTime(entries, "UTC")).toBe("07:20 AM");
    expect(usualTime(entries, "Asia/Kolkata")).toBe("12:50 PM");
  });

  it("needs five days that were logged on the day itself", () => {
    const entries = times.map((time, index) =>
      at(time, index, index === 0 ? today : undefined),
    );
    expect(usualTime(entries, "UTC")).toBeNull();
  });
});

describe("habitHeatmap", () => {
  it("has a cell for every day, also without an entry", () => {
    const trips = [
      { id: "trip", startDate: "2026-12-19", endDate: "2026-12-19" },
    ];
    const cells = habitHeatmap([...history("deq"), openToday], {
      from: "2026-12-19",
      today,
      trips,
    });
    expect(cells).toEqual([
      { day: "2026-12-19", level: "off", text: "Trip" },
      { day: "2026-12-20", level: "off", text: "Not planned" },
      { day: "2026-12-21", level: 3, text: "Done" },
      { day: "2026-12-22", level: 1, text: "Easier" },
      { day: "2026-12-23", level: 0, text: "Quiet" },
      { day: "2026-12-24", level: "off", text: "Still open" },
    ]);
  });
});

describe("describeLogTime", () => {
  const options = { today, timezone: "Asia/Kolkata" };

  it("says when a day was logged", () => {
    expect(describeLogTime(testEntry({ status: "done" }), options)).toBe(
      "Logged 01:00 PM",
    );
  });

  it("says when a day was filled in later", () => {
    const entry = testEntry({
      status: "done",
      loggedAt: "2026-12-23T19:00:00Z",
    });
    // Already the 24th in India.
    expect(describeLogTime(entry, options)).toBe("Added on Dec 24");
  });

  it("says why a day has no log", () => {
    expect(describeLogTime(testEntry(), options)).toBe("Quiet day");
    expect(describeLogTime(openToday, options)).toBe("Still open");
    expect(describeLogTime(testEntry({ isQuiet: false }), options)).toBe(
      "On a trip",
    );
  });
});
