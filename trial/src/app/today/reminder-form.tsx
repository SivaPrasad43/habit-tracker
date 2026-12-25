"use client";

import { useState, useTransition } from "react";

import { saveReminder } from "./actions";

export function ReminderForm({ remindAt }: { remindAt: string }) {
  const [status, setStatus] = useState("");
  const [isPending, startTransition] = useTransition();

  function save(formData: FormData) {
    startTransition(async () => {
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      const { ok } = await saveReminder(String(formData.get("time")), timeZone);
      setStatus(ok ? "Alarm set." : "Saved, but the alarm was not set.");
    });
  }

  return (
    <form action={save}>
      <input
        type="time"
        name="time"
        defaultValue={remindAt}
        required
        aria-label="Time"
      />{" "}
      <button disabled={isPending}>Save</button>{" "}
      <span role="status">{status}</span>
    </form>
  );
}
