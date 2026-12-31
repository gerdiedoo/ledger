"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Trash2,
} from "lucide-react";
import {
  deleteRecurringAction,
  postRecurringNowAction,
  syncAutomationsAction,
  toggleRecurringActiveAction,
} from "@/app/actions/recurring";
import { RecurringFormModal } from "@/components/recurring/recurring-form-modal";
import { SetupMigrationBanner } from "@/components/shared/setup-migration-banner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import {
  estimateMonthlyAmount,
  getFrequencyLabel,
  getFrequencyShortLabel,
} from "@/lib/automation";
import {
  cn,
  formatCurrency,
  formatDisplayDate,
  formatPercent,
} from "@/lib/utils";
import type { RecurringTransaction, TransactionType } from "@/types/database";

type RecurringTab = "all" | "income" | "expense";

interface RecurringViewProps {
  activeTab: RecurringTab;
  items: RecurringTransaction[];
  setupRequired: boolean;
  summary: {
    activeCount: number;
    incomeSourcesCount: number;
    expenseRulesCount: number;
    monthlyExpenses: number;
    monthlyIncome: number;
    netMonthly: number;
  };
  incomeBreakdown: {
    category: string;
    monthlyAmount: number;
    percentage: number;
  }[];
  postedOnLoad: number;
}

