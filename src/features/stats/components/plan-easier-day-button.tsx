"use client";

import { Leaf, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useEasierDay } from "@/features/logs/hooks/use-easier-day";
import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

type PlanEasierDayButtonProps = { day: Day; isOn: boolean };

/** Turns a coming day into an Easier Day ahead of time. */
export function PlanEasierDayButton({
  day,
  isOn: savedIsOn,
}: PlanEasierDayButtonProps) {
  const { isOn, toggle } = useEasierDay(day, savedIsOn);
  const date = formatDay(day, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <Button
      onClick={toggle}
      className={cn(
        isOn && "bg-easier text-easier-foreground hover:bg-easier/80",
      )}
    >
      {isOn ? <Undo2 aria-hidden="true" /> : <Leaf aria-hidden="true" />}
      {isOn ? `Undo Easier Day on ${date}` : `Set Easier Day on ${date}`}
    </Button>
  );
}
