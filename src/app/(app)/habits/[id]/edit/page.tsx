import type { Metadata } from "next";
import { Suspense } from "react";

import {
  EditHabitForm,
  HabitFormSkeleton,
} from "@/features/habits/components/habit-forms";

export const metadata: Metadata = { title: "Edit Habit" };

export default function EditHabitPage({
  params,
}: PageProps<"/habits/[id]/edit">) {
  return (
    <Suspense fallback={<HabitFormSkeleton />}>
      {params.then(({ id }) => (
        <EditHabitForm habitId={id} />
      ))}
    </Suspense>
  );
}
