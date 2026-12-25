"use client";

import { useOptimistic, useTransition } from "react";

import type { Day } from "@/lib/dates";
import { runAction } from "@/lib/run-action";

import { setEasierDay } from "../actions";

/** Turns an Easier Day on and off. It shows at once and falls back if saving fails. */
export function useEasierDay(day: Day, savedIsOn: boolean) {
  const [, startTransition] = useTransition();
  const [isOn, setIsOn] = useOptimistic(savedIsOn);

  function toggle() {
    startTransition(async () => {
      setIsOn(!isOn);
      await runAction(() => setEasierDay({ day, isOn: !isOn }));
    });
  }

  return { isOn, toggle };
}
