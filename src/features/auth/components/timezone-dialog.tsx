"use client";

import { LocateFixed } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { dayIn, formatDay, formatTime } from "@/lib/dates";
import { runAction } from "@/lib/run-action";

import { updateTimezone } from "../actions";
import { timezoneGroups } from "../lib/timezones";

type TimezoneDialogProps = {
  timezone: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function TimezoneDialog({
  timezone,
  open,
  onOpenChange,
}: TimezoneDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Timezone</DialogTitle>
          <DialogDescription>
            Decides when your day starts and ends. Days you already logged stay
            as they are.
          </DialogDescription>
        </DialogHeader>
        <TimezoneForm timezone={timezone} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type TimezoneFormProps = { timezone: string | null; onDone: () => void };

/** Lives inside the dialog, so it starts afresh each time that opens. */
function TimezoneForm({ timezone, onDone }: TimezoneFormProps) {
  const id = useId();
  const [now] = useState(() => new Date());
  const [device] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const current = timezone ?? device;
  const [picked, setPicked] = useState(current);
  const [groups] = useState(() => timezoneGroups([current, device]));
  const [isSaving, startSaving] = useTransition();

  function save(event: React.SubmitEvent) {
    event.preventDefault();
    startSaving(async () => {
      if (!(await runAction(() => updateTimezone(picked)))) return;
      toast.success("Timezone saved");
      onDone();
    });
  }

  const today = formatDay(dayIn(now, picked), {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <Field>
        <FieldLabel htmlFor={id}>Where your days happen</FieldLabel>
        <NativeSelect
          id={id}
          aria-describedby={`${id}-now`}
          value={picked}
          onChange={(event) => setPicked(event.target.value)}
        >
          {groups.map(({ region, options }) => (
            <optgroup key={region} label={region}>
              {options.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </optgroup>
          ))}
        </NativeSelect>
        <FieldDescription id={`${id}-now`} aria-live="polite">
          It is {today}, {formatTime(now, picked)} there.
        </FieldDescription>
        {picked !== device && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setPicked(device)}
          >
            <LocateFixed aria-hidden="true" />
            Use this device&apos;s timezone
          </Button>
        )}
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving || picked === timezone}>
          Save Timezone
        </Button>
      </DialogFooter>
    </form>
  );
}
