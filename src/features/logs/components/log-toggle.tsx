"use client";

import { Check, Leaf } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn, ignoreDoubleClick } from "@/lib/utils";

import type { LogStatus } from "../lib/entries";

const CHOICES = {
  easier: {
    label: "Easier",
    icon: Leaf,
    pressedClassName: "bg-easier text-easier-foreground hover:bg-easier/80",
  },
  done: {
    label: "Done",
    icon: Check,
    pressedClassName: "bg-lime text-lime-foreground hover:bg-lime/80",
  },
} satisfies Record<LogStatus, unknown>;

type LogToggleProps = {
  /** What is being logged, for screen readers. */
  label: string;
  status: LogStatus | null;
  hasEasierVersion: boolean;
  onChange: (status: LogStatus | null) => void;
};

/** One tap logs, a tap on the other one switches, a second tap removes. */
export function LogToggle({
  label,
  status,
  hasEasierVersion,
  onChange,
}: LogToggleProps) {
  const choices: LogStatus[] =
    hasEasierVersion || status === "easier" ? ["easier", "done"] : ["done"];

  return (
    <div className="flex shrink-0 gap-1">
      {choices.map((choice) => {
        const { label: name, icon: Icon, pressedClassName } = CHOICES[choice];
        const isPressed = choice === status;
        return (
          <Button
            key={choice}
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={isPressed}
            aria-label={`${name}: ${label}`}
            onClick={ignoreDoubleClick(() =>
              onChange(isPressed ? null : choice),
            )}
            className={cn(
              // Wide enough for the icon, so nothing moves when it appears.
              "min-w-19 gap-1 max-sm:h-10",
              isPressed && ["border-transparent", pressedClassName],
            )}
          >
            {isPressed && <Icon className="size-3.5" aria-hidden="true" />}
            {name}
          </Button>
        );
      })}
    </div>
  );
}
