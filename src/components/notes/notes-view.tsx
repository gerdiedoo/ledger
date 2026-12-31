"use client";

import { useState, useTransition } from "react";
import { CalendarDays, FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { deleteNoteAction } from "@/app/actions/notes";
import { NoteFormModal } from "@/components/notes/note-form-modal";
import { SetupMigrationBanner } from "@/components/shared/setup-migration-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDisplayDate } from "@/lib/utils";
import type { Note } from "@/types/database";

interface NotesViewProps {
  notes: Note[];
  setupRequired: boolean;
}

export function NotesView({ notes, setupRequired }: NotesViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  const handleDelete = () => {
    if (!deletingNote) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteNoteAction(deletingNote.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Could not delete note.");
        return;
      }
      setDeletingNote(null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Notes</h1>
          <p className="mt-0.5 text-sm text-muted">Keep your ideas and reminders in one place.</p>
        </div>
        <Button
          variant="primary"
          disabled={setupRequired}
          onClick={() => {
            setEditingNote(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>New note</span>
        </Button>
      </div>

      {setupRequired ? (
        <SetupMigrationBanner
          migrationFile="supabase/migrations/20270105000000_notes_tasks_calendar.sql"
          featureLabel="notes, tasks, and calendar events"
        />
      ) : null}

      {notes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-4 w-4" />}
          title="No notes yet"
          description="Create a note for an idea, reminder, or anything you want to remember."
          action={!setupRequired ? (
            <Button variant="primary" size="sm" onClick={() => setFormOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              <span>Create a note</span>
            </Button>
          ) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {notes.map((note) => (
            <Card key={note.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words text-sm font-semibold text-foreground">{note.title}</h2>
                    {note.note_date ? (
                      <Badge variant="outline" className="mt-2">
                        <CalendarDays className="mr-1 h-3 w-3" />
                        {formatDisplayDate(note.note_date)}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${note.title}`}
                      onClick={() => {
                        setEditingNote(note);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${note.title}`}
                      onClick={() => {
                        setDeleteError(null);
                        setDeletingNote(note);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-negative" />
                    </Button>
                  </div>
                </div>
                {note.content ? (
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted">
                    {note.content}
                  </p>
                ) : (
                  <p className="mt-3 text-xs italic text-subtle">No note content.</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <NoteFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingNote(null);
        }}
        note={editingNote}
      />
      <ConfirmDialog
        open={Boolean(deletingNote)}
        onClose={() => setDeletingNote(null)}
        onConfirm={handleDelete}
        title="Delete note"
        description={deletingNote ? `Delete "${deletingNote.title}"? This action cannot be undone.` : ""}
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
