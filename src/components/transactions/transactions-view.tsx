"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { deleteTransactionAction } from "@/app/actions/transactions";
import { TransactionFormModal } from "@/components/transactions/transaction-form-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ALL_CATEGORIES } from "@/lib/constants";
import {
  cn,
  formatCurrency,
  formatDisplayDate,
  formatMonthLabel,
  getCurrentYearMonth,
  getTodayISO,
} from "@/lib/utils";
import type { Transaction, TransactionType } from "@/types/database";

interface TransactionsViewProps {
  transactions: Transaction[];
  userCategories: string[];
  totals: {
    income: number;
    expenses: number;
    net: number;
  };
  filters: {
    type: TransactionType | "all";
    category: string;
    month: string; // YYYY-MM or "all"
    search: string;
  };
}

export function TransactionsView({
  transactions,
  userCategories,
  totals,
  filters,
}: TransactionsViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(filters.search);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === "all") {
      if (key === "month") {
        params.set("month", "all");
      } else {
        params.delete(key);
      }
    } else {
      params.set(key, value);
    }
    const qs = params.toString();
    router.push(qs ? `/transactions?${qs}` : "/transactions");
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput !== filters.search) {
        updateParam("q", searchInput.trim());
      }
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const categoryOptions = Array.from(
    new Set([...ALL_CATEGORIES, ...userCategories]),
  ).sort((a, b) => a.localeCompare(b));

  const hasActiveFilters =
    filters.type !== "all" ||
    filters.category !== "all" ||
    filters.search.length > 0;

  const clearFilters = () => {
    setSearchInput("");
    router.push(
      filters.month === "all"
        ? "/transactions?month=all"
        : `/transactions?month=${filters.month}`,
    );
  };

  const defaultTxDate =
    filters.month !== "all" && !getTodayISO().startsWith(filters.month)
      ? `${filters.month}-01`
      : getTodayISO();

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
            Transactions
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            {filters.month === "all"
              ? "Showing all months"
              : `Showing ${formatMonthLabel(filters.month)}`}
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Add transaction</span>
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
            <Input
              type="search"
              placeholder="Search description, category, notes..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
              aria-label="Search transactions"
            />
          </div>

          <div className="lg:col-span-2">
            <Select
              aria-label="Filter by type"
              value={filters.type}
              onChange={(e) => updateParam("type", e.target.value)}
            >
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expenses</option>
            </Select>
          </div>

          <div className="lg:col-span-3">
            <Select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => updateParam("category", e.target.value)}
            >
              <option value="all">All categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex items-center gap-2 lg:col-span-3">
            <Input
              type="month"
              aria-label="Filter by month"
              value={filters.month === "all" ? "" : filters.month}
              onChange={(e) =>
                updateParam("month", e.target.value || "all")
              }
              className="flex-1"
            />
            {filters.month !== "all" ? (
              <Button
                variant="secondary"
                size="sm"
                className="h-9 px-2.5 text-xs"
                onClick={() => updateParam("month", "all")}
              >
                All
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                className="h-9 px-2.5 text-xs"
                onClick={() => updateParam("month", getCurrentYearMonth())}
              >
                This mo
              </Button>
            )}
          </div>
        </div>

        {/* Summary strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
            <span className="text-muted">
              <strong className="font-medium text-foreground">
                {transactions.length}
              </strong>{" "}
              {transactions.length === 1 ? "entry" : "entries"}
            </span>
            <span className="text-muted">
              In:{" "}
              <strong className="font-medium text-positive">
                {formatCurrency(totals.income)}
              </strong>
            </span>
            <span className="text-muted">
              Out:{" "}
              <strong className="font-medium text-foreground">
                {formatCurrency(totals.expenses)}
              </strong>
            </span>
            <span className="text-muted">
              Net:{" "}
              <strong
                className={cn(
                  "font-medium",
                  totals.net > 0
                    ? "text-positive"
                    : totals.net < 0
                      ? "text-negative"
                      : "text-foreground",
                )}
              >
                {formatCurrency(totals.net, "PHP", {
                  signed: totals.net !== 0,
                })}
              </strong>
            </span>
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex cursor-pointer items-center gap-1 font-medium text-muted hover:text-foreground"
            >
              <X className="h-3 w-3" />
              <span>Clear filters</span>
            </button>
          ) : null}
        </div>
      </Card>

      {/* Results */}
      {transactions.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-4 w-4" />}
          title={
            hasActiveFilters
              ? "No matching transactions"
              : "No transactions recorded yet"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search or filter criteria."
              : "Add your first income or expense entry to start building your ledger."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingTx(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add transaction</span>
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-muted/60 text-xs font-medium text-muted">
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                    <th className="px-4 py-3 text-right font-medium">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-muted">
                        {formatDisplayDate(tx.occurred_on)}
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate font-medium text-foreground">
                            {tx.description}
                          </p>
                          {tx.is_auto ? (
                            <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                              Auto
                            </Badge>
                          ) : null}
                        </div>
                        {tx.notes ? (
                          <p className="mt-0.5 truncate text-xs text-subtle">
                            {tx.notes}
                          </p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge variant="outline">{tx.category}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <Badge
                          variant={tx.type === "income" ? "positive" : "neutral"}
                          className="capitalize"
                        >
                          {tx.type}
                        </Badge>
                      </td>
                      <td
                        className={cn(
                          "whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums",
                          tx.type === "income"
                            ? "text-positive"
                            : "text-foreground",
                        )}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-0.5">
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${tx.description}`}
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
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
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Stacked Cards */}
          <div className="space-y-2.5 md:hidden">
            {transactions.map((tx) => (
              <Card key={tx.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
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
                      <p className="mt-0.5 text-xs text-subtle">
                        {formatDisplayDate(tx.occurred_on)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 text-sm font-semibold tabular-nums",
                      tx.type === "income"
                        ? "text-positive"
                        : "text-foreground",
                    )}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatCurrency(tx.amount)}
                  </span>
                </div>

                {tx.notes ? (
                  <p className="mt-2 line-clamp-2 text-xs text-muted">
                    {tx.notes}
                  </p>
                ) : null}

                <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                  <Badge variant="outline">{tx.category}</Badge>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        setEditingTx(tx);
                        setModalOpen(true);
                      }}
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-negative hover:text-negative"
                      onClick={() => {
                        setDeleteError(null);
                        setDeletingTx(tx);
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Modals */}
      <TransactionFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        transaction={editingTx}
        defaultDate={defaultTxDate}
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
