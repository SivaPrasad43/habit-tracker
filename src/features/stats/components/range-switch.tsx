import Link from "next/link";

import { cn } from "@/lib/utils";

import {
  DEFAULT_RANGE,
  RANGE_KEYS,
  type RangeKey,
  type StatsRange,
} from "../lib/ranges";

type RangeSwitchProps = {
  ranges: Record<RangeKey, StatsRange>;
  current: RangeKey;
};

export function RangeSwitch({ ranges, current }: RangeSwitchProps) {
  return (
    <nav
      aria-label="Range"
      className="flex gap-1 rounded-full border bg-muted p-1 max-sm:w-full"
    >
      {RANGE_KEYS.map((key) => (
        <Link
          key={key}
          href={key === DEFAULT_RANGE ? "/stats" : `/stats?range=${key}`}
          scroll={false}
          aria-current={key === current ? "true" : undefined}
          className={cn(
            "flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:flex-1",
            key === current
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          {ranges[key].label}
        </Link>
      ))}
    </nav>
  );
}
