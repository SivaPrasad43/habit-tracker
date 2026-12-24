"use client";

import {
  createContext,
  use,
  useOptimistic,
  useTransition,
  type ReactNode,
} from "react";

import { logHabit, undoLog } from "@/features/logs/actions";
import type { DayHabit, LogStatus } from "@/features/logs/queries";
import type { Day } from "@/lib/dates";
import { runAction } from "@/lib/run-action";

type TodayContextValue = {
  habits: DayHabit[];
  isEasierDay: boolean;
  timezone: string;
  log: (habitId: string, status: LogStatus) => void;
  undo: (habitId: string) => void;
};

const TodayContext = createContext<TodayContextValue | null>(null);

type LogChange = Pick<DayHabit, "status" | "loggedAt"> & { habitId: string };

type TodayProviderProps = {
  /** The day on screen. Sent with each log, so a page left open past midnight stays right. */
  day: Day;
  timezone: string;
  isEasierDay: boolean;
  habits: DayHabit[];
  children: ReactNode;
};

/**
 * Shares today's habits with every part of the screen. A tap shows at once and
 * falls back by itself if the server refuses it.
 */
export function TodayProvider({
  day,
  timezone,
  isEasierDay,
  habits: savedHabits,
  children,
}: TodayProviderProps) {
  const [, startTransition] = useTransition();
  const [habits, showChange] = useOptimistic(
    savedHabits,
    (current, { habitId, ...change }: LogChange) =>
      current.map((habit) =>
        habit.id === habitId ? { ...habit, ...change } : habit,
      ),
  );

  function log(habitId: string, status: LogStatus) {
    startTransition(async () => {
      showChange({ habitId, status, loggedAt: new Date().toISOString() });
      await runAction(() => logHabit({ habitId, day, status }));
    });
  }

  function undo(habitId: string) {
    startTransition(async () => {
      showChange({ habitId, status: null, loggedAt: null });
      await runAction(() => undoLog({ habitId, day }));
    });
  }

  return (
    <TodayContext value={{ habits, isEasierDay, timezone, log, undo }}>
      {children}
    </TodayContext>
  );
}

export function useToday() {
  const today = use(TodayContext);
  if (!today) throw new Error("useToday needs a TodayProvider above it");
  return today;
}
