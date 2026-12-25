import { Flag, Lock, type LucideIcon, Zap } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { FirstStepButton } from "@/features/habits/components/first-step-button";
import { cn } from "@/lib/utils";

import {
  JOURNEY_LENGTH,
  type JourneyLevel,
  journeyLevels,
  journeyStatus,
} from "../lib/levels";
import type { JourneyProgress } from "../queries";
import { JourneyScene } from "./journey-scene";

type JourneyMapProps = { progress: JourneyProgress; hasHabits: boolean };

export function JourneyMap({ progress, hasHabits }: JourneyMapProps) {
  const { day, next } = journeyStatus(progress);
  const hasStarted = day > 0;

  return (
    <Card className="pt-0">
      {/* This brown is where the ground of the picture ends, in both themes. */}
      <div className="relative bg-[#2a1610] text-white">
        <JourneyScene
          day={day}
          className="h-44 w-full sm:absolute sm:inset-0 sm:h-full"
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#2a1610] from-40% to-transparent to-60% sm:bg-linear-to-tr sm:from-10% sm:to-50%" />
        <div className="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-5 pt-1 pb-5 sm:px-6 sm:pt-36">
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-2xl font-medium tracking-tight">
              {JOURNEY_LENGTH}-Day Journey Map
            </h2>
            <p className="max-w-md text-pretty">
              Eight checkpoints. A quiet day never takes back one you have
              already reached.
            </p>
          </div>
          <p
            className={cn(
              "rounded-full px-3 py-1 font-mono text-xs font-medium",
              hasStarted
                ? "bg-lime text-lime-foreground"
                : "bg-white text-black",
            )}
          >
            Day {day} / {JOURNEY_LENGTH}
          </p>
        </div>
      </div>

      <CardContent className="flex flex-col gap-5 max-sm:px-4">
        {!hasStarted && (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p>{next}.</p>
            <FirstStepButton hasHabits={hasHabits} />
          </div>
        )}
        <ol className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {journeyLevels(progress).map((level) => (
            <LevelCard key={level.level} hasStarted={hasStarted} {...level} />
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

const LOOKS: Record<
  JourneyLevel["state"],
  { icon: LucideIcon; className: string }
> = {
  saved: {
    icon: Flag,
    className: "border-transparent bg-easier text-easier-foreground",
  },
  current: {
    icon: Zap,
    className: "border-lime-foreground bg-lime text-lime-foreground",
  },
  locked: { icon: Lock, className: "bg-muted text-muted-foreground" },
};

type LevelCardProps = JourneyLevel & { hasStarted: boolean };

function LevelCard({
  level,
  name,
  firstDay,
  lastDay,
  state,
  text,
  hasStarted,
}: LevelCardProps) {
  const { icon: Icon, className } = LOOKS[state];

  return (
    <li
      aria-current={state === "current" ? "step" : undefined}
      className={cn(
        "flex flex-col gap-1 rounded-lg border p-3 sm:p-4",
        className,
        // Nothing is reached yet, so the first level only stands out.
        state === "current" &&
          !hasStarted &&
          "border-foreground bg-card text-card-foreground",
      )}
    >
      <p className="flex items-start justify-between gap-2 font-mono text-xs">
        <span>
          LV {level}
          <span className="max-sm:hidden"> · </span>
          <span className="max-sm:block">
            Days {firstDay}–{lastDay}
          </span>
        </span>
        <Icon className="size-4 shrink-0" aria-hidden="true" />
      </p>
      <h3
        className={cn(
          "text-base leading-snug font-semibold",
          state === "locked" && "text-foreground",
        )}
      >
        {name}
      </h3>
      <p className="text-xs">{text}</p>
    </li>
  );
}
