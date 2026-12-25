export type DueHabit = {
  id: string;
  name: string;
  target: string;
  easier: string | null;
};

/** What public/sw.js shows. */
export type ReminderMessage = {
  title: string;
  body: string;
  /** A newer notification with the same tag replaces the older one. */
  tag: string;
  url: string;
};

/** More lines than this would not be shown anyway. */
const MOST_LINES = 4;

/** One notification for everything that is due for a person at the same moment. */
export function reminderMessage(
  habits: readonly DueHabit[],
  isEasierDay: boolean,
): ReminderMessage {
  const [first, ...others] = habits;

  return {
    title:
      others.length === 0
        ? first.name
        : `${first.name} and ${others.length} more`,
    body:
      others.length === 0
        ? describe(first, isEasierDay)
        : habits
            .slice(0, MOST_LINES)
            .map((habit) => `${habit.name}: ${amount(habit, isEasierDay)}`)
            .join("\n"),
    tag: `reminder-${first.id}`,
    url: "/today",
  };
}

function amount({ target, easier }: DueHabit, isEasierDay: boolean) {
  return isEasierDay && easier ? easier : target;
}

function describe({ target, easier }: DueHabit, isEasierDay: boolean) {
  if (!easier) return target;
  return isEasierDay
    ? `Easier Day: ${easier} is enough.`
    : `${target}. Busy day? ${easier} counts too.`;
}
