import { toast } from "sonner";

import type { Day } from "@/lib/dates";
import { runAction, UNDO_MS } from "@/lib/run-action";

import { logHabit, undoLog } from "../actions";
import { hasReflection, type LogStatus, type Reflection } from "./entries";

type RemovableLog = Reflection & {
  habitId: string;
  day: Day;
  status: LogStatus | null;
  loggedAt: string | null;
};

/**
 * Removes a log. One tap is enough, so a log with a note, which is work to
 * write again, can be brought back from the message.
 */
export async function removeLog({
  habitId,
  day,
  status,
  loggedAt,
  effort,
  feeling,
  note,
}: RemovableLog) {
  const isRemoved = await runAction(() => undoLog({ habitId, day }));
  const reflection = { effort, feeling, note };
  if (!isRemoved || !status || !hasReflection(reflection)) return;

  toast.success("Log and note removed", {
    duration: UNDO_MS,
    action: {
      label: "Undo",
      onClick: () =>
        void runAction(() =>
          logHabit({
            habitId,
            day,
            status,
            loggedAt: loggedAt ?? undefined,
            ...reflection,
          }),
        ),
    },
  });
}
