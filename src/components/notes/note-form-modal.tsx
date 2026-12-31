"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { createNoteAction, updateNoteAction } from "@/app/actions/notes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import type { Note } from "@/types/database";

interface NoteFormModalProps {
  open: boolean;
  onClose: () => void;
  note?: Note | null;
  defaultDate?: string | null;
}

export function NoteFormModal({
  open,
  onClose,
  note = null,
  defaultDate = null,
}: NoteFormModalProps) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [noteDate, setNoteDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    setTitle(note?.title ?? "");
    setContent(note?.content ?? "");
    setNoteDate(note?.note_date ?? defaultDate ?? "");
  }, [open, note, defaultDate]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const payload = { title, content, note_date: noteDate };
      const result = note
        ? await updateNoteAction(note.id, payload)
        : await createNoteAction(payload);
      if (!result.success) {
        setError(result.error ?? "Unable to save note.");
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
      title={note ? "Edit note" : "New note"}
      description="Keep a note on its own or add a date to show it on your calendar."
      maxWidthClass="sm:max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? (
          <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400">
            {error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="note-title">Title</Label>
          <Input
            id="note-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Ideas for the weekend"
            required
          />
          {fieldErrors.title?.[0] ? <p className="text-xs text-negative">{fieldErrors.title[0]}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note-content">Note</Label>
          <Textarea
            id="note-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write something down..."
            rows={7}
          />
          {fieldErrors.content?.[0] ? <p className="text-xs text-negative">{fieldErrors.content[0]}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note-date">Date <span className="font-normal text-subtle">(optional)</span></Label>
          <Input
            id="note-date"
            type="date"
            value={noteDate}
            onChange={(event) => setNoteDate(event.target.value)}
          />
          {fieldErrors.note_date?.[0] ? <p className="text-xs text-negative">{fieldErrors.note_date[0]}</p> : null}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Saving...</span></> : note ? "Save changes" : "Create note"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
