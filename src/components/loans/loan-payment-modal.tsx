"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { recordLoanPaymentAction } from "@/app/actions/loans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { computeLoanPaymentSplit } from "@/lib/automation";
import { formatCurrency, getTodayISO } from "@/lib/utils";
import type { Loan } from "@/types/database";

interface LoanPaymentModalProps {
  loan: Loan | null;
  onClose: () => void;
}

export function LoanPaymentModal({ loan, onClose }: LoanPaymentModalProps) {
  const [isPending, startTransition] = useTransition();
  const [amount, setAmount] = useState("");
  const [occurredOn, setOccurredOn] = useState(getTodayISO());
  const [recordTransaction, setRecordTransaction] = useState(true);
  const [advanceDueDate, setAdvanceDueDate] = useState(false);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loan) return;
    setError(null);
    const suggested = Math.min(loan.monthly_payment, loan.current_balance);
    setAmount(suggested > 0 ? String(Number(suggested.toFixed(2))) : "");
    setOccurredOn(getTodayISO());
    setRecordTransaction(true);
    setAdvanceDueDate(true);
    setNotes("");
  }, [loan]);

  if (!loan) return null;

  const parsedAmount = Number(amount);
  const preview =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? computeLoanPaymentSplit(
          loan.current_balance,
          loan.interest_rate,
          parsedAmount,
        )
      : null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await recordLoanPaymentAction({
        id: loan.id,
        amount,
        occurred_on: occurredOn,
        record_transaction: recordTransaction,
        advance_due_date: advanceDueDate,
        notes,
      });

      if (!result.success) {
        setError(result.error ?? "Unable to record payment.");
        return;
      }

      onClose();
    });
  };

  return (
    <Modal
      open={Boolean(loan)}
      onClose={onClose}
      title={`Log payment · ${loan.name}`}
      description={`Remaining balance: ${formatCurrency(loan.current_balance)}`}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-amount">Payment amount (PHP)</Label>
            <Input
              id="pay-amount"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-date">Payment date</Label>
            <Input
              id="pay-date"
              type="date"
              value={occurredOn}
              onChange={(e) => setOccurredOn(e.target.value)}
              required
            />
          </div>
        </div>

        {preview ? (
          <div className="space-y-1.5 rounded-lg border border-border bg-surface-muted/60 px-3.5 py-2.5 text-xs tabular-nums">
            {loan.interest_rate > 0 ? (
              <>
                <div className="flex justify-between text-muted">
                  <span>Est. monthly interest ({loan.interest_rate}% APR)</span>
                  <span className="text-foreground">
                    {formatCurrency(preview.interestPortion)}
                  </span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Applied to principal</span>
                  <span className="text-foreground">
                    {formatCurrency(preview.principalPortion)}
                  </span>
                </div>
              </>
            ) : null}
            <div className="flex justify-between font-medium text-foreground">
              <span>New balance</span>
              <span className={preview.nextBalance === 0 ? "text-positive" : ""}>
                {formatCurrency(preview.nextBalance)}
                {preview.nextBalance === 0 ? " (Paid off)" : ""}
              </span>
            </div>
          </div>
        ) : null}

        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground">
            <input
              type="checkbox"
              checked={recordTransaction}
              onChange={(e) => setRecordTransaction(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-accent"
            />
            <span>Also add an expense entry to Transactions</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground">
            <input
              type="checkbox"
              checked={advanceDueDate}
              onChange={(e) => setAdvanceDueDate(e.target.checked)}
              className="h-4 w-4 rounded border-border accent-accent"
            />
            <span>Advance next payment date by one month</span>
          </label>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pay-notes">
            Notes <span className="font-normal text-subtle">(optional)</span>
          </Label>
          <Textarea
            id="pay-notes"
            placeholder="Extra principal payment, confirmation #, etc."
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
                <span>Recording...</span>
              </>
            ) : (
              "Record payment"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
