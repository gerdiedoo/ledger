"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { createLoanAction, updateLoanAction } from "@/app/actions/loans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { computeNextDueDateForDay } from "@/lib/automation";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import type { Loan } from "@/types/database";

interface LoanFormModalProps {
  open: boolean;
  onClose: () => void;
  loan?: Loan | null;
}

export function LoanFormModal({
  open,
  onClose,
  loan = null,
}: LoanFormModalProps) {
  const isEditing = Boolean(loan);
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [lender, setLender] = useState("");
  const [principalAmount, setPrincipalAmount] = useState("");
  const [currentBalance, setCurrentBalance] = useState("");
  const [interestRate, setInterestRate] = useState("0");
  const [monthlyPayment, setMonthlyPayment] = useState("");
  const [dueDay, setDueDay] = useState("1");
  const [nextPaymentDate, setNextPaymentDate] = useState(
    computeNextDueDateForDay(1),
  );
  const [category, setCategory] = useState("Debt & Loans");
  const [autoPay, setAutoPay] = useState(true);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    if (loan) {
      setName(loan.name);
      setLender(loan.lender ?? "");
      setPrincipalAmount(String(loan.principal_amount));
      setCurrentBalance(String(loan.current_balance));
      setInterestRate(String(loan.interest_rate));
      setMonthlyPayment(String(loan.monthly_payment));
      setDueDay(String(loan.due_day));
      setNextPaymentDate(loan.next_payment_date);
      setCategory(loan.category || "Debt & Loans");
      setAutoPay(loan.auto_pay);
      setNotes(loan.notes ?? "");
    } else {
      setName("");
      setLender("");
      setPrincipalAmount("");
      setCurrentBalance("");
      setInterestRate("0");
      setMonthlyPayment("");
      setDueDay("1");
      setNextPaymentDate(computeNextDueDateForDay(1));
      setCategory("Debt & Loans");
      setAutoPay(true);
      setNotes("");
    }
  }, [open, loan]);

  const handleDueDayChange = (value: string) => {
    setDueDay(value);
    const parsed = Number.parseInt(value, 10);
    if (!isEditing && Number.isFinite(parsed) && parsed >= 1 && parsed <= 31) {
      setNextPaymentDate(computeNextDueDateForDay(parsed));
    }
  };

  const handlePrincipalBlur = () => {
    if (!isEditing && principalAmount && !currentBalance) {
      setCurrentBalance(principalAmount);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const payload = {
      name,
      lender,
      principal_amount: principalAmount,
      current_balance: currentBalance || principalAmount,
      interest_rate: interestRate || 0,
      monthly_payment: monthlyPayment,
      due_day: dueDay,
      next_payment_date: nextPaymentDate,
      auto_pay: autoPay,
      category,
      notes,
    };

    startTransition(async () => {
      const result = loan
        ? await updateLoanAction(loan.id, payload)
        : await createLoanAction(payload);

      if (!result.success) {
        setError(result.error ?? "Unable to save loan.");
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
      title={isEditing ? "Edit loan" : "Add loan"}
      description={
        isEditing
          ? "Update loan balance, interest rate, or auto-pay settings."
          : "Track a loan balance and optionally charge monthly payments automatically."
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="loan-name">Loan name</Label>
            <Input
              id="loan-name"
              type="text"
              placeholder="e.g. Car Loan, Student Loan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            {fieldErrors.name?.[0] ? (
              <p className="text-xs text-negative">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="loan-lender">
              Lender <span className="font-normal text-subtle">(optional)</span>
            </Label>
            <Input
              id="loan-lender"
              type="text"
              placeholder="e.g. Chase, BPI, Ally"
              value={lender}
              onChange={(e) => setLender(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="loan-principal">Original amount (PHP)</Label>
            <Input
              id="loan-principal"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder="15000.00"
              value={principalAmount}
              onChange={(e) => setPrincipalAmount(e.target.value)}
              onBlur={handlePrincipalBlur}
              className="tabular-nums"
              required
            />
            {fieldErrors.principal_amount?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.principal_amount[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="loan-balance">Remaining balance (PHP)</Label>
            <Input
              id="loan-balance"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              placeholder="12500.00"
              value={currentBalance}
              onChange={(e) => setCurrentBalance(e.target.value)}
              className="tabular-nums"
              required
            />
            {fieldErrors.current_balance?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.current_balance[0]}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="loan-payment">Monthly payment</Label>
            <Input
              id="loan-payment"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder="350.00"
              value={monthlyPayment}
              onChange={(e) => setMonthlyPayment(e.target.value)}
              className="tabular-nums"
              required
            />
            {fieldErrors.monthly_payment?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.monthly_payment[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="loan-apr">APR (%)</Label>
            <Input
              id="loan-apr"
              type="number"
              step="0.01"
              min="0"
              max="100"
              inputMode="decimal"
              placeholder="5.5"
              value={interestRate}
              onChange={(e) => setInterestRate(e.target.value)}
              className="tabular-nums"
            />
            {fieldErrors.interest_rate?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.interest_rate[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="loan-due-day">Due day</Label>
            <Input
              id="loan-due-day"
              type="number"
              min="1"
              max="31"
              step="1"
              value={dueDay}
              onChange={(e) => handleDueDayChange(e.target.value)}
              className="tabular-nums"
              required
            />
            {fieldErrors.due_day?.[0] ? (
              <p className="text-xs text-negative">{fieldErrors.due_day[0]}</p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="loan-next-date">Next payment date</Label>
            <Input
              id="loan-next-date"
              type="date"
              value={nextPaymentDate}
              onChange={(e) => setNextPaymentDate(e.target.value)}
              required
            />
            {fieldErrors.next_payment_date?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.next_payment_date[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="loan-category">Expense category</Label>
            <Select
              id="loan-category"
              value={
                (EXPENSE_CATEGORIES as readonly string[]).includes(category)
                  ? category
                  : "Debt & Loans"
              }
              onChange={(e) => setCategory(e.target.value)}
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-muted/50 px-3 py-2.5 text-xs">
          <input
            type="checkbox"
            checked={autoPay}
            onChange={(e) => setAutoPay(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-accent"
          />
          <span className="text-foreground">
            Auto-pay — automatically add an expense and reduce balance on each
            due date
          </span>
        </label>

        <div className="space-y-1.5">
          <Label htmlFor="loan-notes">
            Notes <span className="font-normal text-subtle">(optional)</span>
          </Label>
          <Textarea
            id="loan-notes"
            placeholder="Account number hint, term length, or payoff notes..."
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
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Add loan"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
