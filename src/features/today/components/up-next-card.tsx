"use client";

import { CircleCheckBig, Leaf } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CATEGORIES } from "@/features/habits/lib/categories";
import type { DayWindow } from "@/features/habits/lib/day-windows";
import { describeChoice, logChoices } from "@/features/habits/lib/log-choices";
import { ignoreDoubleClick } from "@/lib/utils";

import { nextHabit } from "../lib/next-habit";
import { useToday } from "./today-provider";

export function UpNextCard({ currentWindow }: { currentWindow: DayWindow }) {
  const { habits, isEasierDay, log } = useToday();
  const habit = nextHabit(habits, currentWindow);

  if (!habit) {
    return (
      <Banner>
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-2xl font-medium tracking-tight sm:text-3xl">
            All done for today
          </h2>
          <p className="text-sm">
            Everything you planned is logged. The rest of the day is yours.
          </p>
        </div>
      </Banner>
    );
  }

  const { main, other } = logChoices(habit, isEasierDay);

  return (
    <Banner>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="outline" className="h-6 bg-card">
            Up next
          </Badge>
          {CATEGORIES[habit.category].label}
          {habit.room && ` · ${habit.room}`}
        </p>
        <h2 className="font-heading text-2xl font-medium tracking-tight break-words sm:text-3xl">
          {habit.name}
        </h2>
        <p className="font-mono text-xs">{main.amount}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          className="max-sm:flex-1"
          onClick={ignoreDoubleClick(() => log(habit.id, main.status))}
        >
          {main.status === "easier" ? (
            <Leaf aria-hidden="true" />
          ) : (
            <CircleCheckBig aria-hidden="true" />
          )}
          Mark as Complete
        </Button>
        {other && (
          <Button
            variant="outline"
            className="max-w-full"
            onClick={ignoreDoubleClick(() => log(habit.id, other.status))}
          >
            <span className="truncate">{describeChoice(other)}</span>
          </Button>
        )}
      </div>
    </Banner>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-label="Up next"
      className="flex min-h-32 flex-col justify-between gap-4 rounded-2xl bg-linear-to-r from-mind via-body to-focus p-5 sm:flex-row sm:items-center sm:p-6"
    >
      {children}
    </section>
  );
}
