import { CirclePlus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

/** For empty screens: leads to the first habit, or to logging one. */
export function FirstStepButton({ hasHabits }: { hasHabits: boolean }) {
  return (
    <Button variant="action" asChild>
      {hasHabits ? (
        <Link href="/today">Log Today</Link>
      ) : (
        <Link href="/habits/new">
          <CirclePlus aria-hidden="true" />
          Create First Habit
        </Link>
      )}
    </Button>
  );
}
