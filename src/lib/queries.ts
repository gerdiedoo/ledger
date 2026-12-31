import { redirect } from "next/navigation";
import {
  estimateMonthlyAmount,
  getFrequencyLabel,
  isMissingSchemaError,
  syncDueAutomations,
} from "@/lib/automation";
import { CHART_CATEGORY_COLORS, SHORT_MONTHS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import {
  clampProgress,
  computeSavingsRate,
  getMonthRange,
  getYearRange,
} from "@/lib/utils";
import type {
  CategoryBreakdownPoint,
  CalendarEvent,
  Goal,
  GoalSummary,
  Loan,
  MonthlyCashflowPoint,
  Note,
  RecurringTransaction,
  SavingsAccount,
  SavingsEntry,
  Task,
  Transaction,
  TransactionType,
  UpcomingItem,
} from "@/types/database";

function normalizeTransaction(row: Transaction): Transaction {
  return {
    ...row,
    amount: Number(row.amount),
  };
}

function normalizeGoal(row: Goal): Goal {
  return {
    ...row,
    target_value: Number(row.target_value),
    current_value: Number(row.current_value),
  };
}

export async function requireAuthenticatedUser() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return { supabase, user };
}

export function summarizeGoals(goals: Goal[]): GoalSummary {
  if (goals.length === 0) {
    return {
      total: 0,
      completed: 0,
      inProgress: 0,
      completionRate: 0,
      averageProgress: 0,
    };
  }

  let completed = 0;
  let progressSum = 0;

  for (const goal of goals) {
    const pct = clampProgress(goal.current_value, goal.target_value);
    progressSum += pct;
    if (goal.completed_at || goal.current_value >= goal.target_value) {
      completed += 1;
    }
  }

  return {
    total: goals.length,
    completed,
    inProgress: goals.length - completed,
    completionRate: (completed / goals.length) * 100,
    averageProgress: progressSum / goals.length,
  };
}

export async function getDashboardData(yearMonth: string) {
  const { supabase, user } = await requireAuthenticatedUser();
  const { start, end } = getMonthRange(yearMonth);
  const year = yearMonth.slice(0, 4);

  await syncDueAutomations(supabase, user.id);

  const [txResult, monthlyGoalsResult, yearlyGoalsResult, recurringResult, loansResult, savingsResult] =
    await Promise.all([
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .gte("occurred_on", start)
        .lte("occurred_on", end)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("goals")
        .select("*")
        .eq("user_id", user.id)
        .eq("period", "monthly")
        .eq("target_period", yearMonth)
        .order("created_at", { ascending: false }),
      supabase
        .from("goals")
        .select("*")
        .eq("user_id", user.id)
        .eq("period", "yearly")
        .eq("target_period", year)
        .order("created_at", { ascending: false }),
      supabase
        .from("recurring_transactions")
        .select("*")
        .eq("user_id", user.id)
        .eq("active", true)
        .order("next_run_date", { ascending: true })
        .limit(5),
      supabase
        .from("loans")
        .select("*")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("next_payment_date", { ascending: true })
        .limit(5),
      supabase
        .from("savings_accounts")
        .select("id, name, institution, current_balance, target_amount, interest_rate, auto_save_enabled")
        .eq("user_id", user.id)
        .order("current_balance", { ascending: false }),
    ]);

  if (txResult.error) throw new Error(txResult.error.message);
  if (monthlyGoalsResult.error) throw new Error(monthlyGoalsResult.error.message);
  if (yearlyGoalsResult.error) throw new Error(yearlyGoalsResult.error.message);

  const transactions = (txResult.data ?? []).map(normalizeTransaction);
  const monthlyGoals = (monthlyGoalsResult.data ?? []).map(normalizeGoal);
  const yearlyGoals = (yearlyGoalsResult.data ?? []).map(normalizeGoal);

  const upcomingItems: UpcomingItem[] = [];
  if (!recurringResult.error && recurringResult.data) {
    for (const row of recurringResult.data as RecurringTransaction[]) {
      upcomingItems.push({
        id: row.id,
        kind: "recurring",
        title: row.description,
        subtitle: `${getFrequencyLabel(row.frequency)} · ${row.category}`,
        type: row.type,
        amount: Number(row.amount),
        dueDate: row.next_run_date,
        autoPay: true,
      });
    }
  }
  if (!loansResult.error && loansResult.data) {
    for (const row of loansResult.data as Loan[]) {
      upcomingItems.push({
        id: row.id,
        kind: "loan",
        title: row.name,
        subtitle: row.lender ? `Loan · ${row.lender}` : "Loan payment",
        type: "expense",
        amount: Math.min(Number(row.monthly_payment), Number(row.current_balance)),
        dueDate: row.next_payment_date,
        autoPay: row.auto_pay,
      });
    }
  }
  upcomingItems.sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  let income = 0;
  let expenses = 0;
  for (const tx of transactions) {
    if (tx.type === "income") {
      income += tx.amount;
    } else {
      expenses += tx.amount;
    }
  }

  const allActiveGoals = [...monthlyGoals, ...yearlyGoals];
  const goalSummary = summarizeGoals(allActiveGoals);
  const monthlyGoalSummary = summarizeGoals(monthlyGoals);

  let totalSaved = 0;
  let savingsTargetTotal = 0;
  const savingsPreview: {
    id: string;
    name: string;
    institution: string | null;
    current_balance: number;
    target_amount: number | null;
  }[] = [];

  if (!savingsResult.error && savingsResult.data) {
    for (const row of savingsResult.data as Pick<
      SavingsAccount,
      "id" | "name" | "institution" | "current_balance" | "target_amount"
    >[]) {
      const balance = Number(row.current_balance);
      const target = row.target_amount !== null ? Number(row.target_amount) : null;
      totalSaved += balance;
      if (target !== null) savingsTargetTotal += target;
      if (savingsPreview.length < 4) {
        savingsPreview.push({
          id: row.id,
          name: row.name,
          institution: row.institution,
          current_balance: balance,
          target_amount: target,
        });
      }
    }
  }

  return {
    user,
    yearMonth,
    income,
    expenses,
    netBalance: income - expenses,
    savingsRate: computeSavingsRate(income, expenses),
    transactionCount: transactions.length,
    recentTransactions: transactions.slice(0, 8),
    monthlyGoals,
    yearlyGoals,
    goalSummary,
    monthlyGoalSummary,
    upcomingItems: upcomingItems.slice(0, 5),
    savingsSummary: {
      totalSaved,
      savingsTargetTotal,
      accountCount: savingsResult.error ? 0 : (savingsResult.data?.length ?? 0),
      accounts: savingsPreview,
    },
  };
}

