import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { CATEGORIES } from "../lib/categories";
import { DAY_WINDOWS } from "../lib/day-windows";
import { describeWeekdays } from "../lib/weekdays";
import { getHabits, type Habit } from "../queries";
import { DeleteButton, RestoreButton } from "./habit-actions";
import { HabitIcon } from "./habit-icon";

/** Every habit, including the ones that are not planned today. */
export async function HabitList() {
  const habits = await getHabits();
  const active = habits.filter(({ isArchived }) => !isArchived);
  const archived = habits.filter(({ isArchived }) => isArchived);

  return (
    <>
      {active.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {active.map((habit) => (
            <HabitRow key={habit.id} habit={habit}>
              <Button variant="outline" asChild>
                <Link
                  href={`/habits/${habit.id}/edit`}
                  aria-label={`Edit ${habit.name}`}
                >
                  Edit
                </Link>
              </Button>
            </HabitRow>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No active habits"
          description="Add one, or bring back a habit you archived."
        />
      )}

      {archived.length > 0 && (
        <section
          aria-labelledby="archived-habits"
          className="flex flex-col gap-3"
        >
          <h2
            id="archived-habits"
            className="font-heading text-2xl font-medium tracking-tight"
          >
            Archived
          </h2>
          <ul className="flex flex-col gap-2">
            {archived.map((habit) => (
              <HabitRow key={habit.id} habit={habit}>
                <RestoreButton habit={habit} />
                <DeleteButton habit={habit} />
              </HabitRow>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function HabitRow({
  habit,
  children,
}: {
  habit: Habit;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border p-3 sm:p-4">
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full",
          CATEGORIES[habit.category].className,
        )}
      >
        <HabitIcon name={habit.icon} className="size-4" />
      </span>
      <div className="min-w-40 flex-1">
        <p className="font-semibold break-words">{habit.name}</p>
        <p className="text-sm text-muted-foreground">
          {DAY_WINDOWS[habit.dayWindow]} · {describeWeekdays(habit.activeDays)}{" "}
          · {habit.targetLabel}
        </p>
      </div>
      <div className="flex gap-2">{children}</div>
    </li>
  );
}

export function HabitListSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {[1, 2, 3, 4].map((row) => (
        <Skeleton key={row} className="h-19 rounded-2xl" />
      ))}
    </div>
  );
}
