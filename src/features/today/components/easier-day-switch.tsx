"use client";

import { Leaf } from "lucide-react";
import { useOptimistic, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { setEasierDay } from "@/features/logs/actions";
import type { Day } from "@/lib/dates";
import { runAction } from "@/lib/run-action";
import { cn } from "@/lib/utils";

type EasierDaySwitchProps = { day: Day; isOn: boolean };

export function EasierDaySwitch({
  day,
  isOn: savedIsOn,
}: EasierDaySwitchProps) {
  const [, startTransition] = useTransition();
  const [isOn, setIsOn] = useOptimistic(savedIsOn);

  function toggle() {
    startTransition(async () => {
      setIsOn(!isOn);
      await runAction(() => setEasierDay({ day, isOn: !isOn }));
    });
  }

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
