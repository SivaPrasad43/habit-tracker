"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NotificationsHint } from "@/features/reminders/components/notifications-hint";
import { useGoBack } from "@/hooks/use-go-back";
import { type Day, formatClock, formatDay, weekdayOf } from "@/lib/dates";
import { runAction } from "@/lib/run-action";
import { cn } from "@/lib/utils";

import { saveHabit } from "../actions";
import { CATEGORIES, CATEGORY_KEYS } from "../lib/categories";
import {
  DAY_WINDOW_KEYS,
  DAY_WINDOWS,
  type DayWindow,
} from "../lib/day-windows";
import { HABIT_ICON_NAMES, HABIT_ICONS } from "../lib/icons";
import {
  countWeekdays,
  describeWeekdays,
  firstPlannedDay,
  includesWeekday,
  toggleWeekday,
  WEEKDAYS,
} from "../lib/weekdays";
import { habitSchema, type HabitValues } from "../schema";
import { HABIT_TEMPLATES } from "../templates";
import { Choice } from "./choice";
import { HabitPreview } from "./habit-preview";
import { TemplatePicker } from "./template-picker";

const ROOMS = ["Bed", "Couch", "Desk", "Kitchen", "Mat", "Outside"];

type HabitFormProps = {
  initialValues: HabitValues;
  /** Set when changing a habit, left out when adding one. */
  habitId?: string;
  today: Day;
  /** The other active habits, by part of the day. */
  otherHabits: Record<DayWindow, number>;
};

