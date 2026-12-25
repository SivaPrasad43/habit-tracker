"use client";

import { Leaf } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useEasierDay } from "@/features/logs/hooks/use-easier-day";
import type { Day } from "@/lib/dates";
import { cn } from "@/lib/utils";

type EasierDaySwitchProps = { day: Day; isOn: boolean };

export function EasierDaySwitch({
  day,
  isOn: savedIsOn,
}: EasierDaySwitchProps) {
  const { isOn, toggle } = useEasierDay(day, savedIsOn);

  return (
    <Button
      variant="secondary"
      role="switch"
      aria-checked={isOn}
      aria-label="Easier Day"
      onClick={toggle}
      className={cn(
        "max-sm:size-11 max-sm:p-0",
        isOn &&
          "border-transparent bg-easier text-easier-foreground hover:bg-easier/80",
      )}
    >
      <Leaf aria-hidden="true" />
      <span className="max-sm:hidden">Easier Day: {isOn ? "On" : "Off"}</span>
    </Button>
  );
}
