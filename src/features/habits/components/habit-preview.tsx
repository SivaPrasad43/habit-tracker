"use client";

import { useId, useState } from "react";

import type { HabitValues } from "../schema";
import { HabitTile } from "./habit-tile";

/** The tile as it will look on Today. Checking it here saves nothing. */
export function HabitPreview({ habit }: { habit: HabitValues }) {
  const headingId = useId();
  const [status, setStatus] = useState<"done" | "easier" | null>(null);

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2 max-lg:order-first"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={headingId} className="text-sm font-medium">
          Preview
        </h2>
        <p className="font-mono text-xs text-muted-foreground">
          Tap the check to try it
        </p>
      </div>
      <HabitTile
        habit={{ ...habit, targetLabel: habit.targetLabel || "Target", status }}
        loggedTime="Just now"
        onLog={setStatus}
        onUndo={() => setStatus(null)}
      />
    </section>
  );
}
