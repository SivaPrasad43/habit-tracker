import { Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

import { BottomNav } from "./bottom-nav";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";

type AppShellProps = {
  account: React.ReactNode;
  children: React.ReactNode;
};

export function AppShell({ account, children }: AppShellProps) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1200px] flex-col gap-8 px-4 pt-6 pb-28 md:px-8">
      <header className="flex items-center justify-between gap-4">
        <Brand caption="No streak pressure" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild className="max-sm:size-11 max-sm:p-0">
            <Link href="/habits/new">
              <Plus aria-hidden="true" />
              <span className="max-sm:sr-only">New Habit</span>
            </Link>
          </Button>
          {account}
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-8">{children}</main>
      <BottomNav />
    </div>
  );
}
