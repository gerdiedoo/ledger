"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Repeat,
  Target,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { deleteTransactionAction } from "@/app/actions/transactions";
import { GoalFormModal } from "@/components/goals/goal-form-modal";
import { MonthPicker } from "@/components/shared/period-picker";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import {
  clampProgress,
  cn,
  formatCurrency,
  formatDisplayDate,
  formatGoalValue,
  formatMonthLabel,
  formatPercent,
  getTodayISO,
} from "@/lib/utils";
import type {
  Goal,
  GoalSummary,
  Transaction,
  UpcomingItem,
} from "@/types/database";

interface DashboardViewProps {
  yearMonth: string;
  income: number;
  expenses: number;
  netBalance: number;
  savingsRate: number;
  transactionCount: number;
  recentTransactions: Transaction[];
  monthlyGoals: Goal[];
  yearlyGoals: Goal[];
  goalSummary: GoalSummary;
  upcomingItems: UpcomingItem[];
  savingsSummary: {
    totalSaved: number;
    savingsTargetTotal: number;
    accountCount: number;
    accounts: {
      id: string;
      name: string;
      institution: string | null;
      current_balance: number;
      target_amount: number | null;
    }[];
  };
}

export function DashboardView({
  yearMonth,
  income,
  expenses,
  netBalance,
  savingsRate,
  transactionCount,
  recentTransactions,
  monthlyGoals,
  yearlyGoals,
  goalSummary,
  upcomingItems,
  savingsSummary,
}: DashboardViewProps) {
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [isDeleting, startDelete] = useTransition();

  const defaultTxDate = getTodayISO().startsWith(yearMonth)
    ? getTodayISO()
    : `${yearMonth}-01`;

  const previewGoals = [...monthlyGoals, ...yearlyGoals].slice(0, 5);

  const handleConfirmDelete = () => {
    if (!deletingTx) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteTransactionAction(deletingTx.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Failed to delete transaction.");
        return;
      }
      setDeletingTx(null);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Dashboard
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Overview for {formatMonthLabel(yearMonth)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MonthPicker value={yearMonth} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setGoalModalOpen(true)}
            className="h-9 px-3"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Goal</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingTx(null);
              setTxModalOpen(true);
            }}
            className="h-9 px-3"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Transaction</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Income</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ArrowDownLeft className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(income)}
            </p>
            <p className="mt-1 text-xs text-subtle">
              {transactionCount === 0
                ? "No entries this month"
                : `${formatMonthLabel(yearMonth, true)} inflow`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Expenses</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-red-500/10 text-red-600 dark:text-red-400">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(expenses)}
            </p>
            <p className="mt-1 text-xs text-subtle">
              {transactionCount === 0
                ? "No entries this month"
                : `${formatMonthLabel(yearMonth, true)} outflow`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Net balance</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-soft text-accent">
                <Wallet className="h-3.5 w-3.5" />
              </span>
            </div>
            <p
              className={cn(
                "mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums",
                netBalance > 0
                  ? "text-positive"
                  : netBalance < 0
                    ? "text-negative"
                    : "text-foreground",
              )}
            >
              {formatCurrency(netBalance, "PHP", { signed: netBalance !== 0 })}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs tabular-nums text-subtle">
              <TrendingUp className="h-3 w-3" />
              {income > 0
                ? `${formatPercent(savingsRate, 1)} savings rate`
                : "Add income to track rate"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Goal completion
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-muted text-muted">
                <Target className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatPercent(goalSummary.completionRate, 0)}
            </p>
            <div className="mt-2 space-y-1.5">
              <ProgressBar
                value={goalSummary.averageProgress}
                completed={
                  goalSummary.total > 0 &&
                  goalSummary.completed === goalSummary.total
                }
              />
              <p className="text-xs tabular-nums text-subtle">
                {goalSummary.total === 0
                  ? "No active goals"
                  : `${goalSummary.completed} of ${goalSummary.total} completed`}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Transactions */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between pb-4">
            <div className="min-w-0">
              <CardTitle>Recent transactions</CardTitle>
              <p className="mt-0.5 text-xs text-muted">
                Latest entries in {formatMonthLabel(yearMonth)}
              </p>
            </div>
            <Link
              href={`/transactions?month=${yearMonth}`}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>

          <CardContent className="pt-0">
            {recentTransactions.length === 0 ? (
              <EmptyState
                icon={<Wallet className="h-4 w-4" />}
                title="No transactions yet"
                description={`Start tracking ${formatMonthLabel(yearMonth)} by adding your first income or expense.`}
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setEditingTx(null);
                      setTxModalOpen(true);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add transaction</span>
                  </Button>
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {recentTransactions.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          tx.type === "income"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-surface-muted text-muted",
                        )}
                      >
                        {tx.type === "income" ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-foreground">
                            {tx.description}
                          </p>
                          {tx.is_auto ? (
                            <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                              Auto
                            </Badge>
                          ) : null}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-subtle">
                          <span className="truncate">{tx.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">
                            {formatDisplayDate(tx.occurred_on)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "text-sm font-medium tabular-nums",
                          tx.type === "income"
                            ? "text-positive"
                            : "text-foreground",
                        )}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </span>
                      <div className="hidden items-center gap-0.5 sm:flex">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${tx.description}`}
                          onClick={() => {
                            setEditingTx(tx);
                            setTxModalOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${tx.description}`}
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingTx(tx);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-negative" />
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Active Goals Snapshot */}
        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between pb-4">
            <div className="min-w-0">
              <CardTitle>Active goals</CardTitle>
              <p className="mt-0.5 text-xs text-muted">
                {formatMonthLabel(yearMonth, true)} &amp;{" "}
                {yearMonth.slice(0, 4)} targets
              </p>
            </div>
            <Link
              href={`/goals?month=${yearMonth}&year=${yearMonth.slice(0, 4)}`}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:underline"
            >
              <span>Manage</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>

          <CardContent className="pt-0">
            {previewGoals.length === 0 ? (
              <EmptyState
                icon={<Target className="h-4 w-4" />}
                title="No goals set"
                description="Create a monthly savings target or a yearly milestone to measure progress."
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setGoalModalOpen(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create goal</span>
                  </Button>
                }
              />
            ) : (
              <div className="space-y-4">
                {previewGoals.map((goal) => {
                  const pct = clampProgress(
                    goal.current_value,
                    goal.target_value,
                  );
                  const completed =
                    Boolean(goal.completed_at) ||
                    goal.current_value >= goal.target_value;
                  return (
                    <div key={goal.id} className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {completed ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                            ) : null}
                            <p className="truncate text-sm font-medium text-foreground">
                              {goal.title}
                            </p>
                          </div>
                          <p className="mt-0.5 text-xs tabular-nums text-subtle">
                            {formatGoalValue(goal.current_value, goal.unit)} of{" "}
                            {formatGoalValue(goal.target_value, goal.unit)}
                          </p>
                        </div>
                        <Badge
                          variant={completed ? "positive" : "outline"}
                          className="capitalize"
                        >
                          {goal.period}
                        </Badge>
                      </div>
                      <ProgressBar value={pct} completed={completed} />
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Recurring & Loan Payments */}
      <Card>
        <CardHeader className="flex-row items-center justify-between pb-4">
          <div className="min-w-0">
            <CardTitle>Upcoming auto-charges &amp; loans</CardTitle>
            <p className="mt-0.5 text-xs text-muted">
              Next scheduled subscriptions, repeating income, and loan payments
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-xs font-medium">
            <Link
              href="/recurring?tab=income"
              className="inline-flex items-center gap-1 text-accent hover:underline"
            >
              <span>Income</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              href="/recurring"
              className="inline-flex items-center gap-1 text-accent hover:underline"
            >
              <span>Recurring</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              href="/loans"
              className="inline-flex items-center gap-1 text-accent hover:underline"
            >
              <span>Loans</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {upcomingItems.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-dashed border-border bg-surface-muted/40 px-4 py-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="h-4 w-4 shrink-0 text-subtle" />
                <p className="text-xs text-muted">
                  No upcoming schedules yet. Automate income sources, gym
                  memberships, bills, or monthly loan payments.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/recurring?tab=income">
                  <Button variant="secondary" size="sm" className="h-7 px-2.5 text-xs">
                    <ArrowDownLeft className="h-3 w-3" />
                    <span>Income</span>
                  </Button>
                </Link>
                <Link href="/recurring">
                  <Button variant="secondary" size="sm" className="h-7 px-2.5 text-xs">
                    <Repeat className="h-3 w-3" />
                    <span>Charges</span>
                  </Button>
                </Link>
                <Link href="/loans">
                  <Button variant="secondary" size="sm" className="h-7 px-2.5 text-xs">
                    <Landmark className="h-3 w-3" />
                    <span>Loans</span>
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {upcomingItems.map((item) => (
                <li
                  key={`${item.kind}:${item.id}`}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        item.kind === "loan"
                          ? "bg-surface-muted text-muted"
                          : item.type === "income"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-accent-soft text-accent",
                      )}
                    >
                      {item.kind === "loan" ? (
                        <Landmark className="h-4 w-4" />
                      ) : (
                        <Repeat className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.title}
                        </p>
                        {item.autoPay ? (
                          <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                            Auto
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-subtle">
                        {item.subtitle} · Due {formatDisplayDate(item.dueDate)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 text-sm font-medium tabular-nums",
                      item.type === "income"
                        ? "text-positive"
                        : "text-foreground",
                    )}
                  >
                    {item.type === "income" ? "+" : "-"}
                    {formatCurrency(item.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Savings Snapshot */}
      <Card>
        <CardHeader className="flex-row items-center justify-between pb-4">
          <div className="min-w-0">
            <CardTitle>Savings</CardTitle>
            <p className="mt-0.5 text-xs text-muted">
              {savingsSummary.accountCount > 0
                ? `${formatCurrency(savingsSummary.totalSaved)} saved across ${savingsSummary.accountCount} ${savingsSummary.accountCount === 1 ? "fund" : "funds"}`
                : "Track emergency funds, travel stashes, and auto-save accounts"}
            </p>
          </div>
          <Link
            href="/savings"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <span>Manage</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </CardHeader>

        <CardContent className="pt-0">
          {savingsSummary.accounts.length === 0 ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-dashed border-border bg-surface-muted/40 px-4 py-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <PiggyBank className="h-4 w-4 shrink-0 text-subtle" />
                <p className="text-xs text-muted">
                  No savings funds yet. Add an emergency fund, digital bank
                  stash, or MP2 account with optional auto-save.
                </p>
              </div>
              <Link href="/savings">
                <Button variant="secondary" size="sm" className="h-7 px-2.5 text-xs">
                  <Plus className="h-3 w-3" />
                  <span>Add fund</span>
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {savingsSummary.accounts.map((acc) => {
                const hasTarget = acc.target_amount !== null && acc.target_amount > 0;
                const pct = hasTarget
                  ? clampProgress(acc.current_balance, acc.target_amount as number)
                  : 0;
                return (
                  <Link
                    key={acc.id}
                    href="/savings"
                    className="block space-y-2 rounded-lg border border-border bg-surface-muted/30 p-3.5 transition-colors hover:bg-surface-muted/70"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {acc.name}
                      </p>
                      {acc.institution ? (
                        <Badge variant="outline" className="shrink-0 text-[10px]">
                          {acc.institution}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-base font-semibold tabular-nums text-positive">
                      {formatCurrency(acc.current_balance)}
                    </p>
                    {hasTarget ? (
                      <div className="space-y-1">
                        <ProgressBar value={pct} completed={pct >= 100} />
                        <p className="text-[11px] tabular-nums text-subtle">
                          {formatPercent(pct, 0)} of{" "}
                          {formatCurrency(acc.target_amount as number)}
                        </p>
                      </div>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      <TransactionFormModal
        open={txModalOpen}
        onClose={() => {
          setTxModalOpen(false);
          setEditingTx(null);
        }}
        transaction={editingTx}
        defaultDate={defaultTxDate}
      />

      <GoalFormModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        defaultPeriod="monthly"
        defaultTargetPeriod={yearMonth}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={handleConfirmDelete}
        title="Delete transaction"
        description={
          deletingTx
            ? `Remove "${deletingTx.description}" (${formatCurrency(deletingTx.amount)})? This action cannot be undone.`
            : ""
        }
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