export interface TransactionFilters {
  type?: TransactionType | "all";
  category?: string;
  month?: string; // YYYY-MM or "all"
  search?: string;
}

export async function getFilteredTransactions(filters: TransactionFilters) {
  const { supabase, user } = await requireAuthenticatedUser();
  await syncDueAutomations(supabase, user.id);

  let query = supabase
    .from("transactions")
    .select("*")
    .eq("user_id", user.id)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters.type && filters.type !== "all") {
    query = query.eq("type", filters.type);
  }

  if (filters.category && filters.category !== "all") {
    query = query.eq("category", filters.category);
  }

  if (filters.month && filters.month !== "all") {
    const { start, end } = getMonthRange(filters.month);
    query = query.gte("occurred_on", start).lte("occurred_on", end);
  }

  if (filters.search && filters.search.trim().length > 0) {
    const escaped = filters.search.trim().replace(/[%(),\\]/g, " ").trim();
    if (escaped.length > 0) {
      query = query.or(
        `description.ilike.%${escaped}%,category.ilike.%${escaped}%,notes.ilike.%${escaped}%`,
      );
    }
  }

  const [txResult, categoriesResult] = await Promise.all([
    query,
    supabase
      .from("transactions")
      .select("category")
      .eq("user_id", user.id),
  ]);

  if (txResult.error) throw new Error(txResult.error.message);
  if (categoriesResult.error) throw new Error(categoriesResult.error.message);

  const transactions = (txResult.data ?? []).map(normalizeTransaction);
  const userCategories = Array.from(
    new Set((categoriesResult.data ?? []).map((row) => row.category)),
  ).sort((a, b) => a.localeCompare(b));

  let income = 0;
  let expenses = 0;
  for (const tx of transactions) {
    if (tx.type === "income") {
      income += tx.amount;
    } else {
      expenses += tx.amount;
    }
  }

  return {
    transactions,
    userCategories,
    totals: {
      income,
      expenses,
      net: income - expenses,
    },
  };
}

export async function getGoalsData(yearMonth: string, year: number) {
  const { supabase, user } = await requireAuthenticatedUser();

  const [monthlyResult, yearlyResult] = await Promise.all([
    supabase
      .from("goals")
      .select("*")
      .eq("user_id", user.id)
      .eq("period", "monthly")
      .eq("target_period", yearMonth)
      .order("created_at", { ascending: false }),
    supabase
      .from("goals")
      .select("*")
      .eq("user_id", user.id)
      .eq("period", "yearly")
      .eq("target_period", String(year))
      .order("created_at", { ascending: false }),
  ]);

  if (monthlyResult.error) throw new Error(monthlyResult.error.message);
  if (yearlyResult.error) throw new Error(yearlyResult.error.message);

  const monthlyGoals = (monthlyResult.data ?? []).map(normalizeGoal);
  const yearlyGoals = (yearlyResult.data ?? []).map(normalizeGoal);

  return {
    monthlyGoals,
    yearlyGoals,
    monthlySummary: summarizeGoals(monthlyGoals),
    yearlySummary: summarizeGoals(yearlyGoals),
  };
}

