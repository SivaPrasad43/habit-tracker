/** What every Server Action returns. The message is shown to the user. */
export type ActionResult = { ok: true } | { ok: false; message: string };

export const succeeded: ActionResult = { ok: true };

export function failed(message: string): ActionResult {
  return { ok: false, message };
}

/** Logs a database error and turns it into a message without its details. */
export function databaseFailure(task: string, error: unknown): ActionResult {
  console.error(`Could not ${task}`, error);
  return failed(`Could not ${task}. Please try again.`);
}
