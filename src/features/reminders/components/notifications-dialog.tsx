"use client";

import { Bell, BellOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { useNotifications } from "../hooks/use-notifications";
import { STATUS_TEXT } from "../lib/status-text";

type NotificationsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function NotificationsDialog({
  open,
  onOpenChange,
}: NotificationsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>
            One reminder at the time you set for a habit. None when it is
            already logged, or while you travel.
          </DialogDescription>
        </DialogHeader>
        <NotificationsSwitch />
      </DialogContent>
    </Dialog>
  );
}

function NotificationsSwitch() {
  const { status, isPending, turnOn, turnOff } = useNotifications();
  const isOn = status === "on";

  return (
    <>
      <p role="status" className="rounded-md bg-muted p-4 text-sm">
        {STATUS_TEXT[status]}
      </p>
      {(isOn || status === "off") && (
        <DialogFooter>
          <Button
            variant={isOn ? "outline" : "default"}
            disabled={isPending}
            onClick={isOn ? turnOff : turnOn}
          >
            {isOn ? (
              <BellOff aria-hidden="true" />
            ) : (
              <Bell aria-hidden="true" />
            )}
            {isOn ? "Turn Off" : isPending ? "Turning On…" : "Turn On"}
          </Button>
        </DialogFooter>
      )}
    </>
  );
}
