import type { Metadata } from "next";
import { Suspense } from "react";

import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LoginForm } from "@/features/auth/components/login-form";
import { RhythmPreview } from "@/features/auth/components/rhythm-preview";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1200px] flex-col px-4 py-6 md:px-8">
      <header className="flex items-center justify-between gap-4">
        <Brand caption="No streak pressure" />
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 py-12">
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Habits that fit busy days
          </h1>
          <p className="text-muted-foreground">
            Do the full version, or the easier one. Both keep your rhythm going.
          </p>
        </div>
        <RhythmPreview />
        <Suspense fallback={<LoginForm />}>
          <LoginFormFromUrl searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

async function LoginFormFromUrl({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { error, next } = await searchParams;
  return <LoginForm error={error} next={next} />;
}
