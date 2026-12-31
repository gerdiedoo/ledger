"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { recordSavingsEntryAction } from "@/app/actions/savings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCurrency, getTodayISO } from "@/lib/utils";
import type { SavingsAccount, SavingsEntryKind } from "@/types/database";

interface SavingsEntryModalProps {
  account: SavingsAccount | null;
  initialKind?: SavingsEntryKind;
  onClose: () => void;
}

export function SavingsEntryModal({
  account,
  initialKind = "deposit",
  onClose,
}: SavingsEntryModalProps) {
  const [isPending, startTransition] = useTransition();
  const [kind, setKind] = useState<SavingsEntryKind>(initialKind);
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(getTodayISO());
  const [notes, setNotes] = useState("");
  const [recordTransaction, setRecordTransaction] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!account) return;
    setKind(initialKind);
    setAmount("");
    setOccurredOn(getTodayISO());
    setNotes("");
    setRecordTransaction(false);
    setError(null);
  }, [account, initialKind]);

  if (!account) return null;

  const parsedAmount = Number(amount);
  const hasValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const previewBalance = hasValidAmount
    ? account.current_balance + (kind === "deposit" ? parsedAmount : -parsedAmount)
    : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await recordSavingsEntryAction({
        savings_account_id: account.id,
        kind,
        amount,
        occurred_on: occurredOn,
        notes,
        record_transaction: recordTransaction,
      });

      if (!result.success) {
        setError(result.error ?? "Unable to save entry.");
        return;
      }

      onClose();
    });
  };

  return (
    <Modal
      open={Boolean(account)}
      onClose={onClose}
      title={`${kind === "deposit" ? "Deposit to" : "Withdraw from"} ${account.name}`}
      description={`Current balance: ${formatCurrency(account.current_balance)}`}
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
          {(["deposit", "withdrawal"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setKind(option)}
              className={cn(
                "h-8 cursor-pointer rounded-md text-xs font-medium capitalize transition-colors",
                kind === option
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
            <Label htmlFor="sav-entry-amount">Amount (PHP)</Label>
            <Input
              id="sav-entry-amount"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder="1000.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sav-entry-date">Date</Label>
            <Input
              id="sav-entry-date"
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              required
            />
          </div>
        </div>

        {previewBalance !== null ? (
          <div className="flex justify-between rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs font-medium tabular-nums">
            <span className="text-muted">New balance</span>
            <span
              className={
                previewBalance < 0
                  ? "text-negative"
                  : kind === "deposit"
                    ? "text-positive"
                    : "text-foreground"
              }
            >
              {formatCurrency(previewBalance)}
            </span>
          </div>
        ) : null}

        <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground">
          <input
            type="checkbox"
            checked={recordTransaction}
            onChange={(e) => setRecordTransaction(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-accent"
          />
          <span>
            Also record in Transactions (
            {kind === "deposit" ? "Savings expense" : "Refund income"})
          </span>
        </label>

        <div className="space-y-1.5">
          <Label htmlFor="sav-entry-notes">
            Notes <span className="font-normal text-subtle">(optional)</span>
          </Label>
          <Textarea
            id="sav-entry-notes"
            placeholder="Payday transfer, bonus, unexpected expense..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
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
            ) : kind === "deposit" ? (
              "Confirm deposit"
            ) : (
              "Confirm withdrawal"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
