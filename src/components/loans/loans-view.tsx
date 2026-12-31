"use client";

import { useState, useTransition } from "react";
import {
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Zap,
} from "lucide-react";
import {
  deleteLoanAction,
  toggleLoanAutoPayAction,
} from "@/app/actions/loans";
import { syncAutomationsAction } from "@/app/actions/recurring";
import { LoanFormModal } from "@/components/loans/loan-form-modal";
import { LoanPaymentModal } from "@/components/loans/loan-payment-modal";
import { SetupMigrationBanner } from "@/components/shared/setup-migration-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import {
  estimateLoanPayoffMonths,
  formatOrdinalDay,
} from "@/lib/automation";
import {
  clampProgress,
  cn,
  formatCurrency,
  formatDisplayDate,
  formatPercent,
} from "@/lib/utils";
import type { Loan } from "@/types/database";

interface LoansViewProps {
  loans: Loan[];
  setupRequired: boolean;
  summary: {
    activeCount: number;
    autoPayCount: number;
    totalPrincipal: number;
    totalBalance: number;
    totalPaid: number;
    monthlyCommitment: number;
    paidOffProgress: number;
  };
  postedOnLoad: number;
}

export function LoansView({
  loans,
  setupRequired,
  summary,
  postedOnLoad,
}: LoansViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [payingLoan, setPayingLoan] = useState<Loan | null>(null);
  const [deletingLoan, setDeletingLoan] = useState<Loan | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(
    postedOnLoad > 0
      ? `Automatically posted ${postedOnLoad} due loan ${postedOnLoad === 1 ? "payment" : "payments"}.`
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
      const result = await syncAutomationsAction();
      if (!result.success) {
        setError(result.error ?? "Could not sync due payments.");
        return;
      }
      const total = result.data?.loanPaymentsPosted ?? 0;
      setFeedback(
        total > 0
          ? `Posted ${total} auto-pay loan ${total === 1 ? "payment" : "payments"}.`
          : "All loan schedules are up to date.",
      );
    });
  };

  const handleToggleAutoPay = (loan: Loan) => {
    setError(null);
    setFeedback(null);
    setTogglingId(loan.id);
    startToggle(async () => {
      const result = await toggleLoanAutoPayAction(loan.id, !loan.auto_pay);
      setTogglingId(null);
      if (!result.success) {
        setError(result.error ?? "Could not update auto-pay setting.");
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingLoan) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteLoanAction(deletingLoan.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Failed to delete loan.");
        return;
      }
      setDeletingLoan(null);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Loans
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Track balances, payoff progress, and automatic monthly payments.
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
              setEditingLoan(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>Add loan</span>
          </Button>
        </div>
      </div>

      {setupRequired ? <SetupMigrationBanner /> : null}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Remaining balance
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-red-500/10 text-red-600 dark:text-red-400">
                <Landmark className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(summary.totalBalance)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              of {formatCurrency(summary.totalPrincipal)} total borrowed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Monthly payments
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-surface-muted text-muted">
                <CreditCard className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(summary.monthlyCommitment)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              Across {summary.activeCount} active{" "}
              {summary.activeCount === 1 ? "loan" : "loans"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Paid off progress
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatPercent(summary.paidOffProgress, 0)}
            </p>
            <div className="mt-2 space-y-1.5">
              <ProgressBar
                value={summary.paidOffProgress}
                completed={
                  summary.totalPrincipal > 0 && summary.totalBalance === 0
                }
              />
              <p className="text-xs tabular-nums text-subtle">
                {formatCurrency(summary.totalPaid)} paid down
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">Auto-pay</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-soft text-accent">
                <Zap className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {summary.autoPayCount}
            </p>
            <p className="mt-1 text-xs text-subtle">
              Loans charged automatically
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

      {/* Loans Grid */}
      {loans.length === 0 ? (
        <EmptyState
          icon={<Landmark className="h-4 w-4" />}
          title="No loans added yet"
          description="Add car loans, student loans, mortgages, or personal loans to monitor balances and automate monthly payment charges."
          action={
            !setupRequired ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingLoan(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add your first loan</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {loans.map((loan) => {
            const paidAmount = Math.max(
              0,
              loan.principal_amount - loan.current_balance,
            );
            const pct = clampProgress(paidAmount, loan.principal_amount);
            const paidOff =
              loan.status === "paid_off" || loan.current_balance <= 0;
            const estMonths = estimateLoanPayoffMonths(
              loan.current_balance,
              loan.interest_rate,
              loan.monthly_payment,
            );
            const isToggling = togglingId === loan.id;

            return (
              <Card key={loan.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          paidOff
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-accent-soft text-accent",
                        )}
                      >
                        {paidOff ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Landmark className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {loan.name}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {paidOff ? (
                            <Badge variant="positive">Paid off</Badge>
                          ) : loan.auto_pay ? (
                            <Badge variant="accent">Auto-pay</Badge>
                          ) : (
                            <Badge variant="outline">Manual</Badge>
                          )}
                          {loan.lender ? (
                            <span className="truncate text-[11px] text-muted">
                              {loan.lender}
                            </span>
                          ) : null}
                          {loan.interest_rate > 0 ? (
                            <span className="text-[11px] tabular-nums text-subtle">
                              {loan.interest_rate}% APR
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${loan.name}`}
                        onClick={() => {
                          setEditingLoan(loan);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${loan.name}`}
                        onClick={() => {
                          setDeleteError(null);
                          setDeletingLoan(loan);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-negative" />
                      </Button>
                    </div>
                  </div>

                  {/* Balance Progress */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="text-base font-semibold text-foreground">
                        {formatCurrency(loan.current_balance)}
                        <span className="ml-1.5 text-xs font-normal text-subtle">
                          remaining of {formatCurrency(loan.principal_amount)}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "text-xs font-medium",
                          paidOff ? "text-positive" : "text-muted",
                        )}
                      >
                        {formatPercent(pct, 0)} paid
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      completed={paidOff}
                      className="h-2"
                    />
                  </div>

                  {/* Schedule details */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <CalendarClock className="h-3.5 w-3.5 text-subtle" />
                      {paidOff ? (
                        "Completed"
                      ) : (
                        <>
                          {formatCurrency(loan.monthly_payment)}/mo · due{" "}
                          {formatOrdinalDay(loan.due_day)} (
                          {formatDisplayDate(loan.next_payment_date)})
                        </>
                      )}
                    </span>
                    {!paidOff ? (
                      <span className="text-[11px] tabular-nums text-subtle">
                        {estMonths !== null
                          ? `~${estMonths} ${estMonths === 1 ? "mo" : "mos"} left`
                          : "Payment ≤ interest"}
                      </span>
                    ) : null}
                  </div>

                  {loan.notes ? (
                    <p className="mt-2 line-clamp-2 text-xs text-subtle">
                      {loan.notes}
                    </p>
                  ) : null}

                  {/* Actions */}
                  {!paidOff ? (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <Button
                        variant="subtle"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => setPayingLoan(loan)}
                      >
                        <CreditCard className="h-3 w-3" />
                        <span>Log payment</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={isToggling}
                        onClick={() => handleToggleAutoPay(loan)}
                      >
                        {isToggling ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Zap
                            className={cn(
                              "h-3 w-3",
                              loan.auto_pay ? "text-accent" : "text-subtle",
                            )}
                          />
                        )}
                        <span>
                          {loan.auto_pay ? "Auto-pay on" : "Enable auto-pay"}
                        </span>
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <LoanFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingLoan(null);
        }}
        loan={editingLoan}
      />

      <LoanPaymentModal
        loan={payingLoan}
        onClose={() => setPayingLoan(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingLoan)}
        onClose={() => setDeletingLoan(null)}
        onConfirm={handleConfirmDelete}
        title="Delete loan"
        description={
          deletingLoan
            ? `Remove "${deletingLoan.name}" and stop any auto-pay charges? Previously posted transactions will remain in your ledger.`
            : ""
        }
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
