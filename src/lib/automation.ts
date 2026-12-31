import type { createClient } from "@/lib/supabase/server";
import { RECURRING_FREQUENCIES } from "@/lib/constants";
import { getTodayISO } from "@/lib/utils";
import type {
  Loan,
  RecurringFrequency,
  RecurringTransaction,
  SavingsAccount,
} from "@/types/database";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

interface PostgrestLikeError {
  code?: string;
  message?: string;
}

const MAX_CATCHUP_PER_ITEM = 24;

export function isMissingSchemaError(error: PostgrestLikeError | null | undefined): boolean {
  if (!error) return false;
  if (
    error.code === "42P01" ||
    error.code === "42703" ||
    error.code === "PGRST205" ||
    error.code === "PGRST204"
  ) {
    return true;
  }
  const msg = (error.message ?? "").toLowerCase();
  return (
    msg.includes("does not exist") ||
    msg.includes("could not find the table") ||
    msg.includes("schema cache")
  );
}

function parseISODate(isoDate: string): { year: number; month: number; day: number } {
  const [y, m, d] = isoDate.split("-").map((part) => Number.parseInt(part, 10));
  return { year: y, month: m, day: d };
}

function formatISODate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function advanceScheduleDate(
  isoDate: string,
  frequency: RecurringFrequency,
  anchorDay?: number | null,
): string {
  const { year, month, day } = parseISODate(isoDate);

  if (frequency === "weekly" || frequency === "biweekly") {
    const deltaDays = frequency === "weekly" ? 7 : 14;
    const next = new Date(year, month - 1, day + deltaDays);
    return formatISODate(
      next.getFullYear(),
      next.getMonth() + 1,
      next.getDate(),
    );
  }

  if (frequency === "semimonthly") {
    const anchor = Math.max(1, Math.min(31, anchorDay ?? day));
    const firstDay = anchor <= 15 ? anchor : Math.max(1, anchor - 15);
    const secondDay = anchor <= 15 ? Math.min(31, anchor + 15) : anchor;
    const currentMonthSecond = Math.min(secondDay, daysInMonth(year, month));

    if (day < currentMonthSecond) {
      return formatISODate(year, month, currentMonthSecond);
    }

    const nextMonthDate = new Date(year, month, 1);
    const targetYear = nextMonthDate.getFullYear();
    const targetMonth = nextMonthDate.getMonth() + 1;
    const nextMonthFirst = Math.min(
      firstDay,
      daysInMonth(targetYear, targetMonth),
    );
    return formatISODate(targetYear, targetMonth, nextMonthFirst);
  }

  if (frequency === "monthly") {
    const nextMonthDate = new Date(year, month, 1); // month is 1-indexed, so this is +1 month
    const targetYear = nextMonthDate.getFullYear();
    const targetMonth = nextMonthDate.getMonth() + 1;
    const targetDay = anchorDay ?? day;
    const clampedDay = Math.min(targetDay, daysInMonth(targetYear, targetMonth));
    return formatISODate(targetYear, targetMonth, clampedDay);
  }

  // yearly
  const targetYear = year + 1;
  const targetDay = anchorDay ?? day;
  const clampedDay = Math.min(targetDay, daysInMonth(targetYear, month));
  return formatISODate(targetYear, month, clampedDay);
}

export function computeNextDueDateForDay(
  dueDay: number,
  fromDate = getTodayISO(),
): string {
  const { year, month, day } = parseISODate(fromDate);
  const safeDay = Math.max(1, Math.min(31, Math.round(dueDay)));
  const currentMonthDue = Math.min(safeDay, daysInMonth(year, month));

  if (currentMonthDue >= day) {
    return formatISODate(year, month, currentMonthDue);
  }

  const nextMonthDate = new Date(year, month, 1);
  const nextYear = nextMonthDate.getFullYear();
  const nextMonth = nextMonthDate.getMonth() + 1;
  const nextMonthDue = Math.min(safeDay, daysInMonth(nextYear, nextMonth));
  return formatISODate(nextYear, nextMonth, nextMonthDue);
}

