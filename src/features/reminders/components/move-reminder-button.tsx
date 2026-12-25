"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { Habit } from "@/features/habits/queries";
import { formatClock } from "@/lib/dates";
import { runAction } from "@/lib/run-action";

import { moveReminder } from "../actions";

type MoveReminderButtonProps = { habit: Habit; remindAt: string };

export function MoveReminderButton({
  habit,
  remindAt,
}: MoveReminderButtonProps) {
  const [isPending, startTransition] = useTransition();
  const time = formatClock(remindAt);

  return (
    <Button
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          if (await runAction(() => moveReminder(habit.id, remindAt))) {
            toast.success(`${habit.name} reminder moved to ${time}`);
          }
        })
      }
    >
      Move to {time}
    </Button>
  );
}
