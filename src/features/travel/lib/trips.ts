import { type Day, formatDay } from "@/lib/dates";

/** Both days are part of the trip. */
export type Trip = { id: string; startDate: Day; endDate: Day };

export function tripOn(trips: readonly Trip[], day: Day) {
  return trips.find(
    ({ startDate, endDate }) => startDate <= day && day <= endDate,
  );
}

export function tripsBetween(trips: readonly Trip[], from: Day, to: Day) {
  return trips.filter(
    ({ startDate, endDate }) => startDate <= to && from <= endDate,
  );
}

/** For example `Dec 27 – 30`, or `Dec 30 – Jan 2`. */
export function describeTrip({
  startDate,
  endDate,
}: Pick<Trip, "startDate" | "endDate">) {
  const start = formatDay(startDate, { month: "short", day: "numeric" });
  if (startDate === endDate) return start;

  const isSameMonth = startDate.slice(0, 7) === endDate.slice(0, 7);
  const end = formatDay(endDate, {
    month: isSameMonth ? undefined : "short",
    day: "numeric",
  });
  return `${start} – ${end}`;
}
