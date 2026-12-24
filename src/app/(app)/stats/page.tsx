import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Stats" };

export default function StatsPage() {
  return (
    <>
      <PageHeader eyebrow="Long-term rhythm" title="Stats & Insights" />
      <EmptyState
        title="Patterns unlock after 3 active days"
        description="Log a few days to see your rhythm, categories and gentle suggestions."
      />
    </>
  );
}
