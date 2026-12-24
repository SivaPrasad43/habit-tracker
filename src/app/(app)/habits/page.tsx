import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import {
  HabitList,
  HabitListSkeleton,
} from "@/features/habits/components/habit-list";

export const metadata: Metadata = { title: "All Habits" };

export default function HabitsPage() {
  return (
    <>
      <PageHeader eyebrow="Your routine" title="All habits" />
      <Suspense fallback={<HabitListSkeleton />}>
        <HabitList />
      </Suspense>
    </>
  );
}
