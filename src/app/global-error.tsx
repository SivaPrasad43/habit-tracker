"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Button } from "@/components/ui/button";

import { fontVariables } from "./fonts";
import "./globals.css";

/** For errors outside the app pages. Takes the place of the root layout. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontVariables} antialiased`}
    >
      <body>
        <title>Something went wrong | Cadence</title>
        <ThemeProvider>
          <main className="mx-auto flex min-h-dvh max-w-xl items-center px-4">
            <EmptyState
              title="Something went wrong"
              description="Your habits are safe. Try loading this page again."
            >
              <Button onClick={retry}>Try again</Button>
            </EmptyState>
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
