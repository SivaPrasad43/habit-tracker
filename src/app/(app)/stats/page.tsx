import type { Metadata } from "next";
import { Suspense } from "react";

import {
  StatsScreen,
  StatsScreenSkeleton,
} from "@/features/stats/components/stats-screen";

export const metadata: Metadata = { title: "Stats" };

export default function StatsPage({ searchParams }: PageProps<"/stats">) {
  return (
    <Suspense fallback={<StatsScreenSkeleton />}>
      {searchParams.then(({ range }) => (
        <StatsScreen range={range} />
      ))}
    </Suspense>
  );
}
