import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORIES, CATEGORY_KEYS } from "@/features/habits/lib/categories";
import {
  addCounts,
  countedIn,
  loggedIn,
  rhythmPercent,
} from "@/features/logs/lib/counts";
import { cn } from "@/lib/utils";

import type { CategoryCounts } from "../queries";

export function CategoryCard({ categories }: { categories: CategoryCounts[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>By Category</h2>
        </CardTitle>
        <CardAction className="font-mono text-xs text-muted-foreground">
          Includes Easier
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-3">
        {CATEGORY_KEYS.map((key) => {
          const { label, barClassName } = CATEGORIES[key];
          const counts = addCounts(
            categories.filter(({ category }) => category === key),
          );
          const percent = rhythmPercent(counts);

          return (
            <div key={key} className="flex flex-col gap-1.5">
              <p className="flex items-baseline justify-between gap-4">
                <span className="font-medium">{label}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {percent === null ? (
                    "None planned"
                  ) : (
                    <>
                      {loggedIn(counts)} of {countedIn(counts)} ·{" "}
                      <span className="text-foreground">{percent}%</span>
                    </>
                  )}
                </span>
              </p>
              <div
                aria-hidden="true"
                className="h-2.5 overflow-hidden rounded-full bg-accent"
              >
                {percent !== null && percent > 0 && (
                  <div
                    className={cn("h-full rounded-full border", barClassName)}
                    style={{ width: `${percent}%` }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
