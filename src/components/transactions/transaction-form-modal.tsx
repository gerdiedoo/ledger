"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/app/actions/transactions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getCategoriesForType } from "@/lib/constants";
import { cn, getTodayISO } from "@/lib/utils";
import type { Transaction, TransactionType } from "@/types/database";

interface TransactionFormModalProps {
  open: boolean;
  onClose: () => void;
  transaction?: Transaction | null;
  defaultDate?: string;
}

export function TransactionFormModal({
  open,
  onClose,
  transaction = null,
  defaultDate,
}: TransactionFormModalProps) {
  const isEditing = Boolean(transaction);
  const [isPending, startTransition] = useTransition();
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>("Food & Dining");
  const [description, setDescription] = useState("");
  const [occurredOn, setOccurredOn] = useState(getTodayISO());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    if (transaction) {
      setType(transaction.type);
      setAmount(String(transaction.amount));
      setCategory(transaction.category);
      setDescription(transaction.description);
      setOccurredOn(transaction.occurred_on);
      setNotes(transaction.notes ?? "");
    } else {
      setType("expense");
      setAmount("");
      setCategory("Food & Dining");
      setDescription("");
      setOccurredOn(defaultDate ?? getTodayISO());
      setNotes("");
    }
  }, [open, transaction, defaultDate]);

  const categories = getCategoriesForType(type);

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCategories = getCategoriesForType(nextType);
    if (!nextCategories.includes(category)) {
      setCategory(nextCategories[0] ?? "Other");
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
      occurred_on: occurredOn,
    };

    startTransition(async () => {
      const result = transaction
        ? await updateTransactionAction(transaction.id, payload)
        : await createTransactionAction(payload);

      if (!result.success) {
        setError(result.error ?? "Unable to save transaction.");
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
      title={isEditing ? "Edit transaction" : "Add transaction"}
      description={
        isEditing
          ? "Update the details of this entry."
          : "Record a new income or expense entry."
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
              {option}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="tx-amount">Amount (PHP)</Label>
            <Input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder="0.00"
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
            <Label htmlFor="tx-date">Date</Label>
            <Input
              id="tx-date"
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              required
            />
            {fieldErrors.occurred_on?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.occurred_on[0]}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tx-description">Description</Label>
          <Input
            id="tx-description"
            type="text"
            placeholder={
              type === "income"
                ? "e.g. Monthly salary, Client invoice"
                : "e.g. Groceries, Rent, Coffee"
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

        <div className="space-y-1.5">
          <Label htmlFor="tx-category">Category</Label>
          <Select
            id="tx-category"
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

        <div className="space-y-1.5">
          <Label htmlFor="tx-notes">
            Notes <span className="font-normal text-subtle">(optional)</span>
          </Label>
          <Textarea
            id="tx-notes"
            placeholder="Add extra context, merchant details, or tags..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {fieldErrors.notes?.[0] ? (
            <p className="text-xs text-negative">{fieldErrors.notes[0]}</p>
          ) : null}
        </div>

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
              "Add transaction"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
