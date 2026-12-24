import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl items-center px-4">
      <EmptyState
        title="This page doesn't exist"
        description="The link may be old, or the habit may have been removed."
      >
        <Button asChild>
          <Link href="/today">Back to Today</Link>
        </Button>
      </EmptyState>
    </main>
  );
}
