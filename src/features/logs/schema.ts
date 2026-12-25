import { z } from "zod";

/** Limits match the database. */
export const reflectionSchema = z.object({
  effort: z.int().min(1).max(5).nullable(),
  feeling: z.string().trim().min(1).max(40).nullable(),
  note: z.string().trim().max(1000, "Keep it under 1001 characters").nullable(),
});

export const logSchema = z.object({
  habitId: z.uuid(),
  day: z.iso.date(),
  status: z.enum(["done", "easier"]),
  /** Only sent to bring back a removed log. A new log gets the current time. */
  loggedAt: z.iso.datetime({ offset: true }).optional(),
  ...reflectionSchema.partial().shape,
});

export const logKeySchema = logSchema.pick({ habitId: true, day: true });
