import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { type EarnedBadges, shownBadges } from "../lib/badges";

type BadgesCardProps = { earned: EarnedBadges; journeyDays: number };

export function BadgesCard({ earned, journeyDays }: BadgesCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Milestone Badges</h2>
        </CardTitle>
        <CardAction className="font-mono text-xs text-muted-foreground">
          {earned.size} unlocked
        </CardAction>
      </CardHeader>
      <CardContent className="max-sm:px-4">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          {shownBadges(earned, journeyDays).map(
            ({ key, name, icon: Icon, className, isEarned, text }) => (
              <li
                key={key}
                className={cn(
                  "flex flex-col gap-1 rounded-lg border p-3 sm:p-4",
                  isEarned
                    ? ["border-transparent", className]
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="mb-2 size-5" aria-hidden="true" />
                <h3
                  className={cn(
                    "font-semibold",
                    !isEarned && "text-foreground",
                  )}
                >
                  {name}
                </h3>
                <p className="text-xs">{text}</p>
              </li>
            ),
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
