import { describe, expect, it } from "vitest";

import { timezoneGroups } from "./timezones";

const optionsOf = (region: string, inUse: string[] = []) =>
  timezoneGroups(inUse).find((group) => group.region === region)?.options;

describe("timezoneGroups", () => {
  it("groups by region and reads like a place", () => {
    expect(optionsOf("America")).toContainEqual({
      value: "America/New_York",
      label: "New York",
    });
    expect(optionsOf("Europe")).toContainEqual({
      value: "Europe/Lisbon",
      label: "Lisbon",
    });
  });

  it("always has the ones in use, once each", () => {
    // Two names of the same place. Every browser knows only one of them.
    const values = optionsOf("Asia", ["Asia/Calcutta", "Asia/Kolkata"])?.map(
      ({ value }) => value,
    );
    expect(values).toContain("Asia/Calcutta");
    expect(values).toContain("Asia/Kolkata");
    expect(new Set(values).size).toBe(values?.length);
  });

  it("has a place for names without a region", () => {
    expect(optionsOf("Other", ["UTC"])).toContainEqual({
      value: "UTC",
      label: "UTC",
    });
  });
});
