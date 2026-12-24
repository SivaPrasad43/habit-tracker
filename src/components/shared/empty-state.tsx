type EmptyStateProps = {
  title: string;
  description: string;
  children?: React.ReactNode;
};

export function EmptyState({ title, description, children }: EmptyStateProps) {
  return (
    <section className="flex w-full flex-col items-center gap-4 rounded-2xl border bg-muted px-6 py-12 text-center">
      <div className="flex max-w-md flex-col gap-2">
        <h2 className="font-heading text-2xl font-medium tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
