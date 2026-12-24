import type { Metadata } from "next";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Journey" };

export default function JourneyPage() {
  return (
    <>
      <PageHeader eyebrow="60-day map" title="Journey" />
      <EmptyState
        title="Your journey starts with one habit"
        description="Quiet days pause your progress. They never reset it."
      />
    </>
  );
}
