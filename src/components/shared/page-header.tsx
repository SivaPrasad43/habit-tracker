type PageHeaderProps = {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
};

/** Page title row. `children` holds controls shown on the right. */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">{eyebrow}</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-5xl">
            {title}
          </h1>
        </div>
        {children}
      </div>
      {description && (
        <p className="max-w-prose text-pretty text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}
