import type { NotificationStatus } from "./push";

/** What someone needs to know or do, for each status. */
export const STATUS_TEXT: Record<NotificationStatus | "loading", string> = {
  loading: "Checking this browser…",
  unsupported:
    "This browser cannot show notifications. Chrome, Edge, Firefox and Safari can.",
  "needs-install":
    "On iPhone and iPad, add Cadence to the Home Screen first: tap Share, then Add to Home Screen, and open it from there.",
  blocked:
    "Notifications are blocked for Cadence. Allow them in the site settings of this browser, then reload the page.",
  off: "Notifications are off in this browser.",
  on: "Reminders show up in this browser.",
};
