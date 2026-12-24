import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** From nothing logged to everything logged. */
export type HeatLevel = 0 | 1 | 2 | 3;

const LEVEL_CLASSES: Record<HeatLevel, string> = {
  0: "bg-accent",
  1: "bg-easier",
  2: "bg-moss",
  3: "bg-lime",
};

const LEVELS = Object.values(LEVEL_CLASSES);
const DAYS_PER_WEEK = 7;

export type HeatmapDay = { day: Day; level: HeatLevel; text: string };

type HeatmapProps = {
  label: string;
  /** Consecutive days. The first one has to be a Sunday. */
  days: HeatmapDay[];
  today: Day;
};

/**
 * One column per week and one row per weekday. It is a real table, so screen
 * readers can read each day, and hovering a day shows the same text.
 */
export function Heatmap({ label, days, today }: HeatmapProps) {
  const weeks = Array.from(
    { length: Math.ceil(days.length / DAYS_PER_WEEK) },
    (_, week) => days.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK),
  );

  return (
    <table className="-m-1 w-[calc(100%+0.5rem)] table-fixed border-separate border-spacing-1">
      <caption className="sr-only">{label}</caption>
      <colgroup>
        <col className="w-9" />
      </colgroup>
      <tbody>
        {weeks[0].map(({ day: firstDay }, weekday) => (
          <tr key={weekday}>
            <th
              scope="row"
              className="p-0 text-left font-mono text-xs leading-none font-normal text-muted-foreground"
            >
              <span className={cn(weekday % 2 === 0 && "sr-only")}>
                {formatDay(firstDay, { weekday: "short" })}
              </span>
            </th>
            {weeks.map((week) => {
              const cell = week[weekday];
              if (!cell) return <td key={week[0].day} className="p-0" />;

              const text = `${formatDay(cell.day, { month: "short", day: "numeric" })}: ${cell.text}`;
              return (
                <td key={week[0].day} className="p-0" title={text}>
                  <div
                    className={cn(
                      "h-3.5 rounded-xs",
                      LEVEL_CLASSES[cell.level],
                      cell.day === today &&
                        "outline-2 outline-offset-1 outline-foreground",
                    )}
                  >
                    <span className="sr-only">{text}</span>
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function HeatmapLegend() {
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
      Rest
      {LEVELS.map((className) => (
        <span key={className} className={cn("size-3 rounded-xs", className)} />
      ))}
      Peak
    </p>
  );
}
