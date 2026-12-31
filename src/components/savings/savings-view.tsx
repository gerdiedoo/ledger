"use client";

import { useState, useTransition } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Minus,
  Pencil,
  Percent,
  PiggyBank,
  Plus,
  RefreshCw,
  Trash2,
  Zap,
} from "lucide-react";
import {
  deleteSavingsAccountAction,
  syncSavingsAction,
  toggleSavingsAutoSaveAction,
} from "@/app/actions/savings";
import { SavingsEntryModal } from "@/components/savings/savings-entry-modal";
import { SavingsFormModal } from "@/components/savings/savings-form-modal";
import { SetupMigrationBanner } from "@/components/shared/setup-migration-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import {
  getFrequencyLabel,
  getFrequencyShortLabel,
} from "@/lib/automation";
import {
  clampProgress,
  cn,
  formatCurrency,
  formatDisplayDate,
  formatPercent,
} from "@/lib/utils";
import type {
  SavingsAccount,
  SavingsEntry,
  SavingsEntryKind,
} from "@/types/database";

interface SavingsViewProps {
  accounts: SavingsAccount[];
  recentEntries: (SavingsEntry & { accountName: string })[];
  setupRequired: boolean;
  summary: {
    accountCount: number;
    autoSaveCount: number;
    totalSaved: number;
    totalTarget: number;
    targetProgress: number;
    monthlyAutoSave: number;
    estimatedAnnualInterest: number;
  };
  postedOnLoad: number;
}

