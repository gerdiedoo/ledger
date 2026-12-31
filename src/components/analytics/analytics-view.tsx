"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  PieChart as PieChartIcon,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { YearPicker } from "@/components/shared/period-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";
import type {
  CategoryBreakdownPoint,
  GoalSummary,
  MonthlyCashflowPoint,
} from "@/types/database";

interface AnalyticsViewProps {
  year: number;
  totalIncome: number;
  totalExpenses: number;
  totalNet: number;
  averageSavingsRate: number;
  transactionCount: number;
  monthlyCashflow: MonthlyCashflowPoint[];
  expenseBreakdown: CategoryBreakdownPoint[];
  goalOverview: {
    overall: GoalSummary;
    monthly: GoalSummary;
    yearly: GoalSummary;
    financial: GoalSummary;
    milestone: GoalSummary;
  };
}

interface TooltipEntry {
  name?: string | number;
  value?: number | string | ReadonlyArray<number | string>;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
  label?: string | number;
}

function CashflowTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-medium text-foreground">{String(label ?? "")}</p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${String(entry.name)}-${idx}`}
            className="flex items-center justify-between gap-4 tabular-nums"
          >
            <span className="flex items-center gap-1.5 text-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? "#4f46e5" }}
              />
              {String(entry.name ?? "")}
            </span>
            <span className="font-medium text-foreground">
              {formatCurrency(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SavingsRateTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const raw = Number(payload[0]?.value ?? 0);

  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">{String(label ?? "")}</p>
      <p
        className={cn(
          "mt-1 font-semibold tabular-nums",
          raw >= 0 ? "text-positive" : "text-negative",
        )}
      >
        {formatPercent(raw, 1)} savings rate
      </p>
    </div>
  );
}

function CategoryTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];

  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-foreground">{String(entry?.name ?? "")}</p>
      <p className="mt-0.5 tabular-nums text-muted">
        {formatCurrency(Number(entry?.value ?? 0))}
      </p>
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="h-full w-full animate-pulse rounded-lg bg-surface-muted/70" />
  );
}

function GoalStatRow({
  label,
  summary,
}: {
  label: string;
  summary: GoalSummary;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{label}</span>
        <span className="tabular-nums text-muted">
          {summary.total === 0
            ? "No goals"
            : `${summary.completed}/${summary.total} done · ${formatPercent(summary.averageProgress, 0)} avg`}
        </span>
      </div>
      <ProgressBar
        value={summary.averageProgress}
        completed={summary.total > 0 && summary.completed === summary.total}
      />
    </div>
  );
}

