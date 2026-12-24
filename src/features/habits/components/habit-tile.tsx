"use client";

import { Check, Leaf } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { cn, ignoreDoubleClick } from "@/lib/utils";

import { CATEGORIES, type Category } from "../lib/categories";
import { describeChoice, logChoices } from "../lib/log-choices";
import { HabitIcon } from "./habit-icon";

type HabitTileProps = {
  habit: {
    name: string;
    category: Category;
    icon: string;
    room: string | null;
    targetLabel: string;
    easierLabel: string | null;
    status: "done" | "easier" | null;
  };
  /** When it was logged, for example "07:05 AM". */
  loggedTime?: string | null;
  isEasierDay?: boolean;
  /** Turns the name into a link. */
  href?: Route;
  onLog: (status: "done" | "easier") => void;
  onUndo: () => void;
};

/**
 * One habit on the Today screen. The check and the button below it stay the
 * same elements when the state changes, so keyboard focus is never lost.
 */
export function HabitTile({
  habit,
  loggedTime,
  isEasierDay = false,
  href,
  onLog,
  onUndo,
}: HabitTileProps) {
  const { name, category, icon, room, status } = habit;
  const isLogged = status !== null;
  const { main, other } = logChoices(habit, isEasierDay);
  const { label, className } = CATEGORIES[category];

  return (
    <article
      className={cn(
        "grid grid-cols-[1fr_auto_auto] items-center gap-x-2 rounded-2xl p-4 transition-colors duration-150",
        "[grid-template-areas:'title_other_check'_'meta_other_check']",
        "sm:min-h-33 sm:grid-cols-[1fr_auto] sm:gap-x-3 sm:[grid-template-areas:'title_check'_'meta_other']",
        isLogged ? "bg-lime text-lime-foreground" : className,
      )}
    >
      <div className="min-w-0 [grid-area:title] sm:self-start">
        <p className="flex items-center gap-1.5 text-sm">
          <HabitIcon name={icon} className="size-3.5 shrink-0" />
          <span className="truncate">
            {label}
            {room && ` · ${room}`}
          </span>
        </p>
        <h3 className="text-base font-semibold break-words sm:text-lg sm:leading-6">
          {href ? (
            <Link
              href={href}
              // The tap area is taller than the text.
              className="relative rounded-sm underline-offset-4 outline-none after:absolute after:inset-x-0 after:-inset-y-2.5 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {name}
            </Link>
          ) : (
            name || "Your habit"
          )}
        </h3>
      </div>

      <p className="min-w-0 font-mono text-xs [grid-area:meta] sm:self-end sm:pb-2.5">
        {isLogged
          ? [status === "easier" && "Easier", loggedTime]
              .filter(Boolean)
              .join(" · ")
          : main.amount}
      </p>

      <button
        type="button"
        aria-pressed={isLogged}
        aria-label={isLogged ? `${name}, logged` : `Log ${name}`}
        onClick={ignoreDoubleClick(() =>
          isLogged ? onUndo() : onLog(main.status),
        )}
        className={cn(
          "flex size-11 items-center justify-center justify-self-end rounded-full border-2 transition-[background-color,scale] duration-150 ease-snap outline-none [grid-area:check] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95 sm:self-start",
          isLogged
            ? "border-lime-foreground bg-lime-foreground text-lime"
            : "border-current bg-card hover:bg-card/60",
        )}
      >
        {status === "done" && <Check className="size-5" aria-hidden="true" />}
        {status === "easier" && <Leaf className="size-5" aria-hidden="true" />}
      </button>

      {(isLogged || other) && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="max-w-40 [grid-area:other] max-sm:h-10 sm:self-end sm:justify-self-end"
          aria-label={isLogged ? `Undo ${name}` : undefined}
          onClick={ignoreDoubleClick(() => {
            if (isLogged) onUndo();
            else if (other) onLog(other.status);
          })}
        >
          <span className="truncate">
            {isLogged ? "Undo" : other && describeChoice(other)}
          </span>
        </Button>
      )}
    </article>
  );
}
