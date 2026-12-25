import { CirclePlus, Sparkles } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { countOf } from "@/lib/count-of";

/** Before this many active days, a pattern would only be a guess. */
export const UNLOCK_DAYS = 3;

type UnlockBannerProps = { activeDays: number; hasHabits: boolean };

export function UnlockBanner({ activeDays, hasHabits }: UnlockBannerProps) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-xl font-medium tracking-tight">
            Patterns unlock after {UNLOCK_DAYS} active days
          </h2>
          <p className="max-w-prose text-sm text-muted-foreground">
            {activeDays > 0 &&
              `${countOf(activeDays, "day")} in, ${UNLOCK_DAYS - activeDays} to go. `}
            Once you log your first few days, Cadence starts to compare your
            weekdays and times of day, and suggests small changes that help.
          </p>
        </div>
      </div>
      <Button variant="action" asChild>
        {hasHabits ? (
          <Link href="/today">Log Today</Link>
        ) : (
          <Link href="/habits/new">
            <CirclePlus aria-hidden="true" />
            Create First Habit
          </Link>
        )}
      </Button>
    </section>
  );
}
