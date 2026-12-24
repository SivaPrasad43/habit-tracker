"use client";

import { Archive, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { runAction, UNDO_MS } from "@/lib/run-action";

import { archiveHabit, deleteHabit, restoreHabit } from "../actions";

type HabitProps = { habit: { id: string; name: string } };

export function ArchiveButton({ habit }: HabitProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function archive() {
    startTransition(async () => {
      if (!(await runAction(() => archiveHabit(habit.id)))) return;
      toast.success(`${habit.name} archived`, {
        duration: UNDO_MS,
        action: {
          label: "Undo",
          onClick: () => void runAction(() => restoreHabit(habit.id)),
        },
      });
      router.push("/today");
    });
  }

  return (
    <Button variant="outline" disabled={isPending} onClick={archive}>
      <Archive aria-hidden="true" />
      Archive
    </Button>
  );
}

export function RestoreButton({ habit }: HabitProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={isPending}
      aria-label={`Restore ${habit.name}`}
      onClick={() =>
        startTransition(async () => {
          if (await runAction(() => restoreHabit(habit.id))) {
            toast.success(`${habit.name} is active again`);
          }
        })
      }
    >
      Restore
    </Button>
  );
}

type DeleteButtonProps = HabitProps & {
  /** Where to go once the habit is gone. Stays on the page when left out. */
  redirectTo?: "/today";
};

export function DeleteButton({ habit, redirectTo }: DeleteButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      if (!(await runAction(() => deleteHabit(habit.id)))) return;
      toast.success(`${habit.name} deleted`);
      if (redirectTo) router.push(redirectTo);
    });
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="destructive"
          disabled={isPending}
          aria-label={`Delete ${habit.name}`}
        >
          <Trash2 aria-hidden="true" />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {habit.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Every day you logged for it is deleted too, and this cannot be
            undone. Archive it instead to keep the history.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep It</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={remove}>
            Delete Habit
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