export async function getAnalyticsData(year: number) {
  const { supabase, user } = await requireAuthenticatedUser();
  const { start, end } = getYearRange(year);
  const yearPrefix = String(year);

  const [txResult, goalsResult] = await Promise.all([
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .gte("occurred_on", start)
      .lte("occurred_on", end)
      .order("occurred_on", { ascending: true }),
    supabase
      .from("goals")
      .select("*")
      .eq("user_id", user.id)
      .like("target_period", `${yearPrefix}%`)
      .order("target_period", { ascending: true }),
  ]);

  if (txResult.error) throw new Error(txResult.error.message);
  if (goalsResult.error) throw new Error(goalsResult.error.message);

  const transactions = (txResult.data ?? []).map(normalizeTransaction);
  const goals = (goalsResult.data ?? []).map(normalizeGoal);

  const monthlyBuckets: MonthlyCashflowPoint[] = SHORT_MONTHS.map(
    (label, index) => ({
      month: label,
      monthIndex: index,
      monthKey: `${yearPrefix}-${String(index + 1).padStart(2, "0")}`,
      income: 0,
      expenses: 0,
      net: 0,
      savingsRate: 0,
    }),
  );

  const expenseByCategory = new Map<string, number>();
  let totalIncome = 0;
  let totalExpenses = 0;

  for (const tx of transactions) {
    const monthPart = Number.parseInt(tx.occurred_on.slice(5, 7), 10) - 1;
    const bucket = monthlyBuckets[monthPart];
    if (!bucket) continue;

    if (tx.type === "income") {
      bucket.income += tx.amount;
      totalIncome += tx.amount;
    } else {
      bucket.expenses += tx.amount;
      totalExpenses += tx.amount;
      expenseByCategory.set(
        tx.category,
        (expenseByCategory.get(tx.category) ?? 0) + tx.amount,
      );
    }
  }

  for (const bucket of monthlyBuckets) {
    bucket.net = bucket.income - bucket.expenses;
    bucket.savingsRate =
      bucket.income > 0
        ? Number((((bucket.income - bucket.expenses) / bucket.income) * 100).toFixed(1))
        : 0;
  }

  const sortedCategories = Array.from(expenseByCategory.entries()).sort(
    (a, b) => b[1] - a[1],
  );

  const expenseBreakdown: CategoryBreakdownPoint[] = sortedCategories.map(
    ([category, amount], index) => ({
      category,
      amount: Number(amount.toFixed(2)),
      percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
      color: CHART_CATEGORY_COLORS[index % CHART_CATEGORY_COLORS.length],
    }),
  );

  const monthlyGoals = goals.filter((g) => g.period === "monthly");
  const yearlyGoals = goals.filter((g) => g.period === "yearly");

  const financialGoals = goals.filter((g) => g.kind === "financial");
  const milestoneGoals = goals.filter((g) => g.kind === "milestone");

  return {
    year,
    totalIncome,
    totalExpenses,
    totalNet: totalIncome - totalExpenses,
    averageSavingsRate: computeSavingsRate(totalIncome, totalExpenses),
    transactionCount: transactions.length,
    monthlyCashflow: monthlyBuckets,
    expenseBreakdown,
    goalOverview: {
      overall: summarizeGoals(goals),
      monthly: summarizeGoals(monthlyGoals),
      yearly: summarizeGoals(yearlyGoals),
      financial: summarizeGoals(financialGoals),
      milestone: summarizeGoals(milestoneGoals),
    },
  };
}

function normalizeRecurring(row: RecurringTransaction): RecurringTransaction {
  return {
    ...row,
    amount: Number(row.amount),
  };
}

function normalizeLoan(row: Loan): Loan {
  return {
    ...row,
    principal_amount: Number(row.principal_amount),
    current_balance: Number(row.current_balance),
    interest_rate: Number(row.interest_rate),
    monthly_payment: Number(row.monthly_payment),
  };
}

