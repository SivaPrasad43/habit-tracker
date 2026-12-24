"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck, Plane, Plus } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { runAction, UNDO_MS } from "@/lib/run-action";

import { deleteTrip, saveTrip } from "../actions";
import { describeTrip, type Trip } from "../lib/trips";
import { tripSchema, type TripValues } from "../schema";

const NEW_TRIP = "new";

type TravelCardProps = {
  trips: Trip[];
  /** The one that is open until another is picked. */
  mainTrip?: Trip;
};

export function TravelCard({ trips, mainTrip = trips[0] }: TravelCardProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const isNew = openId === NEW_TRIP;
  const trip = isNew
    ? undefined
    : (trips.find(({ id }) => id === openId) ?? mainTrip);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="flex items-center gap-2">
            <Plane className="size-4" aria-hidden="true" />
            Travel Mode
          </h2>
        </CardTitle>
        {trips.length === 0 && (
          <CardAction className="font-mono text-xs text-muted-foreground">
            None planned
          </CardAction>
        )}
        <CardDescription className="col-span-full pt-1">
          Pause daily targets during trips without losing momentum or deleting
          history.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {trips.length > 0 && (
          <div
            role="group"
            aria-label="Your trips"
            className="flex flex-wrap gap-2"
          >
            {trips.map((option) => (
              <Button
                key={option.id}
                variant={option === trip ? "default" : "outline"}
                aria-pressed={option === trip}
                onClick={() => setOpenId(option.id)}
              >
                {describeTrip(option)}
              </Button>
            ))}
            <Button
              variant={isNew ? "default" : "outline"}
              aria-pressed={isNew}
              onClick={() => setOpenId(NEW_TRIP)}
            >
              <Plus aria-hidden="true" />
              New trip
            </Button>
          </div>
        )}

        {trip || isNew ? (
          <TripForm
            // New dates from the server need a form that starts from them.
            key={trip ? `${trip.id} ${trip.startDate} ${trip.endDate}` : ""}
            trip={trip}
            onDone={() => setOpenId(null)}
          />
        ) : (
          <Button variant="secondary" onClick={() => setOpenId(NEW_TRIP)}>
            <CalendarCheck aria-hidden="true" />
            Plan Travel Dates
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

type TripFormProps = {
  /** Left out when planning a new one. */
  trip?: Trip;
  onDone: () => void;
};

function TripForm({ trip, onDone }: TripFormProps) {
  const id = useId();
  const [isRemoving, startRemoving] = useTransition();
  const {
    formState: { errors, isDirty, isSubmitting },
    handleSubmit,
    register,
  } = useForm<TripValues>({
    resolver: zodResolver(tripSchema),
    defaultValues: {
      startDate: trip?.startDate ?? "",
      endDate: trip?.endDate ?? "",
    },
  });

  const save = handleSubmit(async (values) => {
    if (!(await runAction(() => saveTrip(values, trip?.id)))) return;
    toast.success(`Trip saved: ${describeTrip(values)}`);
    onDone();
  });

  function remove({ id: tripId, startDate, endDate }: Trip) {
    startRemoving(async () => {
      if (!(await runAction(() => deleteTrip(tripId)))) return;
      onDone();
      toast.success("Trip removed", {
        duration: UNDO_MS,
        action: {
          label: "Undo",
          onClick: () => void runAction(() => saveTrip({ startDate, endDate })),
        },
      });
    });
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-2 items-start gap-2">
        <Field data-invalid={Boolean(errors.startDate)}>
          <FieldLabel htmlFor={`${id}-start`}>From</FieldLabel>
          <Input
            id={`${id}-start`}
            type="date"
            className="px-3"
            aria-invalid={Boolean(errors.startDate)}
            {...register("startDate")}
          />
          <FieldError errors={[errors.startDate]} />
        </Field>
        <Field data-invalid={Boolean(errors.endDate)}>
          <FieldLabel htmlFor={`${id}-end`}>To</FieldLabel>
          <Input
            id={`${id}-end`}
            type="date"
            className="px-3"
            aria-invalid={Boolean(errors.endDate)}
            {...register("endDate")}
          />
          <FieldError errors={[errors.endDate]} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          className="flex-1"
          disabled={isSubmitting || isRemoving || (trip && !isDirty)}
        >
          <CalendarCheck aria-hidden="true" />
          {trip ? "Update Travel Dates" : "Save Travel Dates"}
        </Button>
        {trip ? (
          <Button
            type="button"
            variant="destructive"
            disabled={isSubmitting || isRemoving}
            onClick={() => remove(trip)}
          >
            Remove
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
