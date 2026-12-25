import { addDays, type Day } from "@/lib/dates";

export const RANGE_KEYS = ["7-days", "30-days", "year"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export const DEFAULT_RANGE: RangeKey = "30-days";

export type StatsRange = {
  /** For the switch. */
  label: string;
  /** For the cards. */
  period: string;
  /** Every range ends today. */
  firstDay: Day;
};

/** Reads the range from the address bar, where it can be anything. */
export function parseRange(value: unknown): RangeKey {
  return RANGE_KEYS.find((key) => key === value) ?? DEFAULT_RANGE;
}

export function rangesOn(today: Day): Record<RangeKey, StatsRange> {
  const year = today.slice(0, 4);
  return {
    "7-days": {
      label: "7 Days",
      period: "Last 7 days",
      firstDay: addDays(today, -6),
    },
    "30-days": {
      label: "30 Days",
      period: "Last 30 days",
      firstDay: addDays(today, -29),
    },
    year: {
      label: year,
      period: `${year} so far`,
      firstDay: `${year}-01-01`,
    },
  };
}
