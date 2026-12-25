"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function AppError({ retry }: { retry: () => void }) {
  return (
    <EmptyState
      title="Something went wrong"
      description="Your habits are safe. Try loading this page again."
    >
      <Button onClick={retry}>Try again</Button>
    </EmptyState>
  );
}