export async function getRecurringData() {
  const { supabase, user } = await requireAuthenticatedUser();
  const sync = await syncDueAutomations(supabase, user.id);

  const { data, error } = await supabase
    .from("recurring_transactions")
    .select("*")
    .eq("user_id", user.id)
    .order("active", { ascending: false })
    .order("next_run_date", { ascending: true });

  if (error) {
    if (isMissingSchemaError(error)) {
      return {
        items: [] as RecurringTransaction[],
        setupRequired: true,
        summary: {
          activeCount: 0,
          incomeSourcesCount: 0,
          expenseRulesCount: 0,
          monthlyExpenses: 0,
          monthlyIncome: 0,
          netMonthly: 0,
        },
        incomeBreakdown: [] as {
          category: string;
          monthlyAmount: number;
          percentage: number;
        }[],
        postedOnLoad: 0,
      };
    }
    throw new Error(error.message);
  }

  const items = ((data ?? []) as RecurringTransaction[]).map(normalizeRecurring);
  let activeCount = 0;
  let incomeSourcesCount = 0;
  let expenseRulesCount = 0;
  let monthlyExpenses = 0;
  let monthlyIncome = 0;
  const incomeByCategory = new Map<string, number>();

  for (const item of items) {
    if (item.type === "income") {
      incomeSourcesCount += 1;
    } else {
      expenseRulesCount += 1;
    }
    if (!item.active) continue;
    activeCount += 1;
    const monthly = estimateMonthlyAmount(item.amount, item.frequency);
    if (item.type === "income") {
      monthlyIncome += monthly;
      incomeByCategory.set(
        item.category,
        (incomeByCategory.get(item.category) ?? 0) + monthly,
      );
    } else {
      monthlyExpenses += monthly;
    }
  }

  const incomeBreakdown = Array.from(incomeByCategory.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, monthlyAmount]) => ({
      category,
      monthlyAmount,
      percentage: monthlyIncome > 0 ? (monthlyAmount / monthlyIncome) * 100 : 0,
    }));

  return {
    items,
    setupRequired: sync.setupRequired,
    summary: {
      activeCount,
      incomeSourcesCount,
      expenseRulesCount,
      monthlyExpenses,
      monthlyIncome,
      netMonthly: monthlyIncome - monthlyExpenses,
    },
    incomeBreakdown,
    postedOnLoad: sync.recurringPosted,
  };
}

export async function getLoansData() {
  const { supabase, user } = await requireAuthenticatedUser();
  const sync = await syncDueAutomations(supabase, user.id);

  const { data, error } = await supabase
    .from("loans")
    .select("*")
    .eq("user_id", user.id)
    .order("status", { ascending: true })
    .order("next_payment_date", { ascending: true });

  if (error) {
    if (isMissingSchemaError(error)) {
      return {
        loans: [] as Loan[],
        setupRequired: true,
        summary: {
          activeCount: 0,
          autoPayCount: 0,
          totalPrincipal: 0,
          totalBalance: 0,
          totalPaid: 0,
          monthlyCommitment: 0,
          paidOffProgress: 0,
        },
        postedOnLoad: 0,
      };
    }
    throw new Error(error.message);
  }

  const loans = ((data ?? []) as Loan[]).map(normalizeLoan);
  let activeCount = 0;
  let autoPayCount = 0;
  let totalPrincipal = 0;
  let totalBalance = 0;
  let monthlyCommitment = 0;

  for (const loan of loans) {
    totalPrincipal += loan.principal_amount;
    totalBalance += loan.current_balance;
    if (loan.status === "active" && loan.current_balance > 0) {
      activeCount += 1;
      monthlyCommitment += loan.monthly_payment;
      if (loan.auto_pay) autoPayCount += 1;
    }
  }

  const totalPaid = Math.max(0, totalPrincipal - totalBalance);
  const paidOffProgress =
    totalPrincipal > 0 ? clampProgress(totalPaid, totalPrincipal) : 0;

  return {
    loans,
    setupRequired: sync.setupRequired,
    summary: {
      activeCount,
      autoPayCount,
      totalPrincipal,
      totalBalance,
      totalPaid,
      monthlyCommitment,
      paidOffProgress,
    },
    postedOnLoad: sync.loanPaymentsPosted,
  };
}

function normalizeSavingsAccount(row: SavingsAccount): SavingsAccount {
  return {
    ...row,
    current_balance: Number(row.current_balance),
    target_amount:
      row.target_amount !== null ? Number(row.target_amount) : null,
    interest_rate: Number(row.interest_rate),
    auto_save_amount: Number(row.auto_save_amount),
  };
}

function normalizeSavingsEntry(row: SavingsEntry): SavingsEntry {
  return {
    ...row,
    amount: Number(row.amount),
  };
}

