"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { cn } from "@/lib/utils";

import { isActiveTab, NAV_ITEMS } from "./nav-items";

/**
 * On a route with an id in it the path is only known at request time, so the
 * page shell is built with no tab marked.
 */
export function BottomNav() {
  return (
    <Suspense fallback={<Tabs />}>
      <CurrentTabs />
    </Suspense>
  );
}

function CurrentTabs() {
  return <Tabs pathname={usePathname()} />;
}

function Tabs({ pathname }: { pathname?: string }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 grid grid-cols-4 gap-1 rounded-2xl border bg-card p-1 shadow-lg sm:inset-x-auto sm:left-1/2 sm:flex sm:-translate-x-1/2 sm:rounded-full"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname !== undefined && isActiveTab(pathname, href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-11 sm:flex-row sm:gap-2 sm:rounded-full sm:px-4 sm:text-sm",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
