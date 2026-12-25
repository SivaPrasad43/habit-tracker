"use client";

import { useEffect } from "react";

import { keepDevice } from "../lib/push";

/** Keeps the address of this browser up to date on the server. Renders nothing. */
export function PushSync() {
  useEffect(() => {
    // Nobody asked for this, so a failure stays quiet. The next visit tries again.
    keepDevice().catch((error) => console.warn("Push sync failed", error));
  }, []);

  return null;
}
