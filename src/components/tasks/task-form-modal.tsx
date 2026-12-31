"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { createTaskAction, updateTaskAction } from "@/app/actions/tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import type { Task } from "@/types/database";

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  task?: Task | null;
  defaultDate?: string | null;
}

export function TaskFormModal({
  open,
  onClose,
  task = null,
  defaultDate = null,
}: TaskFormModalProps) {
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setDueDate(task?.due_date ?? defaultDate ?? "");
  }, [open, task, defaultDate]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    startTransition(async () => {
      const payload = {
        title,
        description,
        due_date: dueDate,
        status: task?.status ?? "open",
      };
      const result = task
        ? await updateTaskAction(task.id, payload)
        : await createTaskAction(payload);
      if (!result.success) {
        setError(result.error ?? "Unable to save task.");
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
      title={task ? "Edit task" : "New task"}
      description="Add a task and an optional due date."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? (
          <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400">
            {error}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="task-title">Task</Label>
          <Input
            id="task-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Review monthly budget"
            required
          />
          {fieldErrors.title?.[0] ? <p className="text-xs text-negative">{fieldErrors.title[0]}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-description">Description <span className="font-normal text-subtle">(optional)</span></Label>
          <Textarea
            id="task-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add details..."
          />
          {fieldErrors.description?.[0] ? <p className="text-xs text-negative">{fieldErrors.description[0]}</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="task-due-date">Due date <span className="font-normal text-subtle">(optional)</span></Label>
          <Input
            id="task-due-date"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
          {fieldErrors.due_date?.[0] ? <p className="text-xs text-negative">{fieldErrors.due_date[0]}</p> : null}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Saving...</span></> : task ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
