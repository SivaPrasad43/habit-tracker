import { z } from "zod";

/** A clock time such as `20:30`, in the timezone of the user. */
export const clockSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time");

/** A browser that receives notifications, the way it describes itself. */
export const deviceSchema = z.object({
  endpoint: z.url().max(2048),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(200) }),
});

export type Device = z.infer<typeof deviceSchema>;
