import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "New Habit" };

export default function NewHabitPage() {
  return (
    <>
      <PageHeader eyebrow="Expand your rhythm" title="Add a habit" />
      <EmptyState
        title="The habit form is on its way"
        description="You will set a daily target and a smaller Easier version here."
      />
    </>
  );
}
