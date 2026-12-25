type ProgressRingProps = {
  /** 0 to 100. */
  percent: number;
  /** Shown in the middle. The ring itself is only decoration. */
  children: React.ReactNode;
};

export function ProgressRing({ percent, children }: ProgressRingProps) {
  return (
    <div className="relative size-26 shrink-0">
      <svg
        viewBox="0 0 100 100"
        fill="none"
        strokeWidth="9"
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle cx="50" cy="50" r="45" className="stroke-foreground/10" />
        {percent > 0 && (
          <circle
            cx="50"
            cy="50"
            r="45"
            pathLength="100"
            strokeDasharray={`${percent} 100`}
            className="stroke-primary"
          />
        )}
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-2xl font-medium tracking-tight">
        {children}
      </span>
    </div>
  );
}