export function SavingsView({
  accounts,
  recentEntries,
  setupRequired,
  summary,
  postedOnLoad,
}: SavingsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SavingsAccount | null>(
    null,
  );
  const [entryAccount, setEntryAccount] = useState<SavingsAccount | null>(null);
  const [entryKind, setEntryKind] = useState<SavingsEntryKind>("deposit");
  const [deletingAccount, setDeletingAccount] = useState<SavingsAccount | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(
    postedOnLoad > 0
      ? `Automatically posted ${postedOnLoad} due auto-save ${postedOnLoad === 1 ? "deposit" : "deposits"}.`
      : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isSyncing, startSync] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const [, startToggle] = useTransition();

  const handleSyncNow = () => {
    setError(null);
    setFeedback(null);
    startSync(async () => {
      const result = await syncSavingsAction();
      if (!result.success) {
        setError(result.error ?? "Could not sync auto-save deposits.");
        return;
      }
      const total = result.data?.savingsDepositsPosted ?? 0;
      setFeedback(
        total > 0
          ? `Posted ${total} auto-save ${total === 1 ? "deposit" : "deposits"}.`
          : "All auto-save schedules are up to date.",
      );
    });
  };

  const handleToggleAutoSave = (account: SavingsAccount) => {
    setError(null);
    setFeedback(null);
    setTogglingId(account.id);
    startToggle(async () => {
      const result = await toggleSavingsAutoSaveAction(
        account.id,
        !account.auto_save_enabled,
      );
      setTogglingId(null);
      if (!result.success) {
        setError(result.error ?? "Could not update auto-save setting.");
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingAccount) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteSavingsAccountAction(deletingAccount.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Failed to delete savings fund.");
        return;
      }
      setDeletingAccount(null);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Savings
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Manage savings funds, track targets, and automate deposits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSyncNow}
            disabled={isSyncing || setupRequired}
            className="h-9 px-3"
          >
            {isSyncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>Sync due</span>
          </Button>
          <Button
            variant="primary"
            disabled={setupRequired}
            onClick={() => {
              setEditingAccount(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>New fund</span>
          </Button>
        </div>
      </div>

      {setupRequired ? (
        <SetupMigrationBanner
          migrationFile="supabase/migrations/20270104000000_savings.sql"
          featureLabel="savings accounts and auto-save deposits"
        />
      ) : null}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Total saved</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <PiggyBank className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-positive">
              {formatCurrency(summary.totalSaved)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              Across {summary.accountCount}{" "}
              {summary.accountCount === 1 ? "fund" : "funds"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Monthly auto-save
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-soft text-accent">
                <Zap className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(summary.monthlyAutoSave)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              {summary.autoSaveCount} active auto-save{" "}
              {summary.autoSaveCount === 1 ? "rule" : "rules"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Target progress
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-muted text-muted">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {summary.totalTarget > 0
                ? formatPercent(summary.targetProgress, 0)
                : "—"}
            </p>
            <div className="mt-2 space-y-1.5">
              <ProgressBar
                value={summary.targetProgress}
                completed={
                  summary.totalTarget > 0 && summary.targetProgress >= 100
                }
              />
              <p className="text-xs tabular-nums text-subtle">
                {summary.totalTarget > 0
                  ? `Goal: ${formatCurrency(summary.totalTarget)}`
                  : "Set targets on funds"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Est. annual interest
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-muted text-muted">
                <Percent className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(summary.estimatedAnnualInterest)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              ≈ {formatCurrency(summary.estimatedAnnualInterest / 12)}/mo at
              current rates
            </p>
          </CardContent>
        </Card>
      </div>

      {feedback ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400"
        >
          {error}
        </div>
      ) : null}

      {/* Funds Grid */}
      {accounts.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-4 w-4" />}
          title="No savings funds yet"
          description="Create funds for your emergency savings, travel, Maya/SeaBank/GoTyme stashes, or Pag-IBIG MP2, and optionally automate deposits on payday."
          action={
            !setupRequired ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingAccount(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create savings fund</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {accounts.map((account) => {
            const hasTarget =
              account.target_amount !== null && account.target_amount > 0;
            const pct = hasTarget
              ? clampProgress(
                  account.current_balance,
                  account.target_amount as number,
                )
              : 0;
            const targetReached = hasTarget && pct >= 100;
            const isToggling = togglingId === account.id;
            const monthlyInterest =
              account.interest_rate > 0
                ? (account.current_balance * (account.interest_rate / 100)) / 12
                : 0;

            return (
              <Card key={account.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          targetReached
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-accent-soft text-accent",
                        )}
                      >
                        {targetReached ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <PiggyBank className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {account.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {account.auto_save_enabled ? (
                            <Badge variant="accent">Auto-save</Badge>
                          ) : null}
                          {account.institution ? (
                            <Badge variant="outline">
                              {account.institution}
                            </Badge>
                          ) : null}
                          {account.interest_rate > 0 ? (
                            <span className="text-[11px] tabular-nums text-subtle">
                              {account.interest_rate}% p.a.
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${account.name}`}
                        onClick={() => {
                          setEditingAccount(account);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${account.name}`}
                        onClick={() => {
                          setDeleteError(null);
                          setDeletingAccount(account);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-negative" />
                      </Button>
                    </div>
                  </div>

                  {/* Balance & Target */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="text-base font-semibold text-foreground">
                        {formatCurrency(account.current_balance)}
                        {hasTarget ? (
                          <span className="ml-1.5 text-xs font-normal text-subtle">
                            / {formatCurrency(account.target_amount as number)}
                          </span>
                        ) : null}
                      </span>
                      {hasTarget ? (
                        <span
                          className={cn(
                            "text-xs font-medium",
                            targetReached ? "text-positive" : "text-muted",
                          )}
                        >
                          {formatPercent(pct, 0)}
                        </span>
                      ) : null}
                    </div>
                    {hasTarget ? (
                      <ProgressBar
                        value={pct}
                        completed={targetReached}
                        className="h-2"
                      />
                    ) : null}
                  </div>

                  {/* Details */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    {account.auto_save_enabled &&
                    account.auto_save_frequency &&
                    account.next_auto_save_date ? (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CalendarClock className="h-3.5 w-3.5 text-subtle" />
                        {formatCurrency(account.auto_save_amount)}
                        {getFrequencyShortLabel(account.auto_save_frequency)} ·
                        Next {formatDisplayDate(account.next_auto_save_date)}
                      </span>
                    ) : account.auto_save_amount > 0 &&
                      account.auto_save_frequency ? (
                      <span className="text-subtle">
                        Auto-save paused ({getFrequencyLabel(account.auto_save_frequency)})
                      </span>
                    ) : (
                      <span className="text-subtle">Manual deposits</span>
                    )}

                    {monthlyInterest > 0 ? (
                      <span className="text-[11px] tabular-nums text-positive">
                        ≈ +{formatCurrency(monthlyInterest)}/mo
                      </span>
                    ) : null}
                  </div>

                  {account.notes ? (
                    <p className="mt-2 line-clamp-2 text-xs text-subtle">
                      {account.notes}
                    </p>
                  ) : null}

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="subtle"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => {
                          setEntryKind("deposit");
                          setEntryAccount(account);
                        }}
                      >
                        <Plus className="h-3 w-3" />
                        <span>Deposit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={account.current_balance <= 0}
                        onClick={() => {
                          setEntryKind("withdrawal");
                          setEntryAccount(account);
                        }}
                      >
                        <Minus className="h-3 w-3" />
                        <span>Withdraw</span>
                      </Button>
                    </div>

                    {account.auto_save_amount > 0 &&
                    account.auto_save_frequency ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={isToggling}
                        onClick={() => handleToggleAutoSave(account)}
                      >
                        {isToggling ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Zap
                            className={cn(
                              "h-3 w-3",
                              account.auto_save_enabled
                                ? "text-accent"
                                : "text-subtle",
                            )}
                          />
                        )}
                        <span>
                          {account.auto_save_enabled
                            ? "Auto-save on"
                            : "Enable auto-save"}
                        </span>
                      </Button>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Recent Savings Activity */}
      {recentEntries.length > 0 ? (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Recent savings activity</CardTitle>
            <p className="mt-0.5 text-xs text-muted">
              Latest deposits, withdrawals, and automatic transfers
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="divide-y divide-border">
              {recentEntries.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        entry.kind === "deposit"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-surface-muted text-muted",
                      )}
                    >
                      {entry.kind === "deposit" ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-medium text-foreground">
                          {entry.accountName}
                        </p>
                        {entry.is_auto ? (
                          <Badge
                            variant="accent"
                            className="px-1.5 py-0 text-[10px]"
                          >
                            Auto
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-subtle">
                        {entry.notes ? `${entry.notes} · ` : ""}
                        {formatDisplayDate(entry.occurred_on)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 text-sm font-medium tabular-nums",
                      entry.kind === "deposit"
                        ? "text-positive"
                        : "text-foreground",
                    )}
                  >
                    {entry.kind === "deposit" ? "+" : "-"}
                    {formatCurrency(entry.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <SavingsFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingAccount(null);
        }}
        account={editingAccount}
      />

      <SavingsEntryModal
        account={entryAccount}
        initialKind={entryKind}
        onClose={() => setEntryAccount(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingAccount)}
        onClose={() => setDeletingAccount(null)}
        onConfirm={handleConfirmDelete}
        title="Delete savings fund"
        description={
          deletingAccount
            ? `Remove "${deletingAccount.name}" and its deposit/withdrawal history? This action cannot be undone.`
            : ""
        }
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
