import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function HabitNotFound() {
  return (
    <EmptyState
      title="This habit does not exist"
      description="It may have been deleted."
    >
      <Button asChild>
        <Link href="/habits">See all habits</Link>
      </Button>
    </EmptyState>
  );
}