export async function getSavingsData() {
  const { supabase, user } = await requireAuthenticatedUser();
  const sync = await syncDueAutomations(supabase, user.id);

  const [accountsRes, entriesRes] = await Promise.all([
    supabase
      .from("savings_accounts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("savings_entries")
      .select("*")
      .eq("user_id", user.id)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  if (accountsRes.error) {
    if (isMissingSchemaError(accountsRes.error)) {
      return {
        accounts: [] as SavingsAccount[],
        recentEntries: [] as (SavingsEntry & { accountName: string })[],
        setupRequired: true,
        summary: {
          accountCount: 0,
          autoSaveCount: 0,
          totalSaved: 0,
          totalTarget: 0,
          targetProgress: 0,
          monthlyAutoSave: 0,
          estimatedAnnualInterest: 0,
        },
        postedOnLoad: 0,
      };
    }

    throw new Error(accountsRes.error.message);
  }

  const accounts = ((accountsRes.data ?? []) as SavingsAccount[]).map(
    normalizeSavingsAccount,
  );
  const accountNameMap = new Map(accounts.map((acc) => [acc.id, acc.name]));

  const recentEntries = (
    entriesRes.error ? [] : ((entriesRes.data ?? []) as SavingsEntry[])
  )
    .map(normalizeSavingsEntry)
    .map((entry) => ({
      ...entry,
      accountName: accountNameMap.get(entry.savings_account_id) ?? "Savings fund",
    }));

  let totalSaved = 0;
  let totalTarget = 0;
  let targetedSaved = 0;
  let monthlyAutoSave = 0;
  let estimatedAnnualInterest = 0;
  let autoSaveCount = 0;

  for (const account of accounts) {
    totalSaved += account.current_balance;
    if (account.target_amount !== null && account.target_amount > 0) {
      totalTarget += account.target_amount;
      targetedSaved += Math.min(account.current_balance, account.target_amount);
    }
    if (account.interest_rate > 0) {
      estimatedAnnualInterest +=
        account.current_balance * (account.interest_rate / 100);
    }
    if (
      account.auto_save_enabled &&
      account.auto_save_amount > 0 &&
      account.auto_save_frequency
    ) {
      autoSaveCount += 1;
      monthlyAutoSave += estimateMonthlyAmount(
        account.auto_save_amount,
        account.auto_save_frequency,
      );
    }
  }

  return {
    accounts,
    recentEntries,
    setupRequired: sync.savingsSetupRequired,
    summary: {
      accountCount: accounts.length,
      autoSaveCount,
      totalSaved,
      totalTarget,
      targetProgress:
        totalTarget > 0 ? clampProgress(targetedSaved, totalTarget) : 0,
      monthlyAutoSave,
      estimatedAnnualInterest,
    },
    postedOnLoad: sync.savingsDepositsPosted,
  };
}

export async function getNotesData() {
  const { supabase, user } = await requireAuthenticatedUser();
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error && !isMissingSchemaError(error)) {
    throw new Error(error.message);
  }

  return {
    notes: (data ?? []) as Note[],
    setupRequired: Boolean(error && isMissingSchemaError(error)),
  };
}

export async function getTasksData() {
  const { supabase, user } = await requireAuthenticatedUser();
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("user_id", user.id)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error && !isMissingSchemaError(error)) {
    throw new Error(error.message);
  }

  return {
    tasks: (data ?? []) as Task[],
    setupRequired: Boolean(error && isMissingSchemaError(error)),
  };
}

export async function getCalendarData(yearMonth: string) {
  const { supabase, user } = await requireAuthenticatedUser();
  const { start, end } = getMonthRange(yearMonth);
  const [eventsResult, tasksResult, notesResult] = await Promise.all([
    supabase
      .from("calendar_events")
      .select("*")
      .eq("user_id", user.id)
      .gte("event_date", start)
      .lte("event_date", end)
      .order("event_date", { ascending: true }),
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", user.id)
      .gte("due_date", start)
      .lte("due_date", end)
      .order("due_date", { ascending: true }),
    supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)
      .gte("note_date", start)
      .lte("note_date", end)
      .order("note_date", { ascending: true }),
  ]);

  const results = [eventsResult, tasksResult, notesResult];
  for (const result of results) {
    if (result.error && !isMissingSchemaError(result.error)) {
      throw new Error(result.error.message);
    }
  }

  return {
    events: (eventsResult.data ?? []) as CalendarEvent[],
    tasks: (tasksResult.data ?? []) as Task[],
    notes: (notesResult.data ?? []) as Note[],
    setupRequired: results.some(
      (result) => result.error && isMissingSchemaError(result.error),
    ),
  };
}
