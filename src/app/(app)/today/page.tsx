import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <>
      <PageHeader eyebrow="Your day" title="Today" />
      <EmptyState
        title="No habits scheduled yet"
        description="Your morning and evening habits will show up here."
      />
    </>
  );
}
