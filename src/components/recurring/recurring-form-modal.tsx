"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import {
  createRecurringAction,
  updateRecurringAction,
} from "@/app/actions/recurring";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getCategoriesForType, RECURRING_FREQUENCIES } from "@/lib/constants";
import { cn, getTodayISO } from "@/lib/utils";
import type {
  RecurringFrequency,
  RecurringTransaction,
  TransactionType,
} from "@/types/database";

interface RecurringFormModalProps {
  open: boolean;
  onClose: () => void;
  item?: RecurringTransaction | null;
  defaultType?: TransactionType;
}

export function RecurringFormModal({
  open,
  onClose,
  item = null,
  defaultType = "expense",
}: RecurringFormModalProps) {
  const isEditing = Boolean(item);
  const [isPending, startTransition] = useTransition();
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>(
    defaultType === "income" ? "Salary" : "Subscriptions",
  );
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    if (item) {
      setType(item.type);
      setAmount(String(item.amount));
      setCategory(item.category);
      setDescription(item.description);
      setFrequency(item.frequency);
      setStartDate(item.start_date);
      setEndDate(item.end_date ?? "");
      setNotes(item.notes ?? "");
      setActive(item.active);
    } else {
      setType(defaultType);
      setAmount("");
      setCategory(defaultType === "income" ? "Salary" : "Subscriptions");
      setDescription("");
      setFrequency(defaultType === "income" ? "semimonthly" : "monthly");
      setStartDate(getTodayISO());
      setEndDate("");
      setNotes("");
      setActive(true);
    }
  }, [open, item, defaultType]);

  const categories = getCategoriesForType(type);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCategories = getCategoriesForType(nextType);
    if (!nextCategories.includes(category)) {
      setCategory(
        nextType === "expense" ? "Subscriptions" : (nextCategories[0] ?? "Other"),
      );
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const payload = {
      type,
      amount,
      category,
      description,
      notes,
      frequency,
      start_date: startDate,
      end_date: endDate,
      active,
    };

    startTransition(async () => {
      const result = item
        ? await updateRecurringAction(item.id, payload)
        : await createRecurringAction(payload);

      if (!result.success) {
        setError(result.error ?? "Unable to save recurring transaction.");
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
      title={
        isEditing
          ? type === "income"
            ? "Edit income source"
            : "Edit auto charge"
          : type === "income"
            ? "New income source"
            : "New auto charge"
      }
      description={
        isEditing
          ? "Update amount, schedule, or status."
          : type === "income"
            ? "Add a salary, freelance retainer, rental, or any other automatic income source."
            : "Automatically add repeating charges like gym memberships, subscriptions, or bills."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400"
          >
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-muted p-1">
          {(["expense", "income"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => handleTypeChange(option)}
              className={cn(
                "h-8 cursor-pointer rounded-md text-xs font-medium capitalize transition-colors",
                type === option
                  ? "bg-surface text-foreground shadow-xs"
                  : "text-muted hover:text-foreground",
              )}
            >
              {option === "expense" ? "Auto charge" : "Auto income"}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rec-description">
            {type === "income" ? "Source name" : "Description"}
          </Label>
          <Input
            id="rec-description"
            type="text"
            placeholder={
              type === "income"
                ? "e.g. Main job salary, Freelance client, Rental unit"
                : "e.g. Gym membership, Netflix, Rent"
            }
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
          {fieldErrors.description?.[0] ? (
            <p className="text-xs text-negative">
              {fieldErrors.description[0]}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="rec-amount">Amount (PHP)</Label>
            <Input
              id="rec-amount"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder="49.99"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums"
              required
            />
            {fieldErrors.amount?.[0] ? (
              <p className="text-xs text-negative">{fieldErrors.amount[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-frequency">Frequency</Label>
            <Select
              id="rec-frequency"
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value as RecurringFrequency)
              }
            >
              {RECURRING_FREQUENCIES.map((freq) => (
                <option key={freq.value} value={freq.value}>
                  {freq.label}
                </option>
              ))}
            </Select>
            {fieldErrors.frequency?.[0] ? (
              <p className="text-xs text-negative">{fieldErrors.frequency[0]}</p>
            ) : null}
          </div>
        </div>

        {frequency === "semimonthly" ? (
          <p className="rounded-lg border border-border bg-surface-muted/50 px-3 py-2 text-[11px] leading-relaxed text-muted">
            Posts twice a month. For example, a start date on the{" "}
            <strong className="font-medium text-foreground">15th</strong> or{" "}
            <strong className="font-medium text-foreground">30th</strong> posts
            every 15th and 30th (or month-end in February).
          </p>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="rec-category">Category</Label>
          <Select
            id="rec-category"
            value={categories.includes(category) ? category : "Other"}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
          {fieldErrors.category?.[0] ? (
            <p className="text-xs text-negative">{fieldErrors.category[0]}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="rec-start">Start date</Label>
            <Input
              id="rec-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            {fieldErrors.start_date?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.start_date[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-end">
              End date <span className="font-normal text-subtle">(optional)</span>
            </Label>
            <Input
              id="rec-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
            {fieldErrors.end_date?.[0] ? (
              <p className="text-xs text-negative">{fieldErrors.end_date[0]}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="rec-notes">
            Notes <span className="font-normal text-subtle">(optional)</span>
          </Label>
          <Textarea
            id="rec-notes"
            placeholder="Billing account, cancellation reminder, or memo..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-muted/50 px-3 py-2.5 text-xs">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-accent"
          />
          <span className="text-foreground">
            Active — automatically add transactions when due
          </span>
        </label>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Create schedule"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
