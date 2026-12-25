"use client";

import { Plane } from "lucide-react";

import { CATEGORIES } from "@/features/habits/lib/categories";
import { WEEKDAYS } from "@/features/habits/lib/weekdays";
import { addDays, type Day, formatDay, weekdayOf } from "@/lib/dates";
import { cn } from "@/lib/utils";

import { type CalendarDay, dayLook, type DayLook } from "../lib/calendar-day";

const KINDS: Record<DayLook["kind"], string> = {
  complete: "bg-lime text-lime-foreground",
  easier: "bg-easier text-easier-foreground",
  partial: "border-border bg-muted",
  travel: "bg-accent text-muted-foreground",
  plain: "border-border bg-muted text-muted-foreground",
};

/** How far each key moves, in days. */
const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/** More than this many marks no longer fit in a cell on a phone. */
const MOST_MARKS = 6;

type MonthGridProps = {
  /** Every day of one month. */
  days: CalendarDay[];
  today: Day;
  selectedDay: Day;
  onSelect: (day: Day) => void;
};

/** One tab stop. Arrow keys move between the days. */
export function MonthGrid({
  days,
  today,
  selectedDay,
  onSelect,
}: MonthGridProps) {
  const blanks = weekdayOf(days[0].day);
  const cells = [...Array<null>(blanks).fill(null), ...days];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) =>
    cells.slice(week * 7, (week + 1) * 7),
  );

  function moveWithKeys(event: React.KeyboardEvent<HTMLTableElement>) {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const day = addDays(selectedDay, step);
    if (!days.some((option) => option.day === day)) return;
    onSelect(day);
    event.currentTarget
      .querySelector<HTMLElement>(`[data-day="${day}"]`)
      ?.focus();
  }

  return (
    <div className="rounded-2xl border bg-card p-3 sm:p-6">
      <table
        role="grid"
        aria-label={formatDay(days[0].day, { month: "long", year: "numeric" })}
        onKeyDown={moveWithKeys}
        className="-m-1 w-[calc(100%+0.5rem)] table-fixed border-separate border-spacing-1 sm:-m-1.5 sm:w-[calc(100%+0.75rem)] sm:border-spacing-1.5"
      >
        <thead>
          <tr>
            {WEEKDAYS.map(({ short, long }) => (
              <th
                key={short}
                scope="col"
                className="pb-1 font-mono text-xs font-normal text-muted-foreground"
              >
                <span aria-hidden="true">{short}</span>
                <span className="sr-only">{long}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={index}>
              {week.map((calendarDay, weekday) =>
                calendarDay ? (
                  <td
                    key={calendarDay.day}
                    aria-selected={calendarDay.day === selectedDay}
                    className="p-0"
                  >
                    <DayButton
                      calendarDay={calendarDay}
                      today={today}
                      isSelected={calendarDay.day === selectedDay}
                      onSelect={onSelect}
                    />
                  </td>
                ) : (
                  <td key={weekday} className="p-0" />
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type DayButtonProps = {
  calendarDay: CalendarDay;
  today: Day;
  isSelected: boolean;
  onSelect: (day: Day) => void;
};

function DayButton({
  calendarDay,
  today,
  isSelected,
  onSelect,
}: DayButtonProps) {
  const { day, entries, isTravel } = calendarDay;
  const { kind, text, description } = dayLook(calendarDay, today);
  const isToday = day === today;
  const logged = entries.filter(({ status }) => status !== null);
  const date = formatDay(day, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <button
      type="button"
      data-day={day}
      tabIndex={isSelected ? 0 : -1}
      aria-label={`${date}${isToday ? ", today" : ""}: ${description}`}
      onClick={() => onSelect(day)}
      className={cn(
        "flex h-15 w-full flex-col items-center justify-between rounded-lg border border-transparent p-1 text-xs transition-[background-color,box-shadow] duration-150 outline-none hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-21 sm:items-stretch sm:p-2",
        KINDS[kind],
        isSelected && "border-foreground ring-1 ring-foreground",
      )}
    >
      <span className="flex items-center justify-between gap-1">
        <span
          className={cn(
            "font-semibold tabular-nums",
            isToday &&
              "rounded-sm bg-primary px-1.5 py-0.5 text-primary-foreground",
          )}
        >
          {formatDay(day, { day: "numeric" })}
        </span>
        <span className="flex items-center gap-1 font-mono max-sm:hidden">
          {logged.length > 0 && text}
          {isTravel && <Plane className="size-3" />}
        </span>
      </span>
      {logged.length > 0 ? (
        <Marks entries={logged} />
      ) : (
        <span className="text-xs max-sm:leading-4">
          {isTravel ? (
            <>
              <Plane className="size-3.5 sm:hidden" />
              <span className="max-sm:hidden">{text}</span>
            </>
          ) : (
            <span className="max-sm:tracking-tight">{text}</span>
          )}
        </span>
      )}
    </button>
  );
}

/** One mark per logged habit, in the colour of its category. */
function Marks({ entries }: { entries: CalendarDay["entries"] }) {
  const shown =
    entries.length > MOST_MARKS ? entries.slice(0, MOST_MARKS - 2) : entries;
  const others = entries.length - shown.length;

  return (
    // Two rows of three on a phone, where one row would fill the whole cell.
    <span className="flex max-w-6 flex-wrap items-center gap-0.5 self-center rounded-md bg-card p-1 text-card-foreground sm:h-3.5 sm:max-w-none sm:gap-1 sm:self-start sm:rounded-full sm:px-1.5 sm:py-0">
      {shown.map(({ habit }) => (
        <span
          key={habit.id}
          className={cn(
            "size-1 rounded-full sm:size-1.5",
            CATEGORIES[habit.category].markClassName,
          )}
        />
      ))}
      {others > 0 && (
        <span className="font-mono text-[0.625rem] leading-1">+{others}</span>
      )}
    </span>
  );
}
