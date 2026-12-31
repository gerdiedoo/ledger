"use server";

import { revalidatePath } from "next/cache";
import {
  advanceScheduleDate,
  isMissingSchemaError,
  syncDueAutomations,
} from "@/lib/automation";
import { createClient } from "@/lib/supabase/server";
import { getTodayISO } from "@/lib/utils";
import { recurringSchema } from "@/lib/validation";
import type { ActionResult, RecurringTransaction } from "@/types/database";

function revalidateRecurringRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/analytics");
  revalidatePath("/recurring");
}

function normalize(row: RecurringTransaction): RecurringTransaction {
  return {
    ...row,
    amount: Number(row.amount),
  };
}

function extractDayOfMonth(isoDate: string): number {
  const day = Number.parseInt(isoDate.slice(8, 10), 10);
  return Number.isFinite(day) ? Math.max(1, Math.min(31, day)) : 1;
}

export async function createRecurringAction(
  payload: unknown,
): Promise<ActionResult<{ item: RecurringTransaction; postedCount: number }>> {
  const parsed = recurringSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the recurring transaction details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to add recurring transactions.",
    };
  }

  const anchorDay = extractDayOfMonth(parsed.data.start_date);

  const { data, error } = await supabase
    .from("recurring_transactions")
    .insert({
      user_id: user.id,
      type: parsed.data.type,
      amount: Number(parsed.data.amount.toFixed(2)),
      category: parsed.data.category,
      description: parsed.data.description,
      notes: parsed.data.notes,
      frequency: parsed.data.frequency,
      start_date: parsed.data.start_date,
      next_run_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      anchor_day: anchorDay,
      active: parsed.data.active,
    })
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: isMissingSchemaError(error)
        ? "Database migration required. Run supabase/migrations/20270102000000_recurring_and_loans.sql in Supabase SQL Editor."
        : (error?.message ?? "Could not create recurring transaction."),
    };
  }

  let postedCount = 0;
  if (parsed.data.active && parsed.data.start_date <= getTodayISO()) {
    const sync = await syncDueAutomations(supabase, user.id);
    postedCount = sync.recurringPosted;
  }

  revalidateRecurringRoutes();
  return {
    success: true,
    data: { item: normalize(data as RecurringTransaction), postedCount },
  };
}

export async function updateRecurringAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<RecurringTransaction>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid recurring transaction identifier." };
  }

  const parsed = recurringSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the recurring transaction details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to update recurring transactions.",
    };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("recurring_transactions")
    .select("start_date, next_run_date, frequency")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Recurring transaction not found." };
  }

  const current = existing as Pick<
    RecurringTransaction,
    "start_date" | "next_run_date" | "frequency"
  >;
  const anchorDay = extractDayOfMonth(parsed.data.start_date);
  let nextRunDate = current.next_run_date;

  if (
    parsed.data.start_date !== current.start_date &&
    parsed.data.start_date > nextRunDate
  ) {
    nextRunDate = parsed.data.start_date;
  } else if (parsed.data.start_date > getTodayISO()) {
    nextRunDate = parsed.data.start_date;
  }

  const { data, error } = await supabase
    .from("recurring_transactions")
    .update({
      type: parsed.data.type,
      amount: Number(parsed.data.amount.toFixed(2)),
      category: parsed.data.category,
      description: parsed.data.description,
      notes: parsed.data.notes,
      frequency: parsed.data.frequency,
      start_date: parsed.data.start_date,
      next_run_date: nextRunDate,
      end_date: parsed.data.end_date,
      anchor_day: anchorDay,
      active: parsed.data.active,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update recurring transaction.",
    };
  }

  revalidateRecurringRoutes();
  return { success: true, data: normalize(data as RecurringTransaction) };
}

export async function toggleRecurringActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult<RecurringTransaction>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid recurring transaction identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to update recurring transactions.",
    };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("recurring_transactions")
    .select("next_run_date, frequency, anchor_day, start_date, end_date")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Recurring transaction not found." };
  }

  const current = existing as Pick<
    RecurringTransaction,
    "next_run_date" | "frequency" | "anchor_day" | "start_date" | "end_date"
  >;
  let nextRunDate = current.next_run_date;

  // When resuming a paused schedule whose next run fell in the past,
  // fast-forward to the next upcoming date so we don't dump skipped months.
  if (active) {
    const today = getTodayISO();
    const anchor = current.anchor_day ?? extractDayOfMonth(current.start_date);
    let safety = 0;
    while (nextRunDate < today && safety < 120) {
      nextRunDate = advanceScheduleDate(nextRunDate, current.frequency, anchor);
      safety += 1;
    }
    if (current.end_date && nextRunDate > current.end_date) {
      return {
        success: false,
        error: "This schedule's end date has already passed. Edit the end date to resume.",
      };
    }
  }

  const { data, error } = await supabase
    .from("recurring_transactions")
    .update({
      active,
      next_run_date: nextRunDate,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update schedule status.",
    };
  }

  revalidateRecurringRoutes();
  return { success: true, data: normalize(data as RecurringTransaction) };
}

export async function postRecurringNowAction(
  id: string,
): Promise<ActionResult<{ postedDate: string }>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid recurring transaction identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to post transactions." };
  }

  const { data: rule, error: fetchError } = await supabase
    .from("recurring_transactions")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !rule) {
    return { success: false, error: "Recurring transaction not found." };
  }

  const item = rule as RecurringTransaction;
  const today = getTodayISO();

  const { error: insertError } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: item.type,
    amount: Number(Number(item.amount).toFixed(2)),
    category: item.category,
    description: item.description,
    notes: item.notes,
    occurred_on: today,
    recurring_id: item.id,
    is_auto: false,
  });

  if (insertError) {
    return { success: false, error: insertError.message };
  }

  await supabase
    .from("recurring_transactions")
    .update({ last_run_at: new Date().toISOString() })
    .eq("id", item.id)
    .eq("user_id", user.id);

  revalidateRecurringRoutes();
  return { success: true, data: { postedDate: today } };
}

export async function syncAutomationsAction(): Promise<
  ActionResult<{ recurringPosted: number; loanPaymentsPosted: number }>
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in." };
  }

  const result = await syncDueAutomations(supabase, user.id);
  if (result.setupRequired) {
    return {
      success: false,
      error:
        "Database migration required. Run supabase/migrations/20270102000000_recurring_and_loans.sql in Supabase SQL Editor.",
    };
  }

  revalidateRecurringRoutes();
  revalidatePath("/loans");
  return {
    success: true,
    data: {
      recurringPosted: result.recurringPosted,
      loanPaymentsPosted: result.loanPaymentsPosted,
    },
  };
}

export async function deleteRecurringAction(id: string): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid recurring transaction identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to delete recurring transactions.",
    };
  }

  const { error } = await supabase
    .from("recurring_transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateRecurringRoutes();
  return { success: true };
}
