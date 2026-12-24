import Link from "next/link";

const DOTS = [
  [6, 6],
  [14, 6],
  [10, 12],
  [18, 12],
  [6, 18],
  [14, 18],
] as const;

export function Brand({ caption }: { caption: React.ReactNode }) {
  return (
    <Link
      href="/today"
      className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          fill="currentColor"
          aria-hidden="true"
        >
          {DOTS.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" />
          ))}
        </svg>
      </span>
      <span className="flex flex-col">
        <span className="leading-5 font-semibold">Cadence</span>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {caption}
        </span>
      </span>
    </Link>
  );
}
