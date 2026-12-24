type LogChoice = {
  status: "done" | "easier";
  /** What to do, for example "10 min". */
  amount: string;
};

type LogChoices = { main: LogChoice; other: LogChoice | null };

/**
 * The large check logs the full version, and on an Easier Day the smaller one.
 * The version it does not log is offered next to it.
 */
export function logChoices(
  habit: { targetLabel: string; easierLabel: string | null },
  isEasierDay: boolean,
): LogChoices {
  const full: LogChoice = { status: "done", amount: habit.targetLabel };
  if (!habit.easierLabel) return { main: full, other: null };

  const easier: LogChoice = { status: "easier", amount: habit.easierLabel };
  return isEasierDay
    ? { main: easier, other: full }
    : { main: full, other: easier };
}

export function describeChoice({ status, amount }: LogChoice) {
  return `${status === "easier" ? "Easier" : "Full"}: ${amount}`;
}
