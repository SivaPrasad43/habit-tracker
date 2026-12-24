import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import {
  HabitFormSkeleton,
  NewHabitForm,
} from "@/features/habits/components/habit-forms";

export const metadata: Metadata = { title: "New Habit" };

export default function NewHabitPage({
  searchParams,
}: PageProps<"/habits/new">) {
  return (
    <>
      <PageHeader
        eyebrow="Expand your rhythm"
        title="Add a habit that fits busy days"
        description="Pair a clear daily target with a smaller Easier version, so low-energy days keep your momentum moving."
      />
      <Suspense fallback={<HabitFormSkeleton />}>
        {searchParams.then(({ window }) => (
          <NewHabitForm
            dayWindow={window === "evening" ? "evening" : "morning"}
          />
        ))}
      </Suspense>
    </>
  );
}
