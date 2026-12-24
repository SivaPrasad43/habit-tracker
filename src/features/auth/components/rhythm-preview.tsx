import { Check, Leaf } from "lucide-react";

import { cn } from "@/lib/utils";

const WEEK = [
  { day: "Mon", state: "done" },
  { day: "Tue", state: "done" },
  { day: "Wed", state: "easier" },
  { day: "Thu", state: "quiet" },
  { day: "Fri", state: "done" },
  { day: "Sat", state: "easier" },
  { day: "Sun", state: "done" },
] as const;

const STATES = {
  done: { label: "Done", className: "bg-moss text-moss-foreground" },
  easier: {
    label: "Easier version",
    className: "bg-easier text-easier-foreground",
  },
  quiet: { label: "Quiet day", className: "border border-dashed bg-card" },
};

/** A sample week showing the idea: easier days count, quiet days are fine. */
export function RhythmPreview() {
  return (
    <figure className="flex flex-col gap-4 rounded-2xl border bg-muted p-4 sm:p-5">
      <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEK.map(({ day, state }) => (
          <li key={day} className="flex flex-col items-center gap-2">
            <span
              className={cn(
                "flex aspect-square w-full items-center justify-center rounded-md",
                STATES[state].className,
              )}
            >
              {state === "done" && <Check className="size-4" aria-hidden />}
              {state === "easier" && <Leaf className="size-4" aria-hidden />}
              <span className="sr-only">{STATES[state].label}</span>
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {day}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="text-sm text-muted-foreground">
        Six of seven days. The easier ones count, and the quiet one resets
        nothing.
      </figcaption>
    </figure>
  );
}
