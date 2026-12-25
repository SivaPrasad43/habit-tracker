import { cn } from "@/lib/utils";

const STATUSES = [
  { label: "Quiet", className: "bg-accent" },
  { label: "Easier", className: "bg-easier" },
  { label: "Done", className: "bg-lime" },
];

export function StatusLegend() {
  return (
    <ul
      aria-label="Legend"
      className="flex gap-3 text-xs text-muted-foreground"
    >
      {STATUSES.map(({ label, className }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className={cn("size-3 rounded-xs", className)} />
          {label}
        </li>
      ))}
    </ul>
  );
}
