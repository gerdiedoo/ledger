"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import {
  createSavingsAccountAction,
  updateSavingsAccountAction,
} from "@/app/actions/savings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RECURRING_FREQUENCIES } from "@/lib/constants";
import { getTodayISO } from "@/lib/utils";
import type { RecurringFrequency, SavingsAccount } from "@/types/database";

interface SavingsFormModalProps {
  open: boolean;
  onClose: () => void;
  account?: SavingsAccount | null;
}

export function SavingsFormModal({
  open,
  onClose,
  account = null,
}: SavingsFormModalProps) {
  const isEditing = Boolean(account);
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [currentBalance, setCurrentBalance] = useState("0");
  const [targetAmount, setTargetAmount] = useState("");
  const [interestRate, setInterestRate] = useState("0");
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(false);
  const [autoSaveAmount, setAutoSaveAmount] = useState("");
  const [autoSaveFrequency, setAutoSaveFrequency] =
    useState<RecurringFrequency>("semimonthly");
  const [nextAutoSaveDate, setNextAutoSaveDate] = useState(getTodayISO());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    if (account) {
      setName(account.name);
      setInstitution(account.institution ?? "");
      setCurrentBalance(String(account.current_balance));
      setTargetAmount(
        account.target_amount !== null ? String(account.target_amount) : "",
      );
      setInterestRate(String(account.interest_rate));
      setAutoSaveEnabled(account.auto_save_enabled);
      setAutoSaveAmount(
        account.auto_save_amount > 0 ? String(account.auto_save_amount) : "",
      );
      setAutoSaveFrequency(account.auto_save_frequency ?? "monthly");
      setNextAutoSaveDate(account.next_auto_save_date ?? getTodayISO());
      setNotes(account.notes ?? "");
    } else {
      setName("");
      setInstitution("");
      setCurrentBalance("0");
      setTargetAmount("");
      setInterestRate("0");
      setAutoSaveEnabled(false);
      setAutoSaveAmount("");
      setAutoSaveFrequency("semimonthly");
      setNextAutoSaveDate(getTodayISO());
      setNotes("");
    }
  }, [open, account]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const payload = {
      name,
      institution,
      current_balance: currentBalance || 0,
      target_amount: targetAmount,
      interest_rate: interestRate || 0,
      auto_save_enabled: autoSaveEnabled,
      auto_save_amount: autoSaveEnabled ? autoSaveAmount || 0 : 0,
      auto_save_frequency: autoSaveFrequency,
      next_auto_save_date: autoSaveEnabled ? nextAutoSaveDate : null,
      notes,
    };

    startTransition(async () => {
      const result = account
        ? await updateSavingsAccountAction(account.id, payload)
        : await createSavingsAccountAction(payload);

      if (!result.success) {
        setError(result.error ?? "Unable to save savings fund.");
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
      title={isEditing ? "Edit savings fund" : "New savings fund"}
      description={
        isEditing
          ? "Update your balance, target, interest rate, or auto-save rule."
          : "Track emergency funds, travel savings, digital banks, or MP2 with optional auto-save."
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
            <Label htmlFor="sav-name">Fund name</Label>
            <Input
              id="sav-name"
              type="text"
              placeholder="e.g. Emergency Fund, Travel Fund"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            {fieldErrors.name?.[0] ? (
              <p className="text-xs text-negative">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sav-institution">
              Bank / App{" "}
              <span className="font-normal text-subtle">(optional)</span>
            </Label>
            <Input
              id="sav-institution"
              type="text"
              placeholder="e.g. Maya, SeaBank, BPI, MP2"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="sav-balance">Current balance (PHP)</Label>
            <Input
              id="sav-balance"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              placeholder="0.00"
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

          <div className="space-y-1.5">
            <Label htmlFor="sav-target">
              Target <span className="font-normal text-subtle">(optional)</span>
            </Label>
            <Input
              id="sav-target"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              placeholder="100000"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="tabular-nums"
            />
            {fieldErrors.target_amount?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.target_amount[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sav-rate">Interest (p.a. %)</Label>
            <Input
              id="sav-rate"
              type="number"
              step="0.01"
              min="0"
              max="100"
              inputMode="decimal"
              placeholder="4.0"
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
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-surface-muted/50 px-3 py-2.5 text-xs">
          <input
            type="checkbox"
            checked={autoSaveEnabled}
            onChange={(e) => setAutoSaveEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-accent"
          />
          <span className="text-foreground">
            Auto-save — automatically deposit into this fund on a schedule
          </span>
        </label>

        {autoSaveEnabled ? (
          <div className="space-y-3 rounded-lg border border-border bg-surface-muted/40 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="sav-auto-amount">Amount (PHP)</Label>
                <Input
                  id="sav-auto-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  placeholder="2500.00"
                  value={autoSaveAmount}
                  onChange={(e) => setAutoSaveAmount(e.target.value)}
                  className="tabular-nums"
                  required={autoSaveEnabled}
                />
                {fieldErrors.auto_save_amount?.[0] ? (
                  <p className="text-xs text-negative">
                    {fieldErrors.auto_save_amount[0]}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sav-auto-freq">Frequency</Label>
                <Select
                  id="sav-auto-freq"
                  value={autoSaveFrequency}
                  onChange={(e) =>
                    setAutoSaveFrequency(e.target.value as RecurringFrequency)
                  }
                >
                  {RECURRING_FREQUENCIES.map((freq) => (
                    <option key={freq.value} value={freq.value}>
                      {freq.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sav-auto-date">Next deposit</Label>
                <Input
                  id="sav-auto-date"
                  type="date"
                  value={nextAutoSaveDate}
                  onChange={(e) => setNextAutoSaveDate(e.target.value)}
                  required={autoSaveEnabled}
                />
                {fieldErrors.next_auto_save_date?.[0] ? (
                  <p className="text-xs text-negative">
                    {fieldErrors.next_auto_save_date[0]}
                  </p>
                ) : null}
              </div>
            </div>
            {autoSaveFrequency === "semimonthly" ? (
              <p className="text-[11px] text-muted">
                Starting on the 15th or 30th deposits every 15th and 30th (or
                month-end in February).
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="sav-notes">
            Notes <span className="font-normal text-subtle">(optional)</span>
          </Label>
          <Textarea
            id="sav-notes"
            placeholder="Purpose, maturity date, or transfer reminder..."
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
              "Create fund"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
