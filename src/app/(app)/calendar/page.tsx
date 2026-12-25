import type { Metadata } from "next";
import { Suspense } from "react";

import {
  CalendarScreen,
  CalendarScreenSkeleton,
} from "@/features/calendar/components/calendar-screen";

export const metadata: Metadata = { title: "Calendar" };

export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <Suspense fallback={<CalendarScreenSkeleton />}>
      {searchParams.then(({ month }) => (
        <CalendarScreen month={month} />
      ))}
    </Suspense>
  );
}
