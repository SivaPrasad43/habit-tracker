import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { formatDay } from "@/lib/dates";

import { addMonths, firstDayOf, type Month } from "../lib/month";

export function MonthNav({ month }: { month: Month }) {
  return (
    <nav aria-label="Months" className="flex gap-2">
      <MonthLink month={addMonths(month, -1)} label="Previous month">
        <ChevronLeft aria-hidden="true" />
      </MonthLink>
      <MonthLink month={addMonths(month, 1)} label="Next month">
        <ChevronRight aria-hidden="true" />
      </MonthLink>
    </nav>
  );
}

type MonthLinkProps = {
  month: Month;
  label: string;
  children: React.ReactNode;
};

function MonthLink({ month, label, children }: MonthLinkProps) {
  const name = formatDay(firstDayOf(month), { month: "long", year: "numeric" });
  return (
    <Button variant="outline" size="icon" asChild>
      <Link
        href={`/calendar?month=${month}`}
        aria-label={`${label}, ${name}`}
        scroll={false}
      >
        {children}
      </Link>
    </Button>
  );
}
