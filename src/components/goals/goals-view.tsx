"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Flag,
  Loader2,
  Pencil,
  Plus,
  SlidersHorizontal,
  Target,
  Trash2,
  Wallet,
} from "lucide-react";
import { deleteGoalAction, incrementGoalAction } from "@/app/actions/goals";
import { GoalFormModal } from "@/components/goals/goal-form-modal";
import { GoalProgressModal } from "@/components/goals/goal-progress-modal";
import { MonthPicker, YearPicker } from "@/components/shared/period-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import {
  clampProgress,
  cn,
  formatGoalValue,
  formatMonthLabel,
  formatPercent,
  getQuickIncrementSteps,
} from "@/lib/utils";
import type { Goal, GoalPeriod, GoalSummary } from "@/types/database";

interface GoalsViewProps {
  activePeriod: GoalPeriod;
  yearMonth: string;
  year: number;
  monthlyGoals: Goal[];
  yearlyGoals: Goal[];
  monthlySummary: GoalSummary;
  yearlySummary: GoalSummary;
}

export function GoalsView({
  activePeriod,
  yearMonth,
  year,
  monthlyGoals,
  yearlyGoals,
  monthlySummary,
  yearlySummary,
}: GoalsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [progressGoal, setProgressGoal] = useState<Goal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingGoalKey, setPendingGoalKey] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [, startIncrement] = useTransition();

  const goals = activePeriod === "monthly" ? monthlyGoals : yearlyGoals;
  const summary = activePeriod === "monthly" ? monthlySummary : yearlySummary;
  const targetPeriod =
    activePeriod === "monthly" ? yearMonth : String(year);

  const switchTab = (nextPeriod: GoalPeriod) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", nextPeriod);
    router.push(`/goals?${params.toString()}`);
  };

  const handleQuickIncrement = (goal: Goal, delta: number) => {
    const key = `${goal.id}:${delta}`;
    setPendingGoalKey(key);
    setActionError(null);
    startIncrement(async () => {
      const result = await incrementGoalAction({ id: goal.id, delta });
      setPendingGoalKey(null);
      if (!result.success) {
        setActionError(result.error ?? "Unable to update progress.");
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingGoal) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteGoalAction(deletingGoal.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Failed to delete goal.");
        return;
      }
      setDeletingGoal(null);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Goals
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            {activePeriod === "monthly"
              ? `Monthly targets for ${formatMonthLabel(yearMonth)}`
              : `Yearly targets for ${year}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activePeriod === "monthly" ? (
            <MonthPicker value={yearMonth} />
          ) : (
            <YearPicker value={year} />
          )}
          <Button
            variant="primary"
            onClick={() => {
              setEditingGoal(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>New goal</span>
          </Button>
        </div>
      </div>

      {/* Tabs + Compact Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Goal timeframe"
          className="inline-flex w-full rounded-lg border border-border bg-surface-muted p-1 sm:w-auto"
        >
          {(
            [
              { id: "monthly", label: "Monthly", count: monthlyGoals.length },
              { id: "yearly", label: "Yearly", count: yearlyGoals.length },
            ] as const
          ).map((tab) => {
            const active = activePeriod === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => switchTab(tab.id)}
                className={cn(
                  "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-medium transition-colors sm:flex-initial",
                  active
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted hover:text-foreground",
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                    active
                      ? "bg-accent-soft text-accent"
                      : "bg-surface text-subtle",
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-muted">
          <span>
            Completed:{" "}
            <strong className="font-medium text-foreground">
              {summary.completed}/{summary.total}
            </strong>
          </span>
          <span>
            Avg progress:{" "}
            <strong className="font-medium text-foreground">
              {formatPercent(summary.averageProgress, 0)}
            </strong>
          </span>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400"
        >
          {actionError}
        </div>
      ) : null}

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <EmptyState
          icon={<Target className="h-4 w-4" />}
          title={`No ${activePeriod} goals yet`}
          description={
            activePeriod === "monthly"
              ? `Add a financial target or personal milestone for ${formatMonthLabel(yearMonth)}.`
              : `Define the financial targets or milestones you want to hit in ${year}.`
          }
          action={
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingGoal(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create {activePeriod} goal</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((goal) => {
            const pct = clampProgress(goal.current_value, goal.target_value);
            const completed =
              Boolean(goal.completed_at) ||
              goal.current_value >= goal.target_value;
            const steps = getQuickIncrementSteps(goal.kind, goal.target_value);

            return (
              <Card key={goal.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col p-5">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          completed
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-accent-soft text-accent",
                        )}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : goal.kind === "financial" ? (
                          <Wallet className="h-4 w-4" />
                        ) : (
                          <Flag className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {goal.title}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={completed ? "positive" : "outline"}
                            className="capitalize"
                          >
                            {completed ? "Completed" : goal.kind}
                          </Badge>
                          <span className="text-[11px] tabular-nums text-subtle">
                            {goal.period === "monthly"
                              ? formatMonthLabel(goal.target_period, true)
                              : goal.target_period}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${goal.title}`}
                        onClick={() => {
                          setEditingGoal(goal);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${goal.title}`}
                        onClick={() => {
                          setDeleteError(null);
                          setDeletingGoal(goal);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-negative" />
                      </Button>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="text-base font-semibold text-foreground">
                        {formatGoalValue(goal.current_value, goal.unit)}
                        <span className="ml-1.5 text-xs font-normal text-subtle">
                          / {formatGoalValue(goal.target_value, goal.unit)}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "text-xs font-medium",
                          completed ? "text-positive" : "text-muted",
                        )}
                      >
                        {formatPercent(pct, 0)}
                      </span>
                    </div>
                    <ProgressBar value={pct} completed={completed} className="h-2" />
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {steps.map((step) => {
                        const key = `${goal.id}:${step}`;
                        const busy = pendingGoalKey === key;
                        return (
                          <Button
                            key={step}
                            variant="subtle"
                            size="sm"
                            disabled={pendingGoalKey !== null}
                            onClick={() => handleQuickIncrement(goal, step)}
                            className="h-7 px-2 text-xs tabular-nums"
                          >
                            {busy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Plus className="h-3 w-3" />
                            )}
                            <span>{step}</span>
                          </Button>
                        );
                      })}
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setProgressGoal(goal)}
                      className="h-7 px-2 text-xs"
                    >
                      <SlidersHorizontal className="h-3 w-3" />
                      <span>Set value</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <GoalFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingGoal(null);
        }}
        goal={editingGoal}
        defaultPeriod={activePeriod}
        defaultTargetPeriod={targetPeriod}
      />

      <GoalProgressModal
        goal={progressGoal}
        onClose={() => setProgressGoal(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleConfirmDelete}
        title="Delete goal"
        description={
          deletingGoal
            ? `Remove "${deletingGoal.title}" and its progress history? This action cannot be undone.`
            : ""
        }
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
