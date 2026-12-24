"use client";

import { NotebookPen } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LogToggle } from "@/features/logs/components/log-toggle";
import type { SetStatus } from "@/features/logs/hooks/use-habit-entries";
import { type HabitEntry, hasReflection } from "@/features/logs/lib/entries";
import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { describeLogTime } from "../lib/log-time";

const DAYS_AT_ONCE = 7;

type HabitHistoryProps = {
  /** Latest first. */
  entries: HabitEntry[];
  hasEasierVersion: boolean;
  /** The day whose note is open. */
  selectedDay: Day;
  today: Day;
  timezone: string;
  onSelect: (day: Day) => void;
  onSetStatus: SetStatus;
};

export function HabitHistory({
  entries,
  hasEasierVersion,
  selectedDay,
  today,
  timezone,
  onSelect,
  onSetStatus,
}: HabitHistoryProps) {
  const [shownCount, setShownCount] = useState(DAYS_AT_ONCE);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Editable History</h2>
        </CardTitle>
        <CardAction className="text-xs text-muted-foreground">
          Pick a day for its note
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <ol className="flex flex-col gap-2">
          {entries.slice(0, shownCount).map((entry) => {
            const { day, status } = entry;
            const isSelected = day === selectedDay;
            return (
              <li
                key={day}
                className={cn(
                  "relative flex min-h-15 items-center justify-between gap-2 rounded-lg border border-transparent bg-muted px-4 py-2",
                  isSelected && "border-foreground",
                )}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(day)}
                  // Fills the row, so a tap next to the text works too.
                  className="flex min-w-0 flex-col items-start rounded-lg text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
                >
                  <span className="flex items-center gap-1.5 font-semibold">
                    {formatDay(day, {
                      weekday: day === today ? undefined : "short",
                      month: "short",
                      day: "numeric",
                    })}
                    {day === today && " · Today"}
                    {hasReflection(entry) && (
                      <>
                        <NotebookPen className="size-3.5" aria-hidden="true" />
                        <span className="sr-only">Has a note</span>
                      </>
                    )}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {describeLogTime(entry, { today, timezone })}
                  </span>
                </button>
                <div className="relative">
                  <LogToggle
                    label={formatDay(day, { month: "long", day: "numeric" })}
                    status={status}
                    hasEasierVersion={hasEasierVersion}
                    onChange={(next) => onSetStatus(entry, next)}
                  />
                </div>
              </li>
            );
          })}
        </ol>
        {entries.length > shownCount && (
          <Button
            variant="outline"
            onClick={() => setShownCount(shownCount + DAYS_AT_ONCE)}
          >
            Show Earlier Days
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
