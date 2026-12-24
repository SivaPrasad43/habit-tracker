import { getProfile, getUserClock } from "../queries";
import { DayRefresh } from "./day-refresh";
import { TimezoneSync } from "./timezone-sync";

/** Keeps the server's idea of "today" in step with the person using the app. */
export async function ClockSync() {
  const [{ timezone }, { today }] = await Promise.all([
    getProfile(),
    getUserClock(),
  ]);

  return timezone ? (
    <DayRefresh today={today} timezone={timezone} />
  ) : (
    <TimezoneSync />
  );
}
