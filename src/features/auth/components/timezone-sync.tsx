"use client";

import { useEffect } from "react";

import { saveInitialTimezone } from "../actions";

/** Tells the server which timezone the browser is in. Renders nothing. */
export function TimezoneSync() {
  useEffect(() => {
    void saveInitialTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  return null;
}
