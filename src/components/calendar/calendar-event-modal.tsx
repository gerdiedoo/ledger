"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import {
  createCalendarEventAction,
  updateCalendarEventAction,
} from "@/app/actions/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import type { CalendarEvent } from "@/types/database";

interface CalendarEventModalProps {
  open: boolean;
  onClose: () => void;
  event?: CalendarEvent | null;
  defaultDate: string;
}

export function CalendarEventModal({
  open,
  onClose,
  event = null,
  defaultDate,
}: CalendarEventModalProps) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState(defaultDate);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    setTitle(event?.title ?? "");
    setDescription(event?.description ?? "");
    setEventDate(event?.event_date ?? defaultDate);
  }, [open, event, defaultDate]);

  const handleSubmit = (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const payload = { title, description, event_date: eventDate };
      const result = event
        ? await updateCalendarEventAction(event.id, payload)
        : await createCalendarEventAction(payload);
      if (!result.success) {
        setError(result.error ?? "Unable to save calendar event.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onClose();
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={event ? "Edit event" : "New event"}
      description="Add an event to your calendar."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? (
          <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400">
            {error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="event-title">Event</Label>
          <Input
            id="event-title"
            value={title}
            onChange={(formEvent) => setTitle(formEvent.target.value)}
            placeholder="e.g. Dentist appointment"
            required
          />
          {fieldErrors.title?.[0] ? <p className="text-xs text-negative">{fieldErrors.title[0]}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="event-description">Details <span className="font-normal text-subtle">(optional)</span></Label>
          <Textarea
            id="event-description"
            value={description}
            onChange={(formEvent) => setDescription(formEvent.target.value)}
            placeholder="Add any details..."
          />
          {fieldErrors.description?.[0] ? <p className="text-xs text-negative">{fieldErrors.description[0]}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="event-date">Date</Label>
          <Input
            id="event-date"
            type="date"
            value={eventDate}
            onChange={(formEvent) => setEventDate(formEvent.target.value)}
            required
          />
          {fieldErrors.event_date?.[0] ? <p className="text-xs text-negative">{fieldErrors.event_date[0]}</p> : null}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Saving...</span></> : event ? "Save changes" : "Create event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
