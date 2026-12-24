import type { Metadata } from "next";
import { Suspense } from "react";

import {
  HabitDetailScreen,
  HabitDetailSkeleton,
} from "@/features/habit-detail/components/habit-detail-screen";

export const metadata: Metadata = { title: "Habit" };

export default function HabitPage({ params }: PageProps<"/habits/[id]">) {
  return (
    <Suspense fallback={<HabitDetailSkeleton />}>
      {params.then(({ id }) => (
        <HabitDetailScreen habitId={id} />
      ))}
    </Suspense>
  );
}
