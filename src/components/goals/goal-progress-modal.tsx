"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { updateGoalProgressAction } from "@/app/actions/goals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { formatGoalValue } from "@/lib/utils";
import type { Goal } from "@/types/database";

interface GoalProgressModalProps {
  goal: Goal | null;
  onClose: () => void;
}

export function GoalProgressModal({ goal, onClose }: GoalProgressModalProps) {
  const [value, setValue] = useState("0");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (goal) {
      setValue(String(goal.current_value));
      setError(null);
    }
  }, [goal]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!goal) return;
    setError(null);

    startTransition(async () => {
      const result = await updateGoalProgressAction({
        id: goal.id,
        current_value: value,
      });

      if (!result.success) {
        setError(result.error ?? "Unable to update progress.");
        return;
      }

      onClose();
    });
  };

  return (
    <Modal
      open={Boolean(goal)}
      onClose={onClose}
      title="Update progress"
      description={
        goal
          ? `${goal.title} · Target: ${formatGoalValue(goal.target_value, goal.unit)}`
          : undefined
      }
      maxWidthClass="sm:max-w-sm"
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

        <div className="space-y-1.5">
          <Label htmlFor="goal-progress-value">
            Current value ({goal?.unit ?? "units"})
          </Label>
          <Input
            id="goal-progress-value"
            type="number"
            step="any"
            min="0"
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="tabular-nums"
            required
          />
          {goal ? (
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setValue(String(goal.target_value))}
                className="cursor-pointer text-xs font-medium text-accent hover:underline"
              >
                Mark complete ({formatGoalValue(goal.target_value, goal.unit)})
              </button>
            </div>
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
                <span>Updating...</span>
              </>
            ) : (
              "Save progress"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
