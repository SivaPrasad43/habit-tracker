import { Plus } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StarterHabits } from "@/features/habits/components/starter-habits";
import {
  DAY_WINDOW_KEYS,
  DAY_WINDOWS,
} from "@/features/habits/lib/day-windows";

const WINDOW_HINTS = {
  morning: "Add an anchor like hydration, breathwork or focused work.",
  evening: "Wind-down rituals work best with a 1-line fallback.",
};

/** The Today screen before the first habit exists. */
export function FirstHabit() {
  return (
    <>
      <section className="grid items-center gap-6 rounded-2xl border p-5 sm:p-8 lg:grid-cols-[1.4fr_1fr] lg:gap-10">
        <div className="flex flex-col items-start gap-4">
          <Badge variant="secondary" className="h-7 px-3">
            Day 0 · Clean Slate
          </Badge>
          <h2 className="font-heading text-3xl font-medium tracking-tight text-balance">
            Begin your daily rhythm with one small anchor
          </h2>
          <p className="max-w-prose text-muted-foreground">
            You don&rsquo;t need a full routine on day one. Pick one habit you
            can finish in under five minutes, pair it with an Easier version,
            and build momentum without pressure.
          </p>
          <Button variant="action" size="lg" asChild>
            <Link href="/habits/new">
              <Plus aria-hidden="true" />
              Create First Habit
            </Link>
          </Button>
        </div>
        <StarterHabits />
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {DAY_WINDOW_KEYS.map((dayWindow) => (
          <section
            key={dayWindow}
            className="flex flex-col items-start gap-3 rounded-2xl bg-muted p-5"
          >
            <h2 className="font-heading text-2xl font-medium tracking-tight">
              {DAY_WINDOWS[dayWindow]}
            </h2>
            <p className="text-sm text-muted-foreground">
              No {dayWindow} habits yet. {WINDOW_HINTS[dayWindow]}
            </p>
            <Button variant="outline" asChild>
              <Link href={`/habits/new?window=${dayWindow}`}>
                <Plus aria-hidden="true" />
                Add {DAY_WINDOWS[dayWindow]} Habit
              </Link>
            </Button>
          </section>
        ))}
      </div>
    </>
  );
}
