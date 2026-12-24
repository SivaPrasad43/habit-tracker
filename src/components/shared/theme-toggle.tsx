"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

/** Switches to the other theme, whatever the current one is. */
export function useThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
}

export function ThemeToggle({ className }: { className?: string }) {
  const toggleTheme = useThemeToggle();

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Switch between light and dark theme"
      className={className}
      onClick={toggleTheme}
    >
      {/* Both icons render; CSS picks one, so server and client HTML match. */}
      <Moon className="dark:hidden" />
      <Sun className="hidden dark:block" />
    </Button>
  );
}
