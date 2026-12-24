import { unstable_rethrow } from "next/navigation";
import { toast } from "sonner";

import type { ActionResult } from "./action-result";

/** How long a message with an Undo button stays on screen. */
export const UNDO_MS = 8000;

/**
 * Calls a Server Action from the browser and shows a message when it fails,
 * including when the server cannot be reached. Resolves to whether it worked.
 */
export async function runAction(
  action: () => Promise<ActionResult>,
): Promise<boolean> {
  let message = "Could not reach Cadence. Check your connection and try again.";
  try {
    const result = await action();
    if (result.ok) return true;
    message = result.message;
  } catch (error) {
    // Redirects, for example to the login page, travel as errors.
    unstable_rethrow(error);
  }
  toast.error(message);
  return false;
}
