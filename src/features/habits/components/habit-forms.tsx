import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getUserClock } from "@/features/auth/queries";

import type { DayWindow } from "../lib/day-windows";
import { getHabits, type Habit } from "../queries";
import { NEW_HABIT } from "../schema";
import { ArchiveButton, DeleteButton } from "./habit-actions";
import { HabitForm } from "./habit-form";

export async function NewHabitForm({ dayWindow }: { dayWindow: DayWindow }) {
  const [{ today }, habits] = await Promise.all([getUserClock(), getHabits()]);

  return (
    <HabitForm
      // The page stays in memory, so another part of the day needs a new form.
      key={dayWindow}
      initialValues={{ ...NEW_HABIT, dayWindow }}
      today={today}
      otherHabits={countActive(habits)}
    />
  );
}

export async function EditHabitForm({ habitId }: { habitId: string }) {
  const [{ today }, habits] = await Promise.all([getUserClock(), getHabits()]);
  const habit = habits.find(({ id }) => id === habitId);
  if (!habit) notFound();
  // An archived habit is restored first, which its own page offers.
  if (habit.isArchived) redirect(`/habits/${habit.id}`);

  return (
    <>
      <PageHeader eyebrow="Edit habit" title={habit.name}>
        <div className="flex gap-2">
          <ArchiveButton habit={habit} />
          <DeleteButton habit={habit} redirectTo="/today" />
        </div>
      </PageHeader>
      <HabitForm
        habitId={habit.id}
        initialValues={habit}
        today={today}
        otherHabits={countActive(habits.filter(({ id }) => id !== habitId))}
      />
    </>
  );
}

function countActive(habits: Habit[]): Record<DayWindow, number> {
  const counts = { morning: 0, evening: 0 };
  for (const { isArchived, dayWindow } of habits) {
    if (!isArchived) counts[dayWindow] += 1;
  }
  return counts;
}

export function HabitFormSkeleton() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr]">
      <Skeleton className="h-160 rounded-2xl" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}