export function RecurringView({
  activeTab,
  items,
  setupRequired,
  summary,
  incomeBreakdown,
  postedOnLoad,
}: RecurringViewProps) {
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [defaultModalType, setDefaultModalType] =
    useState<TransactionType>("expense");
  const [editingItem, setEditingItem] = useState<RecurringTransaction | null>(
    null,
  );
  const [deletingItem, setDeletingItem] = useState<RecurringTransaction | null>(
    null,
  );
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(
    postedOnLoad > 0
      ? `Automatically posted ${postedOnLoad} due ${postedOnLoad === 1 ? "transaction" : "transactions"}.`
      : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isSyncing, startSync] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const [, startRowAction] = useTransition();

  const visibleItems =
    activeTab === "all"
      ? items
      : items.filter((item) => item.type === activeTab);

  const openCreateModal = (type: TransactionType) => {
    setEditingItem(null);
    setDefaultModalType(type);
    setFormOpen(true);
  };

  const switchTab = (nextTab: RecurringTab) => {
    router.push(nextTab === "all" ? "/recurring" : `/recurring?tab=${nextTab}`);
  };

  const handleSyncNow = () => {
    setError(null);
    setFeedback(null);
    startSync(async () => {
      const result = await syncAutomationsAction();
      if (!result.success) {
        setError(result.error ?? "Could not sync due charges.");
        return;
      }
      const total =
        (result.data?.recurringPosted ?? 0) +
        (result.data?.loanPaymentsPosted ?? 0);
      setFeedback(
        total > 0
          ? `Posted ${total} due ${total === 1 ? "entry" : "entries"} to your ledger.`
          : "All schedules are up to date.",
      );
    });
  };

  const handleToggle = (item: RecurringTransaction) => {
    setError(null);
    setFeedback(null);
    setBusyId(`toggle:${item.id}`);
    startRowAction(async () => {
      const result = await toggleRecurringActiveAction(item.id, !item.active);
      setBusyId(null);
      if (!result.success) {
        setError(result.error ?? "Could not update schedule status.");
      }
    });
  };

  const handlePostNow = (item: RecurringTransaction) => {
    setError(null);
    setFeedback(null);
    setBusyId(`post:${item.id}`);
    startRowAction(async () => {
      const result = await postRecurringNowAction(item.id);
      setBusyId(null);
      if (!result.success) {
        setError(result.error ?? "Could not post transaction.");
        return;
      }
      setFeedback(`Added "${item.description}" for today.`);
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    setDeleteError(null);
    startDelete(async () => {
      const result = await deleteRecurringAction(deletingItem.id);
      if (!result.success) {
        setDeleteError(result.error ?? "Failed to delete schedule.");
        return;
      }
      setDeletingItem(null);
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Recurring &amp; Income
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Automate multiple income sources and repeating charges like gym
            memberships.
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
            variant="secondary"
            size="sm"
            disabled={setupRequired}
            onClick={() => openCreateModal("income")}
            className="h-9 px-3"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Income source</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={setupRequired}
            onClick={() => openCreateModal("expense")}
            className="h-9 px-3"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Auto charge</span>
          </Button>
        </div>
      </div>

      {setupRequired ? <SetupMigrationBanner /> : null}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Est. monthly income
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <ArrowDownLeft className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-positive">
              {formatCurrency(summary.monthlyIncome)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              {summary.incomeSourcesCount}{" "}
              {summary.incomeSourcesCount === 1
                ? "income source"
                : "income sources"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Est. monthly charges
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-red-500/10 text-red-600 dark:text-red-400">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(summary.monthlyExpenses)}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              {summary.expenseRulesCount} auto{" "}
              {summary.expenseRulesCount === 1 ? "charge" : "charges"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Projected monthly net
              </span>
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-soft text-accent">
                <Repeat className="h-3.5 w-3.5" />
              </span>
            </div>
            <p
              className={cn(
                "mt-3 text-2xl font-semibold tracking-tight tabular-nums",
                summary.netMonthly > 0
                  ? "text-positive"
                  : summary.netMonthly < 0
                    ? "text-negative"
                    : "text-foreground",
              )}
            >
              {formatCurrency(summary.netMonthly, "PHP", {
                signed: summary.netMonthly !== 0,
              })}
            </p>
            <p className="mt-1 text-xs tabular-nums text-subtle">
              {summary.activeCount} active{" "}
              {summary.activeCount === 1 ? "schedule" : "schedules"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Recurring filter"
        className="inline-flex w-full rounded-lg border border-border bg-surface-muted p-1 sm:w-auto"
      >
        {(
          [
            { id: "all", label: "All", count: items.length },
            {
              id: "income",
              label: "Income sources",
              count: summary.incomeSourcesCount,
            },
            {
              id: "expense",
              label: "Auto charges",
              count: summary.expenseRulesCount,
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => switchTab(tab.id)}
              className={cn(
                "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors sm:flex-initial sm:px-4",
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

      {/* Income breakdown card on Income tab */}
      {activeTab === "income" && incomeBreakdown.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Monthly income mix</CardTitle>
            <p className="mt-0.5 text-xs text-muted">
              Estimated share across your active income sources
            </p>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            {incomeBreakdown.map((entry) => (
              <div key={entry.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs tabular-nums">
                  <span className="font-medium text-foreground">
                    {entry.category}
                  </span>
                  <span className="text-muted">
                    <strong className="font-medium text-foreground">
                      {formatCurrency(entry.monthlyAmount)}
                    </strong>
                    /mo · {formatPercent(entry.percentage, 0)}
                  </span>
                </div>
                <ProgressBar value={entry.percentage} completed />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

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

      {/* List */}
      {visibleItems.length === 0 ? (
        <EmptyState
          icon={
            activeTab === "income" ? (
              <ArrowDownLeft className="h-4 w-4" />
            ) : (
              <Repeat className="h-4 w-4" />
            )
          }
          title={
            activeTab === "income"
              ? "No automatic income sources yet"
              : activeTab === "expense"
                ? "No automatic charges yet"
                : "No recurring schedules yet"
          }
          description={
            activeTab === "income"
              ? "Add your main salary, freelance clients, side hustles, rental income, or dividends. Each source posts automatically on its payday (including 15th & 30th semi-monthly schedules)."
              : activeTab === "expense"
                ? "Set up repeating expenses like gym memberships, streaming subscriptions, utilities, or rent so they post automatically."
                : "Set up automatic income sources and repeating charges like gym memberships, subscriptions, or rent."
          }
          action={
            !setupRequired ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  openCreateModal(activeTab === "income" ? "income" : "expense")
                }
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {activeTab === "income"
                    ? "Add income source"
                    : "Add auto charge"}
                </span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleItems.map((item) => {
            const isToggling = busyId === `toggle:${item.id}`;
            const isPosting = busyId === `post:${item.id}`;
            const monthlyEq = estimateMonthlyAmount(item.amount, item.frequency);

            return (
              <Card
                key={item.id}
                className={cn("flex flex-col", !item.active && "opacity-75")}
              >
                <CardContent className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          !item.active
                            ? "bg-surface-muted text-subtle"
                            : item.type === "income"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : "bg-accent-soft text-accent",
                        )}
                      >
                        {item.type === "income" ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <Repeat className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground">
                          {item.description}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={
                              !item.active
                                ? "outline"
                                : item.type === "income"
                                  ? "positive"
                                  : "accent"
                            }
                          >
                            {item.active
                              ? item.type === "income"
                                ? "Auto income"
                                : "Auto charge"
                              : "Paused"}
                          </Badge>
                          <Badge variant="outline">{item.category}</Badge>
                          <span className="text-[11px] text-subtle">
                            {getFrequencyLabel(item.frequency)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p
                        className={cn(
                          "text-base font-semibold",
                          item.type === "income"
                            ? "text-positive"
                            : "text-foreground",
                        )}
                      >
                        {item.type === "income" ? "+" : "-"}
                        {formatCurrency(item.amount)}
                        <span className="ml-0.5 text-xs font-normal text-subtle">
                          {getFrequencyShortLabel(item.frequency)}
                        </span>
                      </p>
                      {item.frequency !== "monthly" ? (
                        <p className="text-[11px] text-subtle">
                          ≈ {formatCurrency(monthlyEq)}/mo
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-subtle" />
                      {item.active ? (
                        <>
                          Next:{" "}
                          <strong className="font-medium text-foreground">
                            {formatDisplayDate(item.next_run_date)}
                          </strong>
                        </>
                      ) : (
                        "Paused"
                      )}
                    </span>
                    {item.end_date ? (
                      <span className="text-subtle">
                        Ends {formatDisplayDate(item.end_date)}
                      </span>
                    ) : null}
                  </div>

                  {item.notes ? (
                    <p className="mt-2 line-clamp-2 text-xs text-subtle">
                      {item.notes}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="subtle"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={busyId !== null}
                        onClick={() => handleToggle(item)}
                      >
                        {isToggling ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : item.active ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        <span>{item.active ? "Pause" : "Resume"}</span>
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={busyId !== null}
                        onClick={() => handlePostNow(item)}
                      >
                        {isPosting ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Plus className="h-3 w-3" />
                        )}
                        <span>Post now</span>
                      </Button>
                    </div>

                    <div className="flex items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${item.description}`}
                        onClick={() => {
                          setEditingItem(item);
                          setDefaultModalType(item.type);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${item.description}`}
                        onClick={() => {
                          setDeleteError(null);
                          setDeletingItem(item);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-negative" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <RecurringFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingItem(null);
        }}
        item={editingItem}
        defaultType={defaultModalType}
      />

      <ConfirmDialog
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
        title={
          deletingItem?.type === "income"
            ? "Delete income source"
            : "Delete recurring schedule"
        }
        description={
          deletingItem
            ? `Stop future automatic entries for "${deletingItem.description}"? Already posted transactions will remain in your ledger.`
            : ""
        }
        loading={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
