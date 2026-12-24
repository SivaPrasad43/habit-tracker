import type { Metadata } from "next";
import { Suspense } from "react";

import {
  TodayScreen,
  TodayScreenSkeleton,
} from "@/features/today/components/today-screen";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<TodayScreenSkeleton />}>
      <TodayScreen />
    </Suspense>
  );
}
