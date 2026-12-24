import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Calendar" };

export default function CalendarPage() {
  return (
    <>
      <PageHeader eyebrow="Monthly rhythm" title="Calendar" />
      <EmptyState
        title="Nothing logged this month"
        description="Each day fills with colour as you log habits."
      />
    </>
  );
}
