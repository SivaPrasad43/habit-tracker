import { type Day, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** From nothing logged to everything logged. */
const LEVELS = ["bg-accent", "bg-easier", "bg-moss", "bg-lime"];

/** A position in LEVELS, or "off" for a day that asked for nothing. */
export type HeatLevel = 0 | 1 | 2 | 3 | "off";

const DAYS_PER_WEEK = 7;

export type HeatmapDay = { day: Day; level: HeatLevel; text: string };

type HeatmapProps = {
  label: string;
  /** Consecutive days. The first one has to be a Sunday. */
  days: HeatmapDay[];
  today: Day;
  showMonths?: boolean;
};

/**
 * One column per week and one row per weekday. It is a real table, so screen
 * readers can read each day, and hovering a day shows the same text.
 */
export function Heatmap({
  label,
  days,
  today,
  showMonths = false,
}: HeatmapProps) {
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
      {showMonths && (
        <thead>
          <tr>
            <td className="p-0" />
            {monthsOf(weeks).map(({ firstDay, weekCount }) => (
              <th
                key={firstDay}
                scope="colgroup"
                colSpan={weekCount}
                className="overflow-visible p-0 pb-0.5 text-left font-mono text-xs leading-none font-normal whitespace-nowrap text-muted-foreground"
              >
                {/* A single week is too narrow for a name. */}
                {weekCount > 1 && formatDay(firstDay, { month: "short" })}
              </th>
            ))}
          </tr>
        </thead>
      )}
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
                      cell.level === "off"
                        ? "border bg-muted"
                        : LEVELS[cell.level],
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

/** For heatmaps wider than a phone. It starts at the latest weeks. */
export function HeatmapScroller({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      // The reversed row is what makes a narrow screen start at the end. The
      // padding leaves room for the outline around today.
      className="-m-2 flex flex-row-reverse overflow-x-auto p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <div className="min-w-130 flex-1">{children}</div>
    </div>
  );
}

/** Groups the weeks by the month they start in. */
function monthsOf(weeks: HeatmapDay[][]) {
  const months: { firstDay: Day; weekCount: number }[] = [];
  for (const [{ day }] of weeks) {
    const month = months[months.length - 1];
    if (month && month.firstDay.slice(0, 7) === day.slice(0, 7)) {
      month.weekCount += 1;
    } else {
      months.push({ firstDay: day, weekCount: 1 });
    }
  }
  return months;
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
