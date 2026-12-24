"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { logHabit, undoLog } from "@/features/logs/actions";
import type { Day } from "@/lib/dates";
import { runAction, UNDO_MS } from "@/lib/run-action";

type ComebackBannerProps = {
  habit: { id: string; name: string };
  /** How many more habits were quiet that day. */
  others: number;
  day: Day;
};

/** Offers to count yesterday's quiet habit as an Easier version, with one line about it. */
export function ComebackBanner({ habit, others, day }: ComebackBannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function logComeback(event: React.SubmitEvent<HTMLFormElement>) {
    // A form action would clear the line even when saving fails.
    event.preventDefault();
    const note = String(new FormData(event.currentTarget).get("note"));
    startTransition(async () => {
      const log = { habitId: habit.id, day };
      const isLogged = await runAction(() =>
        logHabit({ ...log, status: "easier", note }),
      );
      if (!isLogged) return;
      setIsOpen(false);
      toast.success(`${habit.name} counts for yesterday`, {
        duration: UNDO_MS,
        action: {
          label: "Undo",
          onClick: () => void runAction(() => undoLog(log)),
        },
      });
    });
  }

  return (
    <section
      aria-label="Yesterday"
      className="flex flex-col justify-between gap-3 rounded-2xl bg-muted p-4 sm:flex-row sm:items-center sm:px-6"
    >
      <p className="text-sm">
        {habit.name}
        {others > 0 && ` and ${others} more`} {others > 0 ? "were" : "was"}{" "}
        quiet yesterday. Missed days stay neutral.
      </p>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button>Log 1-Line Comeback</Button>
        </DialogTrigger>
        <DialogContent>
          <form onSubmit={logComeback} className="flex flex-col gap-6">
            <DialogHeader>
              <DialogTitle>{habit.name}</DialogTitle>
              <DialogDescription>
                One line is enough. Yesterday then counts as an Easier version.
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="comeback-note">
                What did yesterday look like?
              </FieldLabel>
              <Input
                id="comeback-note"
                name="note"
                required
                pattern=".*\S.*"
                title="Write at least one word"
                maxLength={200}
                autoComplete="off"
              />
            </Field>
            <DialogFooter>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving…" : "Log it"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
