"use server";

import { revalidatePath } from "next/cache";
import {
  advanceScheduleDate,
  computeLoanPaymentSplit,
  isMissingSchemaError,
  syncDueAutomations,
} from "@/lib/automation";
import { createClient } from "@/lib/supabase/server";
import { getTodayISO } from "@/lib/utils";
import { loanPaymentSchema, loanSchema } from "@/lib/validation";
import type { ActionResult, Loan, LoanStatus } from "@/types/database";

function revalidateLoanRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/analytics");
  revalidatePath("/loans");
}

function normalize(row: Loan): Loan {
  return {
    ...row,
    principal_amount: Number(row.principal_amount),
    current_balance: Number(row.current_balance),
    interest_rate: Number(row.interest_rate),
    monthly_payment: Number(row.monthly_payment),
  };
}

export async function createLoanAction(
  payload: unknown,
): Promise<ActionResult<{ loan: Loan; postedCount: number }>> {
  const parsed = loanSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the loan details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to add loans." };
  }

  const currentBalance = Number(parsed.data.current_balance.toFixed(2));
  const status: LoanStatus = currentBalance <= 0 ? "paid_off" : "active";

  const { data, error } = await supabase
    .from("loans")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      lender: parsed.data.lender,
      principal_amount: Number(parsed.data.principal_amount.toFixed(2)),
      current_balance: currentBalance,
      interest_rate: Number(parsed.data.interest_rate.toFixed(2)),
      monthly_payment: Number(parsed.data.monthly_payment.toFixed(2)),
      due_day: parsed.data.due_day,
      next_payment_date: parsed.data.next_payment_date,
      auto_pay: parsed.data.auto_pay,
      category: parsed.data.category,
      status,
      notes: parsed.data.notes,
    })
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: isMissingSchemaError(error)
        ? "Database migration required. Run supabase/migrations/20270102000000_recurring_and_loans.sql in Supabase SQL Editor."
        : (error?.message ?? "Could not create loan."),
    };
  }

  let postedCount = 0;
  if (
    parsed.data.auto_pay &&
    status === "active" &&
    parsed.data.next_payment_date <= getTodayISO()
  ) {
    const sync = await syncDueAutomations(supabase, user.id);
    postedCount = sync.loanPaymentsPosted;
  }

  revalidateLoanRoutes();
  return {
    success: true,
    data: { loan: normalize(data as Loan), postedCount },
  };
}

export async function updateLoanAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<Loan>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid loan identifier." };
  }

  const parsed = loanSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the loan details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to update loans." };
  }

  const currentBalance = Number(parsed.data.current_balance.toFixed(2));
  const status: LoanStatus = currentBalance <= 0 ? "paid_off" : "active";

  const { data, error } = await supabase
    .from("loans")
    .update({
      name: parsed.data.name,
      lender: parsed.data.lender,
      principal_amount: Number(parsed.data.principal_amount.toFixed(2)),
      current_balance: currentBalance,
      interest_rate: Number(parsed.data.interest_rate.toFixed(2)),
      monthly_payment: Number(parsed.data.monthly_payment.toFixed(2)),
      due_day: parsed.data.due_day,
      next_payment_date: parsed.data.next_payment_date,
      auto_pay: parsed.data.auto_pay,
      category: parsed.data.category,
      status,
      notes: parsed.data.notes,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update loan.",
    };
  }

  revalidateLoanRoutes();
  return { success: true, data: normalize(data as Loan) };
}

export async function toggleLoanAutoPayAction(
  id: string,
  autoPay: boolean,
): Promise<ActionResult<Loan>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid loan identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to update loans." };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("loans")
    .select("next_payment_date, due_day")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Loan not found." };
  }

  const current = existing as Pick<Loan, "next_payment_date" | "due_day">;
  let nextPaymentDate = current.next_payment_date;

  if (autoPay) {
    const today = getTodayISO();
    let safety = 0;
    while (nextPaymentDate < today && safety < 120) {
      nextPaymentDate = advanceScheduleDate(
        nextPaymentDate,
        "monthly",
        current.due_day,
      );
      safety += 1;
    }
  }

  const { data, error } = await supabase
    .from("loans")
    .update({
      auto_pay: autoPay,
      next_payment_date: nextPaymentDate,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update auto-pay setting.",
    };
  }

  revalidateLoanRoutes();
  return { success: true, data: normalize(data as Loan) };
}

export async function recordLoanPaymentAction(
  payload: unknown,
): Promise<ActionResult<Loan>> {
  const parsed = loanPaymentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the payment details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to log payments." };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("loans")
    .select("*")
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Loan not found." };
  }

  const loan = normalize(existing as Loan);
  const split = computeLoanPaymentSplit(
    loan.current_balance,
    loan.interest_rate,
    parsed.data.amount,
  );
  const nextStatus: LoanStatus = split.nextBalance <= 0 ? "paid_off" : "active";
  const nextPaymentDate = parsed.data.advance_due_date
    ? advanceScheduleDate(loan.next_payment_date, "monthly", loan.due_day)
    : loan.next_payment_date;

  if (parsed.data.record_transaction && split.totalCharged > 0) {
    const noteParts: string[] = [];
    if (parsed.data.notes) {
      noteParts.push(parsed.data.notes);
    } else {
      noteParts.push(`Payment for ${loan.name}`);
      if (loan.lender) noteParts.push(`(${loan.lender})`);
    }
    if (loan.interest_rate > 0) {
      noteParts.push(
        `— Principal ₱${split.principalPortion.toFixed(2)}, Interest ₱${split.interestPortion.toFixed(2)}`,
      );
    }

    const { error: txError } = await supabase.from("transactions").insert({
      user_id: user.id,
      type: "expense",
      amount: split.totalCharged,
      category: loan.category || "Debt & Loans",
      description: `${loan.name} payment`,
      notes: noteParts.join(" "),
      occurred_on: parsed.data.occurred_on,
      loan_id: loan.id,
      is_auto: false,
    });

    if (txError) {
      return { success: false, error: txError.message };
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("loans")
    .update({
      current_balance: split.nextBalance,
      status: nextStatus,
      next_payment_date: nextPaymentDate,
    })
    .eq("id", loan.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (updateError || !updated) {
    return {
      success: false,
      error: updateError?.message ?? "Could not update loan balance.",
    };
  }

  revalidateLoanRoutes();
  return { success: true, data: normalize(updated as Loan) };
}

export async function deleteLoanAction(id: string): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid loan identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to delete loans." };
  }

  const { error } = await supabase
    .from("loans")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateLoanRoutes();
  return { success: true };
}
