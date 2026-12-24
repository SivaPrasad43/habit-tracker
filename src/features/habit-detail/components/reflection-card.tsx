"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { Choice } from "@/features/habits/components/choice";
import { saveReflection } from "@/features/logs/actions";
import type { HabitEntry } from "@/features/logs/lib/entries";
import { reflectionSchema } from "@/features/logs/schema";
import { formatDay } from "@/lib/dates";
import { runAction } from "@/lib/run-action";

import { describeLogTime } from "../lib/log-time";

const FEELINGS = ["Calm", "Energised", "Proud", "Tired", "Rushed", "Restless"];
const EFFORTS = [1, 2, 3, 4, 5];

type ReflectionCardProps = { entry: HabitEntry; timezone: string };

export function ReflectionCard({ entry, timezone }: ReflectionCardProps) {
  const { day, status } = entry;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Reflection Notes</h2>
        </CardTitle>
        <CardAction className="font-mono text-xs text-muted-foreground">
          {formatDay(day, { weekday: "short", month: "short", day: "numeric" })}
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {status ? (
          <>
            <p className="rounded-lg bg-muted px-4 py-3 font-mono text-xs">
              {describeLogTime(entry, { today: day, timezone })}
            </p>
            <ReflectionForm entry={entry} />
          </>
        ) : (
          <p className="rounded-lg bg-muted p-4 text-muted-foreground">
            Log this day to write about it.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function ReflectionForm({ entry }: { entry: HabitEntry }) {
  const id = useId();
  const {
    control,
    formState: { errors, isDirty, isSubmitting },
    handleSubmit,
    register,
    reset,
    setValue,
  } = useForm({
    resolver: zodResolver(reflectionSchema),
    defaultValues: {
      effort: entry.effort,
      feeling: entry.feeling,
      note: entry.note ?? "",
    },
  });
  const [effort, feeling] = useWatch({ control, name: ["effort", "feeling"] });
  const feelings =
    entry.feeling && !FEELINGS.includes(entry.feeling)
      ? [...FEELINGS, entry.feeling]
      : FEELINGS;

  const save = handleSubmit(async (reflection) => {
    const { habitId, day } = entry;
    const isSaved = await runAction(() =>
      saveReflection({ habitId, day, ...reflection }),
    );
    if (!isSaved) return;
    reset({ ...reflection, note: reflection.note ?? "" });
    toast.success("Note saved");
  });

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-5">
      <OptionalChoice
        label="Effort, from light to hard"
        options={EFFORTS}
        value={effort}
        onChange={(next) => setValue("effort", next, { shouldDirty: true })}
      />
      <OptionalChoice
        label="How it felt"
        options={feelings}
        value={feeling}
        onChange={(next) => setValue("feeling", next, { shouldDirty: true })}
      />
      <Field data-invalid={Boolean(errors.note)}>
        <FieldLabel htmlFor={`${id}-note`}>
          What almost caused a skip?
        </FieldLabel>
        <Textarea
          id={`${id}-note`}
          placeholder="One line is enough"
          aria-invalid={Boolean(errors.note)}
          {...register("note")}
        />
        <FieldError errors={[errors.note]} />
      </Field>
      <Button type="submit" disabled={!isDirty || isSubmitting}>
        {isSubmitting ? "Saving…" : "Save Note"}
      </Button>
    </form>
  );
}

type OptionalChoiceProps<T extends string | number> = {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T | null) => void;
};

/** Radio buttons that can be emptied again. */
function OptionalChoice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: OptionalChoiceProps<T>) {
  const id = useId();

  return (
    <div role="radiogroup" aria-labelledby={`${id}-label`}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span id={`${id}-label`} className="text-sm font-medium">
          {label}
        </span>
        {value !== null && (
          <Button
            type="button"
            variant="link"
            size="sm"
            aria-label={`Clear: ${label}`}
            onClick={() => onChange(null)}
            className="-mx-2 -my-3 h-11 px-2"
          >
            Clear
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Choice
            key={option}
            type="radio"
            name={id}
            checked={option === value}
            onChange={() => onChange(option)}
            className="bg-secondary has-checked:bg-primary has-checked:text-primary-foreground"
          >
            {option}
          </Choice>
        ))}
      </div>
    </div>
  );
}
