import { cn } from "@/lib/utils";

/**
 * A radio button or checkbox drawn as a pill. The input itself is only hidden
 * from view, so arrow keys, form libraries and screen readers work as usual.
 */
export function Choice({
  className,
  children,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <label
      className={cn(
        "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-transparent px-4 text-sm font-medium transition-colors duration-150 has-checked:border-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background",
        className,
      )}
    >
      <input className="absolute inset-0 opacity-0" {...props} />
      {children}
    </label>
  );
}
