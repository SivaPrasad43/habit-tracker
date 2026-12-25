"use client";

import { Bell, Globe, LogOut, SunMoon } from "lucide-react";
import { useState, useTransition } from "react";

import { useThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationsDialog } from "@/features/reminders/components/notifications-dialog";
import { releaseDevice } from "@/features/reminders/lib/push";

import { signOut } from "../actions";
import type { Profile } from "../queries";
import { TimezoneDialog } from "./timezone-dialog";
import { UserAvatar } from "./user-avatar";

export function AccountDropdown({
  displayName,
  email,
  avatarUrl,
  timezone,
}: Profile) {
  const [isTimezoneOpen, setIsTimezoneOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const toggleTheme = useThemeToggle();

  const leave = () =>
    startTransition(async () => {
      await releaseDevice().catch((error) =>
        // Being unable to stop reminders must not keep anyone signed in.
        console.error("Could not stop the reminders", error),
      );
      await signOut();
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label="Account"
            disabled={isPending}
          >
            <UserAvatar
              name={displayName}
              avatarUrl={avatarUrl}
              className="size-full"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-60 p-2">
          <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5">
            <span className="truncate text-sm text-foreground">
              {displayName}
            </span>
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
            onSelect={() => setIsTimezoneOpen(true)}
          >
            <Globe aria-hidden="true" />
            Timezone
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-11 gap-2 px-2"
            onSelect={() => setIsNotificationsOpen(true)}
          >
            <Bell aria-hidden="true" />
            Notifications
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 gap-2 px-2" onSelect={leave}>
            <LogOut aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TimezoneDialog
        timezone={timezone}
        open={isTimezoneOpen}
        onOpenChange={setIsTimezoneOpen}
      />
      <NotificationsDialog
        open={isNotificationsOpen}
        onOpenChange={setIsNotificationsOpen}
      />
    </>
  );
}
