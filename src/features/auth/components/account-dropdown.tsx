"use client";

import { LogOut, SunMoon } from "lucide-react";
import { useTransition } from "react";

import { useThemeToggle } from "@/components/shared/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { signOut } from "../actions";
import { initials } from "../lib/initials";

type AccountDropdownProps = {
  name: string;
  email: string | null;
  avatarUrl: string | null;
};

export function AccountDropdown({
  name,
  email,
  avatarUrl,
}: AccountDropdownProps) {
  const [isPending, startTransition] = useTransition();
  const toggleTheme = useThemeToggle();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          aria-label="Account"
          disabled={isPending}
        >
          <Avatar className="size-full">
            {avatarUrl && (
              // Google's image host refuses requests that carry a referrer.
              <AvatarImage
                src={avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
              />
            )}
            <AvatarFallback className="bg-transparent font-semibold text-foreground">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60 p-2">
        <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5">
          <span className="truncate text-sm text-foreground">{name}</span>
          {email && <span className="truncate font-normal">{email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-11 gap-2 px-2 sm:hidden"
          onSelect={toggleTheme}
        >
          <SunMoon aria-hidden="true" />
          Switch theme
        </DropdownMenuItem>
        <DropdownMenuItem
          className="min-h-11 gap-2 px-2"
          onSelect={() => startTransition(() => signOut())}
        >
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
