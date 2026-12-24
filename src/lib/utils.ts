export { cn } from "cn";

/**
 * Wraps a click handler so the second click of a double-click is dropped.
 * Without it, a fast double-click would log a habit and undo it again.
 */
export function ignoreDoubleClick(handler: () => void) {
  return (event: React.MouseEvent) => {
    if (event.detail <= 1) handler();
  };
}
