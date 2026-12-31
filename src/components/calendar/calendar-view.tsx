"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { deleteCalendarEventAction } from "@/app/actions/calendar";
import { CalendarEventModal } from "@/components/calendar/calendar-event-modal";
import { SetupMigrationBanner } from "@/components/shared/setup-migration-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import {
  cn,
  formatDisplayDate,
  formatMonthLabel,
  getTodayISO,
  shiftYearMonth,
} from "@/lib/utils";
import type { CalendarEvent, Note, Task } from "@/types/database";

interface CalendarViewProps {
  yearMonth: string;
  events: CalendarEvent[];
  tasks: Task[];
  notes: Note[];
  setupRequired: boolean;
}

type CalendarItem =
  | { type: "event"; id: string; title: string; event: CalendarEvent }
  | { type: "task"; id: string; title: string; task: Task }
  | { type: "note"; id: string; title: string; note: Note };

function toISODate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getCalendarDates(yearMonth: string): string[] {
  const [year, month] = yearMonth.split("-").map(Number);
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) =>
    toISODate(new Date(year, month - 1, index - firstWeekday + 1)),
  );
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function CalendarView({
  yearMonth,
  events,
  tasks,
  notes,
  setupRequired,
}: CalendarViewProps) {
  const router = useRouter();
  const today = getTodayISO();
  const firstOfMonth = `${yearMonth}-01`;
  const initialSelectedDate = yearMonth === today.slice(0, 7) ? today : firstOfMonth;
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<CalendarEvent | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  useEffect(() => {
    setSelectedDate(initialSelectedDate);
  }, [initialSelectedDate]);

  const itemsByDate = useMemo(() => {
    const items = new Map<string, CalendarItem[]>();
    const addItem = (date: string, item: CalendarItem) => {
      const currentItems = items.get(date) ?? [];
      currentItems.push(item);
      items.set(date, currentItems);
    };
    for (const event of events) {
      addItem(event.event_date, {
        type: "event",
        id: event.id,
        title: event.title,
        event,
      });
    }
    for (const task of tasks) {
      if (task.due_date) {
        addItem(task.due_date, {
          type: "task",
          id: task.id,
          title: task.title,
          task,
        });
      }
    }
    for (const note of notes) {
      if (note.note_date) {
        addItem(note.note_date, {
          type: "note",
          id: note.id,
          title: note.title,
          note,
        });
      }
    }
    return items;
  }, [events, notes, tasks]);

  const calendarDates = useMemo(() => getCalendarDates(yearMonth), [yearMonth]);
  const selectedItems = itemsByDate.get(selectedDate) ?? [];

  const changeMonth = (delta: number) => {
    const nextMonth = shiftYearMonth(yearMonth, delta);
    router.push(`/calendar?month=${nextMonth}`);
  };

  const handleDeleteEvent = () => {
    if (!deletingEvent) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteCalendarEventAction(deletingEvent.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Could not delete event.");
        return;
      }
      setDeletingEvent(null);
    });
  };

  const openNewEvent = () => {
    setEditingEvent(null);
    setEventModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">Calendar</h1>
          <p className="mt-0.5 text-sm text-muted">See your events, task deadlines, and dated notes together.</p>
        </div>
        <Button variant="primary" disabled={setupRequired} onClick={openNewEvent}>
          <Plus className="h-4 w-4" />
          <span>New event</span>
        </Button>
      </div>

      {setupRequired ? (
        <SetupMigrationBanner
          migrationFile="supabase/migrations/20270105000000_notes_tasks_calendar.sql"
          featureLabel="notes, tasks, and calendar events"
        />
      ) : null}

      <Card>
        <CardContent className="p-3 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous month"
                onClick={() => changeMonth(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next month"
                onClick={() => changeMonth(1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <h2 className="ml-2 text-sm font-semibold text-foreground sm:text-base">
                {formatMonthLabel(yearMonth)}
              </h2>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => router.push(`/calendar?month=${today.slice(0, 7)}`)}
            >
              Today
            </Button>
          </div>

          <div className="grid grid-cols-7 border-b border-border pb-2">
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="py-1 text-center text-[10px] font-medium text-muted sm:text-xs">
                {weekday}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {calendarDates.map((date) => {
              const dayItems = itemsByDate.get(date) ?? [];
              const inMonth = date.startsWith(yearMonth);
              const selected = date === selectedDate;
              const day = Number(date.slice(-2));
              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  disabled={!inMonth}
                  aria-label={`${formatDisplayDate(date)}${dayItems.length ? `, ${dayItems.length} items` : ""}`}
                  aria-pressed={selected}
                  className={cn(
                    "min-h-[76px] min-w-0 border-b border-r border-border p-1 text-left transition-colors sm:min-h-[102px] sm:p-2",
                    selected ? "bg-accent-soft/70" : "hover:bg-surface-muted/70",
                    !inMonth && "bg-surface-muted/30",
                  )}
                >
                  <span className={cn(
                    "inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[10px] tabular-nums sm:text-xs",
                    date === today ? "bg-accent text-white" : inMonth ? "text-foreground" : "text-subtle",
                  )}>
                    {day}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {dayItems.slice(0, 2).map((item) => (
                      <span
                        key={`${item.type}:${item.id}`}
                        className={cn(
                          "block truncate rounded px-1 py-0.5 text-[9px] leading-tight sm:text-[10px]",
                          item.type === "event" && "bg-accent-soft text-accent",
                          item.type === "task" && "bg-amber-500/10 text-amber-700 dark:text-amber-400",
                          item.type === "note" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                        )}
                      >
                        {item.title}
                      </span>
                    ))}
                    {dayItems.length > 2 ? (
                      <span className="block px-1 text-[9px] text-muted">+{dayItems.length - 2} more</span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-accent" /> Events</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-amber-500" /> Task due dates</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-emerald-500" /> Dated notes</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">{formatDisplayDate(selectedDate)}</h2>
              <p className="mt-0.5 text-xs text-muted">Agenda for this day</p>
            </div>
            <Button variant="secondary" size="sm" disabled={setupRequired} onClick={openNewEvent}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add event</span>
            </Button>
          </div>
          {selectedItems.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-4 w-4" />}
              title="Nothing scheduled"
              description="Your events, due tasks, and dated notes for this day will appear here."
              className="py-7"
            />
          ) : (
            <ul className="divide-y divide-border">
              {selectedItems.map((item) => {
                const event = item.type === "event" ? item.event : null;
                const Icon = item.type === "event"
                  ? CalendarDays
                  : item.type === "task"
                    ? ListTodo
                    : FileText;
                return (
                  <li key={`${item.type}:${item.id}`} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-muted">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-medium text-foreground">{item.title}</p>
                      {item.type === "event" && item.event.description ? (
                        <p className="mt-0.5 whitespace-pre-wrap text-xs text-muted">{item.event.description}</p>
                      ) : item.type === "task" && item.task.description ? (
                        <p className="mt-0.5 whitespace-pre-wrap text-xs text-muted">{item.task.description}</p>
                      ) : item.type === "note" && item.note.content ? (
                        <p className="mt-0.5 line-clamp-2 whitespace-pre-wrap text-xs text-muted">{item.note.content}</p>
                      ) : null}
                      <Badge variant={item.type === "event" ? "accent" : item.type === "task" ? "outline" : "positive"} className="mt-1.5 capitalize">
                        {item.type === "task"
                          ? item.task.status === "completed"
                            ? "Completed task"
                            : "Task due"
                          : item.type}
                      </Badge>
                    </div>
                    {event ? (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${event.title}`}
                          onClick={() => {
                            setEditingEvent(event);
                            setEventModalOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${event.title}`}
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingEvent(event);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-negative" />
                        </Button>
                      </div>
                    ) : item.type === "task" ? (
                      <Link href="/tasks" className="self-center text-xs font-medium text-accent hover:underline">View</Link>
                    ) : (
                      <Link href="/notes" className="self-center text-xs font-medium text-accent hover:underline">View</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <CalendarEventModal
        open={eventModalOpen}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
        }}
        event={editingEvent}
        defaultDate={selectedDate}
      />
      <ConfirmDialog
        open={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={handleDeleteEvent}
        title="Delete calendar event"
        description={deletingEvent ? `Delete "${deletingEvent.title}"? This action cannot be undone.` : ""}
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
