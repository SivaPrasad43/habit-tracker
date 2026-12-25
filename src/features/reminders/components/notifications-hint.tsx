"use client";

import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useNotifications } from "../hooks/use-notifications";
import { STATUS_TEXT } from "../lib/status-text";

/** Says next to a reminder whether it can reach anyone, and helps when it cannot. */
export function NotificationsHint() {
  const { status, isPending, turnOn } = useNotifications();

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p role="status" className="text-sm text-muted-foreground">
        {STATUS_TEXT[status]}
      </p>
      {status === "off" && (
        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={turnOn}
        >
          <Bell aria-hidden="true" />
          {isPending ? "Turning On…" : "Turn On"}
        </Button>
      )}
    </div>
  );
}
