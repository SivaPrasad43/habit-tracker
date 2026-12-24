import { z } from "zod";

import { addDays } from "@/lib/dates";

/** Long enough for any trip, short enough to catch a mistyped year. */
const LONGEST_TRIP_DAYS = 366;

/** `abort` keeps the checks below from calculating with something that is no date. */
const day = (error: string) => z.iso.date({ error, abort: true });

/** Used by the form and again on the server. */
export const tripSchema = z
  .object({
    startDate: day("Pick the first day"),
    endDate: day("Pick the last day"),
  })
  .refine(({ startDate, endDate }) => startDate <= endDate, {
    path: ["endDate"],
    message: "The last day is before the first",
  })
  .refine(
    ({ startDate, endDate }) => endDate < addDays(startDate, LONGEST_TRIP_DAYS),
    { path: ["endDate"], message: "A trip can last up to a year" },
  );

export type TripValues = z.infer<typeof tripSchema>;