export function estimateMonthlyAmount(
  amount: number,
  frequency: RecurringFrequency,
): number {
  const meta = RECURRING_FREQUENCIES.find((item) => item.value === frequency);
  return amount * (meta?.monthlyMultiplier ?? 1);
}

export function getFrequencyLabel(frequency: RecurringFrequency): string {
  return (
    RECURRING_FREQUENCIES.find((item) => item.value === frequency)?.label ??
    frequency
  );
}

export function getFrequencyShortLabel(frequency: RecurringFrequency): string {
  return (
    RECURRING_FREQUENCIES.find((item) => item.value === frequency)?.shortLabel ??
    ""
  );
}

export function computeLoanPaymentSplit(
  balance: number,
  interestRateApr: number,
  paymentAmount: number,
): {
  interestPortion: number;
  principalPortion: number;
  totalCharged: number;
  nextBalance: number;
} {
  const safeBalance = Math.max(0, Number(balance) || 0);
  const safeRate = Math.max(0, Number(interestRateApr) || 0);
  const safePayment = Math.max(0, Number(paymentAmount) || 0);

  if (safeBalance <= 0) {
    return {
      interestPortion: 0,
      principalPortion: 0,
      totalCharged: 0,
      nextBalance: 0,
    };
  }

  const monthlyRate = safeRate / 100 / 12;
  const interestPortion = Number((safeBalance * monthlyRate).toFixed(2));
  const payoffTotal = Number((safeBalance + interestPortion).toFixed(2));
  const totalCharged = Number(Math.min(safePayment, payoffTotal).toFixed(2));
  const principalPortion = Number(
    Math.max(0, Math.min(safeBalance, totalCharged - interestPortion)).toFixed(2),
  );
  const nextBalance = Number(
    Math.max(0, safeBalance - principalPortion).toFixed(2),
  );

  return {
    interestPortion,
    principalPortion,
    totalCharged,
    nextBalance,
  };
}

export function estimateLoanPayoffMonths(
  balance: number,
  interestRateApr: number,
  monthlyPayment: number,
): number | null {
  if (balance <= 0) return 0;
  if (monthlyPayment <= 0) return null;

  const monthlyRate = interestRateApr / 100 / 12;
  if (monthlyRate <= 0) {
    return Math.ceil(balance / monthlyPayment);
  }

  const monthlyInterest = balance * monthlyRate;
  if (monthlyPayment <= monthlyInterest) {
    return null;
  }

  const months =
    -Math.log(1 - (balance * monthlyRate) / monthlyPayment) /
    Math.log(1 + monthlyRate);
  if (!Number.isFinite(months) || months <= 0) return null;
  return Math.ceil(months);
}

