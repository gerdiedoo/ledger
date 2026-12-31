"use client";

import { useState, useTransition } from "react";
import {
  CalendarDays,
  Check,
  Circle,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { deleteTaskAction, updateTaskAction } from "@/app/actions/tasks";
import { TaskFormModal } from "@/components/tasks/task-form-modal";
import { SetupMigrationBanner } from "@/components/shared/setup-migration-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatDisplayDate, getTodayISO } from "@/lib/utils";
import type { Task } from "@/types/database";

interface TasksViewProps {
  tasks: Task[];
  setupRequired: boolean;
}

export function TasksView({ tasks, setupRequired }: TasksViewProps) {
  const [showCompleted, setShowCompleted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [, startToggle] = useTransition();
  const visibleTasks = tasks.filter((task) =>
    showCompleted ? task.status === "completed" : task.status === "open",
  );
  const openCount = tasks.filter((task) => task.status === "open").length;
  const completedCount = tasks.length - openCount;

  const toggleTask = (task: Task) => {
    setPendingTaskId(task.id);
    setActionError(null);
    startToggle(async () => {
      const result = await updateTaskAction(task.id, {
        title: task.title,
        description: task.description ?? "",
        due_date: task.due_date ?? "",
        status: task.status === "open" ? "completed" : "open",
      });
      setPendingTaskId(null);
      if (!result.success) setActionError(result.error ?? "Could not update task.");
    });
  };

  const handleDelete = () => {
    if (!deletingTask) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteTaskAction(deletingTask.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Could not delete task.");
        return;
      }
      setDeletingTask(null);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Tasks</h1>
          <p className="mt-0.5 text-sm text-muted">Track what needs doing and when it is due.</p>
        </div>
        <Button
          variant="primary"
          disabled={setupRequired}
          onClick={() => {
            setEditingTask(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>New task</span>
        </Button>
      </div>

      {setupRequired ? (
        <SetupMigrationBanner
          migrationFile="supabase/migrations/20270105000000_notes_tasks_calendar.sql"
          featureLabel="notes, tasks, and calendar events"
        />
      ) : null}

      <div className="flex gap-2">
        {([
          { completed: false, label: "To do", count: openCount },
          { completed: true, label: "Completed", count: completedCount },
        ] as const).map((tab) => (
          <Button
            key={tab.label}
            variant={showCompleted === tab.completed ? "subtle" : "ghost"}
            size="sm"
            aria-pressed={showCompleted === tab.completed}
            onClick={() => setShowCompleted(tab.completed)}
          >
            {tab.label}
            <span className="text-subtle">{tab.count}</span>
          </Button>
        ))}
      </div>

      {actionError ? (
        <div role="alert" className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400">
          {actionError}
        </div>
      ) : null}

      {visibleTasks.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-4 w-4" />}
          title={showCompleted ? "No completed tasks" : "Nothing on your list"}
          description={showCompleted ? "Tasks you finish will appear here." : "Add a task to start organizing your to-dos."}
          action={!showCompleted && !setupRequired ? (
            <Button variant="primary" size="sm" onClick={() => setFormOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              <span>Create a task</span>
            </Button>
          ) : undefined}
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {visibleTasks.map((task) => {
              const overdue = task.status === "open" && task.due_date !== null && task.due_date < getTodayISO();
              return (
                <div key={task.id} className="flex items-start gap-3 px-4 py-4 sm:px-5">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={task.status === "open" ? `Complete ${task.title}` : `Reopen ${task.title}`}
                    disabled={pendingTaskId === task.id}
                    onClick={() => toggleTask(task)}
                    className="mt-0.5"
                  >
                    {task.status === "completed" ? (
                      <Check className="h-4 w-4 text-positive" />
                    ) : (
                      <Circle className="h-4 w-4" />
                    )}
                  </Button>
                  <div className="min-w-0 flex-1">
                    <p className={cn(
                      "break-words text-sm font-medium",
                      task.status === "completed" ? "text-muted line-through" : "text-foreground",
                    )}>
                      {task.title}
                    </p>
                    {task.description ? (
                      <p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted">{task.description}</p>
                    ) : null}
                    {task.due_date ? (
                      <Badge
                        variant={overdue ? "negative" : "outline"}
                        className="mt-2"
                      >
                        <CalendarDays className="mr-1 h-3 w-3" />
                        {overdue ? "Overdue · " : "Due "}
                        {formatDisplayDate(task.due_date)}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${task.title}`}
                      onClick={() => {
                        setEditingTask(task);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${task.title}`}
                      onClick={() => {
                        setDeleteError(null);
                        setDeletingTask(task);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-negative" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <TaskFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
        }}
        task={editingTask}
      />
      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDelete}
        title="Delete task"
        description={deletingTask ? `Delete "${deletingTask.title}"? This action cannot be undone.` : ""}
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
