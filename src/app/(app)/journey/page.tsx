import type { Metadata } from "next";
import { Suspense } from "react";

import {
  JourneyScreen,
  JourneyScreenSkeleton,
} from "@/features/journey/components/journey-screen";

export const metadata: Metadata = { title: "Journey" };

export default function JourneyPage() {
  return (
    <Suspense fallback={<JourneyScreenSkeleton />}>
      <JourneyScreen />
    </Suspense>
  );
}
