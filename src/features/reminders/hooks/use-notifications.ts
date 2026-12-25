import { useSyncExternalStore, useTransition } from "react";

import {
  type NotificationStatus,
  readStatus,
  turnOff,
  turnOn,
} from "../lib/push";

// One status for the whole page, so the account menu and the habit form agree.
let status: NotificationStatus | "loading" = "loading";
const listeners = new Set<() => void>();

async function refreshStatus() {
  status = await readStatus();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // It may have changed in the settings of the browser since the last look.
  void refreshStatus();
  return () => {
    listeners.delete(listener);
  };
}

export function useNotifications() {
  const [isPending, startTransition] = useTransition();
  const current = useSyncExternalStore(
    subscribe,
    () => status,
    () => "loading" as const,
  );
  const run = (change: () => Promise<void>) =>
    startTransition(async () => {
      await change();
      await refreshStatus();
    });

  return {
    status: current,
    isPending,
    turnOn: () => run(turnOn),
    turnOff: () => run(turnOff),
  };
}
