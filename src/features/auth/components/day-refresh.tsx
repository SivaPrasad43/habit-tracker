"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { type Day, dayIn } from "@/lib/dates";

type DayRefreshProps = { today: Day; timezone: string };

/** Reloads the data when someone returns to a page that was left open overnight. */
export function DayRefresh({ today, timezone }: DayRefreshProps) {
  const router = useRouter();

  useEffect(() => {
    function refreshOnNewDay() {
      if (document.hidden) return;
      if (dayIn(new Date(), timezone) !== today) router.refresh();
    }
    document.addEventListener("visibilitychange", refreshOnNewDay);
    return () =>
      document.removeEventListener("visibilitychange", refreshOnNewDay);
  }, [router, today, timezone]);

  return null;
}
