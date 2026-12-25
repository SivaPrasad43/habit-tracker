"use client";

import { Plus } from "lucide-react";
import { useTransition } from "react";

import { runAction } from "@/lib/run-action";
import { cn } from "@/lib/utils";

import { saveHabit } from "../actions";
import { CATEGORIES } from "../lib/categories";
import { DAY_WINDOWS } from "../lib/day-windows";
import { STARTER_HABITS } from "../templates";
import { HabitIcon } from "./habit-icon";

/** Ready-made first habits, added with one tap. */
export function StarterHabits() {
  const [isPending, startTransition] = useTransition();

  return (
    <section
      aria-labelledby="starter-habits"
      className="flex flex-col gap-3 rounded-xl border bg-muted p-4"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h3 id="starter-habits" className="font-semibold">
          Popular First Anchors
        </h3>
        <p className="font-mono text-xs text-muted-foreground">1-tap add</p>
      </div>
      <ul className="flex flex-col gap-2">
        {STARTER_HABITS.map((habit) => (
          <li key={habit.name}>
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  await runAction(() => saveHabit({ ...habit, remindAt: "" }));
                })
              }
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition-opacity outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                CATEGORIES[habit.category].className,
              )}
            >
              <HabitIcon name={habit.icon} className="size-4 shrink-0" />
              <span className="flex flex-1 flex-col text-sm">
                <span className="font-semibold">
                  {habit.name}, {habit.targetLabel}
                </span>
                <span>
                  {DAY_WINDOWS[habit.dayWindow]} · Easier: {habit.easierLabel}
                </span>
              </span>
              <Plus className="size-4 shrink-0" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
