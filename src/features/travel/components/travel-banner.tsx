import { Plane } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/dates";

import type { Trip } from "../lib/trips";

/** Stands where the next habit would be while targets are paused. */
export function TravelBanner({ trip }: { trip: Trip }) {
  return (
    <section
      aria-label="Travel Mode"
      className="flex min-h-32 flex-col justify-between gap-4 rounded-2xl border border-dashed border-muted-foreground/50 bg-muted p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="flex items-center gap-2 font-heading text-2xl font-medium tracking-tight sm:text-3xl">
          <Plane className="size-6 shrink-0" aria-hidden="true" />
          Targets are paused
        </h2>
        <p className="text-sm">
          Your trip lasts through{" "}
          {formatDay(trip.endDate, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
          . Anything you log still counts.
        </p>
      </div>
      <Button variant="outline" asChild>
        <Link href="/calendar">Change Dates</Link>
      </Button>
    </section>
  );
}
