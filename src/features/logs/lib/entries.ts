import type { Day } from "@/lib/dates";
import type { Enums } from "@/types/database";

export type LogStatus = Enums<"log_status">;

/** What someone wrote about a logged day. */
export type Reflection = {
  /** 1 to 5. */
  effort: number | null;
  feeling: string | null;
  note: string | null;
};

/** One habit on one day that was planned or logged. */
export type HabitEntry = Reflection & {
  habitId: string;
  day: Day;
  /** Null while nothing is logged. */
  status: LogStatus | null;
  /** Planned, passed and not logged. Never today, never while travelling. */
  isQuiet: boolean;
  loggedAt: string | null;
};

export const NO_REFLECTION: Reflection = {
  effort: null,
  feeling: null,
  note: null,
};

export function hasReflection({ effort, feeling, note }: Reflection) {
  return effort !== null || feeling !== null || note !== null;
}

export function countLogged(entries: readonly { status: LogStatus | null }[]) {
  return entries.filter(({ status }) => status !== null).length;
}
