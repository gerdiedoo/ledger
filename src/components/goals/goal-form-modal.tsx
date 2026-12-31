"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { createGoalAction, updateGoalAction } from "@/app/actions/goals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import {
  SUGGESTED_FINANCIAL_UNITS,
  SUGGESTED_MILESTONE_UNITS,
} from "@/lib/constants";
import { cn, getCurrentYear, getCurrentYearMonth } from "@/lib/utils";
import type { Goal, GoalKind, GoalPeriod } from "@/types/database";

interface GoalFormModalProps {
  open: boolean;
  onClose: () => void;
  goal?: Goal | null;
  defaultPeriod?: GoalPeriod;
  defaultTargetPeriod?: string;
}

export function GoalFormModal({
  open,
  onClose,
  goal = null,
  defaultPeriod = "monthly",
  defaultTargetPeriod,
}: GoalFormModalProps) {
  const isEditing = Boolean(goal);
  const [isPending, startTransition] = useTransition();
  const [period, setPeriod] = useState<GoalPeriod>(defaultPeriod);
  const [kind, setKind] = useState<GoalKind>("financial");
  const [title, setTitle] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [currentValue, setCurrentValue] = useState("0");
  const [unit, setUnit] = useState("PHP");
  const [targetPeriod, setTargetPeriod] = useState(getCurrentYearMonth());
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    if (goal) {
      setPeriod(goal.period);
      setKind(goal.kind);
      setTitle(goal.title);
      setTargetValue(String(goal.target_value));
      setCurrentValue(String(goal.current_value));
      setUnit(goal.unit);
      setTargetPeriod(goal.target_period);
    } else {
      const nextPeriod = defaultPeriod;
      setPeriod(nextPeriod);
      setKind("financial");
      setTitle("");
      setTargetValue("");
      setCurrentValue("0");
      setUnit("PHP");
      if (defaultTargetPeriod) {
        setTargetPeriod(defaultTargetPeriod);
      } else {
        setTargetPeriod(
          nextPeriod === "monthly"
            ? getCurrentYearMonth()
            : String(getCurrentYear()),
        );
      }
    }
  }, [open, goal, defaultPeriod, defaultTargetPeriod]);

  const handlePeriodChange = (nextPeriod: GoalPeriod) => {
    setPeriod(nextPeriod);
    if (nextPeriod === "monthly") {
      if (!/^\d{4}-\d{2}$/.test(targetPeriod)) {
        const yearPrefix = /^\d{4}$/.test(targetPeriod)
          ? targetPeriod
          : String(getCurrentYear());
        const monthPart = getCurrentYearMonth().slice(5, 7);
        setTargetPeriod(`${yearPrefix}-${monthPart}`);
      }
    } else {
      setTargetPeriod(targetPeriod.slice(0, 4) || String(getCurrentYear()));
    }
  };

  const handleKindChange = (nextKind: GoalKind) => {
    setKind(nextKind);
    if (nextKind === "financial" && !SUGGESTED_FINANCIAL_UNITS.includes(unit as (typeof SUGGESTED_FINANCIAL_UNITS)[number])) {
      setUnit("PHP");
    } else if (nextKind === "milestone" && SUGGESTED_FINANCIAL_UNITS.includes(unit as (typeof SUGGESTED_FINANCIAL_UNITS)[number])) {
      setUnit("books");
    }
  };

  const suggestedUnits =
    kind === "financial" ? SUGGESTED_FINANCIAL_UNITS : SUGGESTED_MILESTONE_UNITS;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});

    const payload = {
      period,
      kind,
      title,
      target_value: targetValue,
      current_value: currentValue,
      unit,
      target_period: targetPeriod,
    };

    startTransition(async () => {
      const result = goal
        ? await updateGoalAction(goal.id, payload)
        : await createGoalAction(payload);

      if (!result.success) {
        setError(result.error ?? "Unable to save goal.");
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
      title={isEditing ? "Edit goal" : "Create goal"}
      description={
        isEditing
          ? "Adjust target, unit, or timeframe."
          : "Set a measurable monthly or yearly target."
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Timeframe</Label>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-muted p-1">
              {(["monthly", "yearly"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handlePeriodChange(option)}
                  className={cn(
                    "h-7 cursor-pointer rounded-md text-xs font-medium capitalize transition-colors",
                    period === option
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Type</Label>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-surface-muted p-1">
              {(["financial", "milestone"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleKindChange(option)}
                  className={cn(
                    "h-7 cursor-pointer rounded-md text-xs font-medium capitalize transition-colors",
                    kind === option
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="goal-title">Title</Label>
          <Input
            id="goal-title"
            type="text"
            placeholder={
              kind === "financial"
                ? "e.g. Build emergency fund"
                : "e.g. Read 12 non-fiction books"
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          {fieldErrors.title?.[0] ? (
            <p className="text-xs text-negative">{fieldErrors.title[0]}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="goal-target">Target</Label>
            <Input
              id="goal-target"
              type="number"
              step="any"
              min="0.01"
              inputMode="decimal"
              placeholder={kind === "financial" ? "2000" : "12"}
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              className="tabular-nums"
              required
            />
            {fieldErrors.target_value?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.target_value[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-current">Current progress</Label>
            <Input
              id="goal-current"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              placeholder="0"
              value={currentValue}
              onChange={(e) => setCurrentValue(e.target.value)}
              className="tabular-nums"
            />
            {fieldErrors.current_value?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.current_value[0]}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="goal-unit">Unit</Label>
            <Input
              id="goal-unit"
              type="text"
              placeholder={kind === "financial" ? "PHP" : "books"}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              required
            />
            <div className="flex flex-wrap gap-1 pt-0.5">
              {suggestedUnits.slice(0, 4).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUnit(preset)}
                  className={cn(
                    "cursor-pointer rounded border px-1.5 py-0.5 text-[11px] transition-colors",
                    unit === preset
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface text-muted hover:text-foreground",
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>
            {fieldErrors.unit?.[0] ? (
              <p className="text-xs text-negative">{fieldErrors.unit[0]}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal-period">
              {period === "monthly" ? "Target month" : "Target year"}
            </Label>
            {period === "monthly" ? (
              <Input
                id="goal-period"
                type="month"
                value={targetPeriod}
                onChange={(e) => setTargetPeriod(e.target.value)}
                required
              />
            ) : (
              <Input
                id="goal-period"
                type="number"
                min="2000"
                max="2100"
                step="1"
                value={targetPeriod}
                onChange={(e) => setTargetPeriod(e.target.value)}
                className="tabular-nums"
                required
              />
            )}
            {fieldErrors.target_period?.[0] ? (
              <p className="text-xs text-negative">
                {fieldErrors.target_period[0]}
              </p>
            ) : null}
          </div>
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
              "Create goal"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
