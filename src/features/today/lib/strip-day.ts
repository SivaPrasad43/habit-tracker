import type { DaySummary } from "@/features/logs/queries";
import type { Day } from "@/lib/dates";

export type StripDay = {
  kind: "logged" | "easier" | "today" | "travel" | "plain";
  text: string;
};

/** How a day looks in the week strip. A day without logs is never marked as missed. */
export function stripDay(summary: DaySummary, today: Day): StripDay {
  const logged = summary.done + summary.easier;
  const count = `${logged}/${summary.scheduled}`;

  if (summary.day === today) {
    if (summary.isTravel && logged === 0)
      return { kind: "today", text: "Trip" };
    return { kind: "today", text: summary.scheduled > 0 ? count : "–" };
  }
  if (logged > 0) {
    return summary.isEasierDay
      ? { kind: "easier", text: "Easier" }
      : { kind: "logged", text: count };
  }
  if (summary.isTravel) return { kind: "travel", text: "Trip" };
  // Planned ahead.
  if (summary.isEasierDay && summary.day > today) {
    return { kind: "easier", text: "Easier" };
  }
  if (summary.quiet > 0) return { kind: "plain", text: "Quiet" };
  return { kind: "plain", text: "–" };
}