export function formatOrdinalDay(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export interface SyncAutomationsResult {
  recurringPosted: number;
  loanPaymentsPosted: number;
  savingsDepositsPosted: number;
  setupRequired: boolean;
  savingsSetupRequired: boolean;
}

/**
 * Idempotently posts any due recurring transactions, auto-pay loan charges,
 * and auto-save deposits up through today. Safe to call on page loads.
 */
export async function syncDueAutomations(
  supabase: ServerSupabaseClient,
  userId: string,
): Promise<SyncAutomationsResult> {
  const today = getTodayISO();
  let recurringPosted = 0;
  let loanPaymentsPosted = 0;
  let savingsDepositsPosted = 0;
  let savingsSetupRequired = false;

  // 1. Recurring transactions
  const recurringRes = await supabase
    .from("recurring_transactions")
    .select("*")
    .eq("user_id", userId)
    .eq("active", true)
    .lte("next_run_date", today)
    .order("next_run_date", { ascending: true });

  if (recurringRes.error) {
    if (isMissingSchemaError(recurringRes.error)) {
      return {
        recurringPosted: 0,
        loanPaymentsPosted: 0,
        savingsDepositsPosted: 0,
        setupRequired: true,
        savingsSetupRequired: true,
      };
    }
    console.error("Failed to load due recurring transactions:", recurringRes.error.message);
  } else {
    const dueRules = (recurringRes.data ?? []) as RecurringTransaction[];

    for (const rule of dueRules) {
      let currentDue = rule.next_run_date;
      let active = rule.active;
      let postedAny = false;
      let iterations = 0;

      while (currentDue <= today && active && iterations < MAX_CATCHUP_PER_ITEM) {
        if (rule.end_date && currentDue > rule.end_date) {
          active = false;
          break;
        }

        const { error: insertError } = await supabase
          .from("transactions")
          .insert({
            user_id: userId,
            type: rule.type,
            amount: Number(Number(rule.amount).toFixed(2)),
            category: rule.category,
            description: rule.description,
            notes: rule.notes,
            occurred_on: currentDue,
            recurring_id: rule.id,
            is_auto: true,
          });

        if (insertError) {
          if (insertError.code === "23505") {
            // Already posted for this date — safe to advance.
          } else if (isMissingSchemaError(insertError)) {
            return {
              recurringPosted,
              loanPaymentsPosted,
              savingsDepositsPosted,
              setupRequired: true,
              savingsSetupRequired: true,
            };
          } else {
            console.error(
              "Failed to post recurring transaction:",
              rule.id,
              insertError.message,
            );
            break;
          }
        } else {
          recurringPosted += 1;
          postedAny = true;
        }

        currentDue = advanceScheduleDate(
          currentDue,
          rule.frequency,
          rule.anchor_day ?? parseISODate(rule.start_date).day,
        );
        if (rule.end_date && currentDue > rule.end_date) {
          active = false;
        }
        iterations += 1;
      }

      if (currentDue !== rule.next_run_date || active !== rule.active) {
        const updatePayload: {
          next_run_date: string;
          active: boolean;
          last_run_at?: string;
        } = {
          next_run_date: currentDue,
          active,
        };
        if (postedAny) {
          updatePayload.last_run_at = new Date().toISOString();
        }
        await supabase
          .from("recurring_transactions")
          .update(updatePayload)
          .eq("id", rule.id)
          .eq("user_id", userId);
      }
    }
  }

  // 2. Auto-pay loans
  const loansRes = await supabase
    .from("loans")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "active")
    .eq("auto_pay", true)
    .lte("next_payment_date", today)
    .order("next_payment_date", { ascending: true });

  if (loansRes.error) {
    if (isMissingSchemaError(loansRes.error)) {
      return {
        recurringPosted,
        loanPaymentsPosted: 0,
        savingsDepositsPosted: 0,
        setupRequired: true,
        savingsSetupRequired: true,
      };
    }
    console.error("Failed to load due auto-pay loans:", loansRes.error.message);
  } else {
    const dueLoans = (loansRes.data ?? []) as Loan[];

    for (const loan of dueLoans) {
      let currentDue = loan.next_payment_date;
      let balance = Number(loan.current_balance);
      let status: "active" | "paid_off" = balance <= 0 ? "paid_off" : loan.status;
      let iterations = 0;

      while (
        currentDue <= today &&
        status === "active" &&
        balance > 0 &&
        iterations < MAX_CATCHUP_PER_ITEM
      ) {
        const split = computeLoanPaymentSplit(
          balance,
          Number(loan.interest_rate),
          Number(loan.monthly_payment),
        );

        const noteParts = [`Auto-payment for ${loan.name}`];
        if (loan.lender) noteParts.push(`(${loan.lender})`);
        if (Number(loan.interest_rate) > 0) {
          noteParts.push(
            `— Principal ₱${split.principalPortion.toFixed(2)}, Interest ₱${split.interestPortion.toFixed(2)}`,
          );
        }

        const { error: insertError } = await supabase
          .from("transactions")
          .insert({
            user_id: userId,
            type: "expense",
            amount: split.totalCharged,
            category: loan.category || "Debt & Loans",
            description: `${loan.name} payment`,
            notes: noteParts.join(" "),
            occurred_on: currentDue,
            loan_id: loan.id,
            is_auto: true,
          });

        if (insertError) {
          if (insertError.code === "23505") {
            // Already posted by a concurrent request — advance date only, do NOT double-deduct balance.
          } else if (isMissingSchemaError(insertError)) {
            return {
              recurringPosted,
              loanPaymentsPosted,
              savingsDepositsPosted,
              setupRequired: true,
              savingsSetupRequired: true,
            };
          } else {
            console.error(
              "Failed to post auto-pay loan charge:",
              loan.id,
              insertError.message,
            );
            break;
          }
        } else {
          balance = split.nextBalance;
          if (balance <= 0) {
            status = "paid_off";
          }
          loanPaymentsPosted += 1;
        }

        currentDue = advanceScheduleDate(currentDue, "monthly", loan.due_day);
        iterations += 1;
      }

      if (
        currentDue !== loan.next_payment_date ||
        balance !== Number(loan.current_balance) ||
        status !== loan.status
      ) {
        await supabase
          .from("loans")
          .update({
            next_payment_date: currentDue,
            current_balance: balance,
            status,
          })
          .eq("id", loan.id)
          .eq("user_id", userId);
      }
    }
  }

  // 3. Auto-save deposits
  const savingsRes = await supabase
    .from("savings_accounts")
    .select("*")
    .eq("user_id", userId)
    .eq("auto_save_enabled", true)
    .gt("auto_save_amount", 0)
    .lte("next_auto_save_date", today)
    .order("next_auto_save_date", { ascending: true });

  if (savingsRes.error) {
    if (isMissingSchemaError(savingsRes.error)) {
      savingsSetupRequired = true;
    } else {
      console.error("Failed to load due auto-save accounts:", savingsRes.error.message);
    }
  } else {
    const dueAccounts = (savingsRes.data ?? []) as SavingsAccount[];

    for (const account of dueAccounts) {
      if (!account.auto_save_frequency || !account.next_auto_save_date) {
        continue;
      }

      let currentDue = account.next_auto_save_date;
      let balance = Number(account.current_balance);
      const amount = Number(Number(account.auto_save_amount).toFixed(2));
      const anchor =
        account.anchor_day ?? parseISODate(account.next_auto_save_date).day;
      let iterations = 0;

      while (currentDue <= today && iterations < MAX_CATCHUP_PER_ITEM) {
        const { error: insertError } = await supabase
          .from("savings_entries")
          .insert({
            user_id: userId,
            savings_account_id: account.id,
            kind: "deposit",
            amount,
            occurred_on: currentDue,
            notes: `Auto-save to ${account.name}`,
            is_auto: true,
          });

        if (insertError) {
          if (insertError.code === "23505") {
            // Already posted for this date — advance date only.
          } else if (isMissingSchemaError(insertError)) {
            savingsSetupRequired = true;
            break;
          } else {
            console.error(
              "Failed to post auto-save deposit:",
              account.id,
              insertError.message,
            );
            break;
          }
        } else {
          balance = Number((balance + amount).toFixed(2));
          savingsDepositsPosted += 1;
        }

        currentDue = advanceScheduleDate(
          currentDue,
          account.auto_save_frequency,
          anchor,
        );
        iterations += 1;
      }

      if (
        currentDue !== account.next_auto_save_date ||
        balance !== Number(account.current_balance)
      ) {
        await supabase
          .from("savings_accounts")
          .update({
            next_auto_save_date: currentDue,
            current_balance: balance,
          })
          .eq("id", account.id)
          .eq("user_id", userId);
      }
    }
  }

  return {
    recurringPosted,
    loanPaymentsPosted,
    savingsDepositsPosted,
    setupRequired: false,
    savingsSetupRequired,
  };
}