export function HabitForm({
  initialValues,
  habitId,
  today,
  otherHabits,
}: HabitFormProps) {
  const router = useRouter();
  const goBack = useGoBack(
    habitId ? (`/habits/${habitId}` as Route) : "/today",
  );
  // Pages stay in the document after leaving them, so ids must differ per form.
  const id = useId();
  const {
    control,
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
    setValue,
  } = useForm({
    resolver: zodResolver(habitSchema),
    defaultValues: initialValues,
  });
  const values = { ...initialValues, ...useWatch({ control }) };
  const { activeDays } = values;
  const isPlannedToday = includesWeekday(activeDays, weekdayOf(today));

  const save = handleSubmit(async (habit) => {
    if (!(await runAction(() => saveHabit(habit, habitId)))) return;

    if (habitId) {
      toast.success(`${habit.name} updated`);
      goBack();
    } else {
      const firstDay = firstPlannedDay(habit.activeDays, today);
      toast.success(
        firstDay === today
          ? `${habit.name} added`
          : `${habit.name} added. It starts on ${formatDay(firstDay, { weekday: "long" })}.`,
      );
      // The page stays in memory after leaving it, and should reopen empty.
      reset();
      router.push("/today");
    }
  });

  return (
    <form
      onSubmit={save}
      noValidate
      className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr]"
    >
      <Card>
        <CardContent className="flex flex-col gap-6">
          {!habitId && (
            <TemplatePicker
              templates={HABIT_TEMPLATES}
              selectedName={values.name}
              onPick={(template) =>
                reset(
                  { ...template, remindAt: values.remindAt },
                  { keepDefaultValues: true },
                )
              }
            />
          )}

          <div className="grid items-start gap-4 sm:grid-cols-[2fr_1fr_1fr]">
            <Field data-invalid={Boolean(errors.name)}>
              <FieldLabel htmlFor={`${id}-name`}>Habit name</FieldLabel>
              <Input
                id={`${id}-name`}
                autoComplete="off"
                placeholder="Read"
                aria-invalid={Boolean(errors.name)}
                {...register("name")}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={Boolean(errors.targetLabel)}>
              <FieldLabel htmlFor={`${id}-target`}>Daily target</FieldLabel>
              <Input
                id={`${id}-target`}
                autoComplete="off"
                placeholder="15 pages"
                aria-invalid={Boolean(errors.targetLabel)}
                {...register("targetLabel")}
              />
              <FieldError errors={[errors.targetLabel]} />
            </Field>
            <Field data-invalid={Boolean(errors.easierLabel)}>
              <FieldLabel htmlFor={`${id}-easier`}>Easier version</FieldLabel>
              <Input
                id={`${id}-easier`}
                autoComplete="off"
                placeholder="2 pages"
                aria-invalid={Boolean(errors.easierLabel)}
                {...register("easierLabel")}
              />
              <FieldError errors={[errors.easierLabel]} />
            </Field>
          </div>

          <FieldSet className="gap-0">
            <FieldLegend variant="label">Category</FieldLegend>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_KEYS.map((category) => (
                <Choice
                  key={category}
                  type="radio"
                  value={category}
                  className={CATEGORIES[category].className}
                  {...register("category")}
                >
                  {CATEGORIES[category].label}
                </Choice>
              ))}
            </div>
          </FieldSet>

          <FieldSet className="gap-0">
            <FieldLegend variant="label">Icon</FieldLegend>
            <div className="flex flex-wrap gap-1.5">
              {HABIT_ICON_NAMES.map((name) => {
                const { label, icon: Icon } = HABIT_ICONS[name];
                return (
                  <Choice
                    key={name}
                    type="radio"
                    value={name}
                    aria-label={label}
                    className="size-11 bg-secondary px-0 has-checked:bg-primary has-checked:text-primary-foreground"
                    {...register("icon")}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </Choice>
                );
              })}
            </div>
          </FieldSet>

          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FieldSet className="gap-0">
              <FieldLegend variant="label">Part of the day</FieldLegend>
              <div className="grid grid-cols-2 rounded-full border bg-muted">
                {DAY_WINDOW_KEYS.map((dayWindow) => (
                  <Choice
                    key={dayWindow}
                    type="radio"
                    value={dayWindow}
                    className="min-h-10.5 has-checked:bg-primary has-checked:text-primary-foreground"
                    {...register("dayWindow")}
                  >
                    {DAY_WINDOWS[dayWindow]}
                  </Choice>
                ))}
              </div>
            </FieldSet>
            <Field data-invalid={Boolean(errors.room)}>
              <FieldLabel htmlFor={`${id}-room`}>
                Room or cue (optional)
              </FieldLabel>
              <Input
                id={`${id}-room`}
                list={`${id}-rooms`}
                autoComplete="off"
                placeholder="Couch"
                aria-invalid={Boolean(errors.room)}
                {...register("room")}
              />
              <datalist id={`${id}-rooms`}>
                {ROOMS.map((room) => (
                  <option key={room} value={room} />
                ))}
              </datalist>
              <FieldError errors={[errors.room]} />
            </Field>
          </div>

          <FieldSet className="gap-0">
            <FieldLegend variant="label">Active days</FieldLegend>
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {WEEKDAYS.map(({ short, long }, weekday) => (
                <Choice
                  key={short}
                  type="checkbox"
                  aria-label={long}
                  checked={includesWeekday(activeDays, weekday)}
                  onChange={() =>
                    setValue("activeDays", toggleWeekday(activeDays, weekday), {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  className="rounded-md border-border bg-muted px-0 text-muted-foreground has-checked:border-transparent has-checked:bg-lime has-checked:text-lime-foreground max-sm:text-xs"
                >
                  {short}
                </Choice>
              ))}
            </div>
            <FieldError errors={[errors.activeDays]} className="pt-2" />
          </FieldSet>

          <Field data-invalid={Boolean(errors.remindAt)}>
            <FieldLabel htmlFor={`${id}-reminder`}>
              Reminder (optional)
            </FieldLabel>
            <div className="flex gap-2">
              <Input
                id={`${id}-reminder`}
                type="time"
                className="sm:w-40"
                aria-invalid={Boolean(errors.remindAt)}
                {...register("remindAt")}
              />
              {values.remindAt && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setValue("remindAt", "", { shouldDirty: true })
                  }
                >
                  Remove
                </Button>
              )}
            </div>
            <FieldError errors={[errors.remindAt]} />
            {values.remindAt && <NotificationsHint />}
          </Field>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6 lg:sticky lg:top-6">
        <HabitPreview habit={values} />
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>How it fits</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <dl className="flex flex-col gap-2 rounded-md bg-muted p-4">
              <Fact term="Your routine">
                {DAY_WINDOW_KEYS.map((dayWindow) => {
                  const isHere = values.dayWindow === dayWindow;
                  return `${otherHabits[dayWindow] + (isHere ? 1 : 0)} ${dayWindow}`;
                }).join(" · ")}
              </Fact>
              <Fact term="Schedule">
                {countWeekdays(activeDays) > 3
                  ? `${countWeekdays(activeDays)} days / week`
                  : describeWeekdays(activeDays) || "No days yet"}
              </Fact>
              <Fact term="Reminder">
                {values.remindAt ? formatClock(values.remindAt) : "None"}
              </Fact>
            </dl>
            {habitId && (
              <p className="text-muted-foreground">
                New active days apply from today. Past days stay as they were.
              </p>
            )}
            <Button
              type="submit"
              variant="action"
              size="lg"
              disabled={isSubmitting}
              className={cn("w-full", isSubmitting && "opacity-70")}
            >
              {submitLabel({
                isNew: !habitId,
                isPlannedToday,
                isSubmitting,
              })}
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}

function submitLabel(state: {
  isNew: boolean;
  isPlannedToday: boolean;
  isSubmitting: boolean;
}) {
  if (state.isSubmitting) return "Saving…";
  if (!state.isNew) return "Save Changes";
  return state.isPlannedToday ? "Add Habit to Today" : "Add Habit";
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="text-right font-mono text-xs">{children}</dd>
    </div>
  );
}