export function AnalyticsView({
  year,
  totalIncome,
  totalExpenses,
  totalNet,
  averageSavingsRate,
  transactionCount,
  monthlyCashflow,
  expenseBreakdown,
  goalOverview,
}: AnalyticsViewProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasCashflowData = transactionCount > 0;
  const hasExpenseData = expenseBreakdown.length > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Analytics
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Cashflow trends, category breakdown, and goal progress for {year}
          </p>
        </div>

        <YearPicker value={year} />
      </div>

      {/* Annual Summary KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Annual income
              </span>
              <ArrowDownLeft className="h-4 w-4 text-positive" />
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(totalIncome)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Annual expenses
              </span>
              <ArrowUpRight className="h-4 w-4 text-negative" />
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {formatCurrency(totalExpenses)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Net savings
              </span>
              <Wallet className="h-4 w-4 text-accent" />
            </div>
            <p
              className={cn(
                "mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums",
                totalNet > 0
                  ? "text-positive"
                  : totalNet < 0
                    ? "text-negative"
                    : "text-foreground",
              )}
            >
              {formatCurrency(totalNet, "PHP", { signed: totalNet !== 0 })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Savings rate
              </span>
              <TrendingUp className="h-4 w-4 text-muted" />
            </div>
            <p className="mt-3 truncate text-2xl font-semibold tracking-tight tabular-nums text-foreground">
              {totalIncome > 0 ? formatPercent(averageSavingsRate, 1) : "—"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Income vs Expenses Bar Chart */}
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 pb-4">
          <div>
            <CardTitle>Income vs. Expenses</CardTitle>
            <CardDescription className="mt-0.5">
              Monthly comparison across {year}
            </CardDescription>
          </div>
          <div className="hidden items-center gap-4 text-xs text-muted sm:flex">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#4f46e5]" />
              Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#94a3b8]" />
              Expenses
            </span>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          {!hasCashflowData ? (
            <EmptyState
              icon={<BarChart3 className="h-4 w-4" />}
              title={`No transactions in ${year}`}
              description="Once you log income and expenses, your monthly comparison chart will appear here."
              action={
                <Link href="/transactions">
                  <Button variant="secondary" size="sm">
                    Go to Transactions
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="h-72 w-full min-w-0">
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyCashflow}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="var(--border-color)"
                    />
                    <XAxis
                      dataKey="month"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "var(--fg-subtle)", fontSize: 12 }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tick={{ fill: "var(--fg-subtle)", fontSize: 12 }}
                      tickFormatter={(val: number) =>
                        val === 0
                          ? "₱0"
                          : formatCurrency(val, "PHP", { compact: true })
                      }
                    />
                    <Tooltip
                      content={<CashflowTooltip />}
                      cursor={{ fill: "var(--surface-muted)", opacity: 0.6 }}
                    />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#4f46e5"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="#94a3b8"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartSkeleton />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Breakdown & Savings Rate Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Expense Breakdown Donut */}
        <Card className="lg:col-span-6">
          <CardHeader className="pb-4">
            <CardTitle>Expense breakdown</CardTitle>
            <CardDescription className="mt-0.5">
              Share of total spending by category in {year}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {!hasExpenseData ? (
              <EmptyState
                icon={<PieChartIcon className="h-4 w-4" />}
                title="No expenses recorded"
                description="Add expenses to see where your money goes each category."
              />
            ) : (
              <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
                <div className="mx-auto h-52 w-full max-w-[220px] min-w-0">
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expenseBreakdown}
                          dataKey="amount"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={82}
                          paddingAngle={2}
                          stroke="var(--surface)"
                          strokeWidth={2}
                        >
                          {expenseBreakdown.map((item) => (
                            <Cell key={item.category} fill={item.color} />
                          ))}
                        </Pie>
                        <Tooltip content={<CategoryTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <ChartSkeleton />
                  )}
                </div>

                <ul className="min-w-0 space-y-2.5">
                  {expenseBreakdown.slice(0, 7).map((item) => (
                    <li
                      key={item.category}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate font-medium text-foreground">
                          {item.category}
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums text-muted">
                        {formatPercent(item.percentage, 1)}
                      </span>
                    </li>
                  ))}
                  {expenseBreakdown.length > 7 ? (
                    <li className="text-[11px] text-subtle">
                      +{expenseBreakdown.length - 7} more categories
                    </li>
                  ) : null}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Net Savings Rate Trend */}
        <Card className="lg:col-span-6">
          <CardHeader className="pb-4">
            <CardTitle>Net savings rate trend</CardTitle>
            <CardDescription className="mt-0.5">
              Percentage of monthly income retained after expenses
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            {!hasCashflowData ? (
              <EmptyState
                icon={<TrendingUp className="h-4 w-4" />}
                title="No savings rate data yet"
                description="Track income and expenses to visualize your monthly savings rate."
              />
            ) : (
              <div className="h-60 w-full min-w-0">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={monthlyCashflow}
                      margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="savingsGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#4f46e5"
                            stopOpacity={0.22}
                          />
                          <stop
                            offset="95%"
                            stopColor="#4f46e5"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border-color)"
                      />
                      <XAxis
                        dataKey="month"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: "var(--fg-subtle)", fontSize: 12 }}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        width={46}
                        tick={{ fill: "var(--fg-subtle)", fontSize: 12 }}
                        tickFormatter={(val: number) => `${val}%`}
                      />
                      <ReferenceLine
                        y={0}
                        stroke="var(--fg-subtle)"
                        strokeDasharray="2 2"
                      />
                      <Tooltip content={<SavingsRateTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="savingsRate"
                        name="Savings rate"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        fill="url(#savingsGradient)"
                        activeDot={{ r: 4, strokeWidth: 0, fill: "#4f46e5" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <ChartSkeleton />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Goal Completion Summary */}
      <Card>
        <CardHeader className="flex-row items-center justify-between pb-4">
          <div>
            <CardTitle>Goal completion summary</CardTitle>
            <CardDescription className="mt-0.5">
              Completion and average progress across all {year} goals
            </CardDescription>
          </div>
          <Link
            href={`/goals?year=${year}`}
            className="text-xs font-medium text-accent hover:underline"
          >
            Manage goals
          </Link>
        </CardHeader>
        <CardContent className="pt-0">
          {goalOverview.overall.total === 0 ? (
            <EmptyState
              icon={<Target className="h-4 w-4" />}
              title={`No goals created for ${year}`}
              description="Set monthly or yearly goals to track completion metrics alongside your finances."
              action={
                <Link href={`/goals?year=${year}`}>
                  <Button variant="secondary" size="sm">
                    Create a goal
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <div className="flex flex-col justify-center rounded-lg border border-border bg-surface-muted/50 p-5 md:col-span-4">
                <span className="text-xs font-medium text-muted">
                  Overall completion
                </span>
                <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  {formatPercent(goalOverview.overall.completionRate, 0)}
                </p>
                <p className="mt-1 text-xs tabular-nums text-subtle">
                  {goalOverview.overall.completed} completed ·{" "}
                  {goalOverview.overall.inProgress} in progress
                </p>
              </div>

              <div className="space-y-4 md:col-span-8">
                <GoalStatRow
                  label="Monthly goals"
                  summary={goalOverview.monthly}
                />
                <GoalStatRow
                  label="Yearly goals"
                  summary={goalOverview.yearly}
                />
                <GoalStatRow
                  label="Financial targets"
                  summary={goalOverview.financial}
                />
                <GoalStatRow
                  label="Personal milestones"
                  summary={goalOverview.milestone}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
