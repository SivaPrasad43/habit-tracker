import {
  type DayWindow,
  DAY_WINDOW_KEYS,
} from "@/features/habits/lib/day-windows";
import { includesWeekday } from "@/features/habits/lib/weekdays";
import type { Habit } from "@/features/habits/queries";
import {
  addCounts,
  countedIn,
  type Counts,
  rhythmPercent,
} from "@/features/logs/lib/counts";
import { type Trip, tripOn } from "@/features/travel/lib/trips";
import { addDays, clockAt, type Day, minuteOf, weekdayOf } from "@/lib/dates";

/** How one habit went on one weekday. 0 is Sunday. */
export type HabitWeekday = Counts & { habitId: string; weekday: number };

/** When a habit usually gets logged, in minutes since midnight. */
export type UsualTime = { habitId: string; minute: number; logs: number };

/** A reminder that comes at another time than the habit happens. */
export type ReminderGap = {
  kind: "reminder";
  habit: Habit;
  usualAt: string;
  /** Shortly before the usual time, on a quarter of an hour. */
  moveTo: string;
};

/** A habit that slips on one weekday. */
export type WeekdayDip = {
  kind: "weekday";
  habit: Habit;
  weekday: number;
  counts: Counts;
  /** The rhythm on its other weekdays. */
  otherPercent: number;
  gap: number;
};

/** A part of the day that goes less well than the other one. */
export type TimingDip = {
  kind: "timing";
  dayWindow: DayWindow;
  percent: number;
  otherPercent: number;
  /** The habit in that part of the day with the most room. */
  habit: Habit;
};

export type Suggestion = ReminderGap | WeekdayDip | TimingDip;

const MOST_SUGGESTIONS = 2;

// With fewer days than these, or a smaller gap, it could just be chance.
const FEWEST_WEEKDAYS = 4;
const SMALLEST_WEEKDAY_GAP = 25;
const FEWEST_IN_WINDOW = 14;
const SMALLEST_TIMING_GAP = 10;
const FEWEST_LOGS = 5;
const SMALLEST_REMINDER_GAP_MINUTES = 45;

/** What is worth trying, most helpful first. Empty when nothing stands out. */
export function findSuggestions(
  allHabits: readonly Habit[],
  weekdays: readonly HabitWeekday[],
  usualTimes: readonly UsualTime[],
): Suggestion[] {
  const habits = allHabits.filter(({ isArchived }) => !isArchived);
  return [
    reminderGap(habits, usualTimes),
    timingDip(habits, weekdays),
    ...weekdayDips(habits, weekdays),
  ]
    .filter((suggestion) => suggestion !== null)
    .slice(0, MOST_SUGGESTIONS);
}

/** The reminder that is furthest off. The others get their turn once it has moved. */
function reminderGap(
  habits: readonly Habit[],
  usualTimes: readonly UsualTime[],
): ReminderGap | null {
  const [widest] = usualTimes
    .filter(({ logs }) => logs >= FEWEST_LOGS)
    .flatMap(({ habitId, minute }) => {
      const habit = habits.find(({ id }) => id === habitId);
      return habit?.remindAt
        ? [{ habit, minute, gap: Math.abs(minute - minuteOf(habit.remindAt)) }]
        : [];
    })
    .filter(({ gap }) => gap >= SMALLEST_REMINDER_GAP_MINUTES)
    .sort((a, b) => b.gap - a.gap);
  if (!widest) return null;

  const { habit, minute } = widest;
  return {
    kind: "reminder",
    habit,
    usualAt: clockAt(minute),
    moveTo: clockAt(minute - (minute % 15)),
  };
}

/** At most one per habit, the widest gap first. */
function weekdayDips(
  habits: readonly Habit[],
  weekdays: readonly HabitWeekday[],
): WeekdayDip[] {
  const widestFirst = (a: WeekdayDip, b: WeekdayDip) => b.gap - a.gap;

  return habits
    .flatMap((habit) => {
      const ofHabit = weekdays.filter(({ habitId }) => habitId === habit.id);
      return ofHabit
        .flatMap(({ weekday, ...counts }): WeekdayDip[] => {
          const others = addCounts(
            ofHabit.filter((other) => other.weekday !== weekday),
          );
          const percent = rhythmPercent(counts);
          const otherPercent = rhythmPercent(others);
          if (percent === null || otherPercent === null) return [];

          const gap = otherPercent - percent;
          const standsOut =
            gap >= SMALLEST_WEEKDAY_GAP &&
            countedIn(counts) >= FEWEST_WEEKDAYS &&
            countedIn(others) >= FEWEST_WEEKDAYS &&
            // The schedule may have changed since.
            includesWeekday(habit.activeDays, weekday);
          return standsOut
            ? [{ kind: "weekday", habit, weekday, counts, otherPercent, gap }]
            : [];
        })
        .sort(widestFirst)
        .slice(0, 1);
    })
    .sort(widestFirst);
}

function timingDip(
  habits: readonly Habit[],
  weekdays: readonly HabitWeekday[],
): TimingDip | null {
  const countsOf = (habit: Habit) =>
    addCounts(weekdays.filter(({ habitId }) => habitId === habit.id));

  const [weaker, stronger] = DAY_WINDOW_KEYS.map((dayWindow) => {
    const inWindow = habits
      .filter((habit) => habit.dayWindow === dayWindow)
      .map((habit) => ({ habit, counts: countsOf(habit) }));
    const counts = addCounts(inWindow.map((item) => item.counts));
    return { dayWindow, inWindow, counts, percent: rhythmPercent(counts) ?? 0 };
  }).sort((a, b) => a.percent - b.percent);

  if (
    countedIn(weaker.counts) < FEWEST_IN_WINDOW ||
    countedIn(stronger.counts) < FEWEST_IN_WINDOW ||
    stronger.percent - weaker.percent < SMALLEST_TIMING_GAP
  ) {
    return null;
  }

  const [{ habit }] = weaker.inWindow
    .filter(({ counts }) => countedIn(counts) > 0)
    .sort(
      (a, b) => (rhythmPercent(a.counts) ?? 0) - (rhythmPercent(b.counts) ?? 0),
    );
  return {
    kind: "timing",
    dayWindow: weaker.dayWindow,
    percent: weaker.percent,
    otherPercent: stronger.percent,
    habit,
  };
}

/** The next such weekday after today that is not part of a trip. */
export function nextWeekday(
  weekday: number,
  today: Day,
  trips: readonly Trip[],
): Day {
  let day = addDays(today, 1);
  while (weekdayOf(day) !== weekday || tripOn(trips, day)) {
    day = addDays(day, 1);
  }
  return day;
}
