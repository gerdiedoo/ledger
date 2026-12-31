"use server";

import { revalidatePath } from "next/cache";
import {
  advanceScheduleDate,
  isMissingSchemaError,
  syncDueAutomations,
} from "@/lib/automation";
import { createClient } from "@/lib/supabase/server";
import { getTodayISO } from "@/lib/utils";
import { savingsAccountSchema, savingsEntrySchema } from "@/lib/validation";
import type { ActionResult, SavingsAccount } from "@/types/database";

function revalidateSavingsRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/savings");
  revalidatePath("/transactions");
  revalidatePath("/analytics");
}

function normalizeAccount(row: SavingsAccount): SavingsAccount {
  return {
    ...row,
    current_balance: Number(row.current_balance),
    target_amount:
      row.target_amount !== null ? Number(row.target_amount) : null,
    interest_rate: Number(row.interest_rate),
    auto_save_amount: Number(row.auto_save_amount),
  };
}

function extractDayOfMonth(isoDate: string | null): number | null {
  if (!isoDate) return null;
  const day = Number.parseInt(isoDate.slice(8, 10), 10);
  return Number.isFinite(day) ? Math.max(1, Math.min(31, day)) : null;
}

export async function createSavingsAccountAction(
  payload: unknown,
): Promise<ActionResult<{ account: SavingsAccount; postedCount: number }>> {
  const parsed = savingsAccountSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the savings account details.",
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
      error: "You must be signed in to add savings accounts.",
    };
  }

  const anchorDay = extractDayOfMonth(parsed.data.next_auto_save_date);

  const { data, error } = await supabase
    .from("savings_accounts")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      institution: parsed.data.institution,
      current_balance: Number(parsed.data.current_balance.toFixed(2)),
      target_amount:
        parsed.data.target_amount !== null
          ? Number(parsed.data.target_amount.toFixed(2))
          : null,
      interest_rate: Number(parsed.data.interest_rate.toFixed(2)),
      auto_save_enabled: parsed.data.auto_save_enabled,
      auto_save_amount: Number(parsed.data.auto_save_amount.toFixed(2)),
      auto_save_frequency: parsed.data.auto_save_frequency,
      next_auto_save_date: parsed.data.auto_save_enabled
        ? parsed.data.next_auto_save_date
        : parsed.data.next_auto_save_date,
      anchor_day: anchorDay,
      notes: parsed.data.notes,
    })
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: isMissingSchemaError(error)
        ? "Database migration required. Run supabase/migrations/20270104000000_savings.sql in Supabase SQL Editor."
        : (error?.message ?? "Could not create savings account."),
    };
  }

  let postedCount = 0;
  if (
    parsed.data.auto_save_enabled &&
    parsed.data.next_auto_save_date &&
    parsed.data.next_auto_save_date <= getTodayISO()
  ) {
    const sync = await syncDueAutomations(supabase, user.id);
    postedCount = sync.savingsDepositsPosted;
  }

  revalidateSavingsRoutes();
  return {
    success: true,
    data: { account: normalizeAccount(data as SavingsAccount), postedCount },
  };
}

export async function updateSavingsAccountAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<SavingsAccount>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid savings account identifier." };
  }

  const parsed = savingsAccountSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the savings account details.",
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
      error: "You must be signed in to update savings accounts.",
    };
  }

  const anchorDay = extractDayOfMonth(parsed.data.next_auto_save_date);

  const { data, error } = await supabase
    .from("savings_accounts")
    .update({
      name: parsed.data.name,
      institution: parsed.data.institution,
      current_balance: Number(parsed.data.current_balance.toFixed(2)),
      target_amount:
        parsed.data.target_amount !== null
          ? Number(parsed.data.target_amount.toFixed(2))
          : null,
      interest_rate: Number(parsed.data.interest_rate.toFixed(2)),
      auto_save_enabled: parsed.data.auto_save_enabled,
      auto_save_amount: Number(parsed.data.auto_save_amount.toFixed(2)),
      auto_save_frequency: parsed.data.auto_save_frequency,
      next_auto_save_date: parsed.data.next_auto_save_date,
      anchor_day: anchorDay,
      notes: parsed.data.notes,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update savings account.",
    };
  }

  revalidateSavingsRoutes();
  return { success: true, data: normalizeAccount(data as SavingsAccount) };
}

export async function toggleSavingsAutoSaveAction(
  id: string,
  enabled: boolean,
): Promise<ActionResult<SavingsAccount>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid savings account identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to update savings accounts.",
    };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("savings_accounts")
    .select(
      "auto_save_amount, auto_save_frequency, next_auto_save_date, anchor_day",
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Savings account not found." };
  }

  const current = existing as Pick<
    SavingsAccount,
    | "auto_save_amount"
    | "auto_save_frequency"
    | "next_auto_save_date"
    | "anchor_day"
  >;

  if (
    enabled &&
    (Number(current.auto_save_amount) <= 0 || !current.auto_save_frequency)
  ) {
    return {
      success: false,
      error: "Edit this savings fund to set an auto-save amount and schedule first.",
    };
  }

  let nextDate = current.next_auto_save_date;
  if (enabled && current.auto_save_frequency) {
    const today = getTodayISO();
    if (!nextDate) {
      nextDate = today;
    } else {
      const anchor = current.anchor_day ?? extractDayOfMonth(nextDate) ?? 1;
      let safety = 0;
      while (nextDate < today && safety < 120) {
        nextDate = advanceScheduleDate(
          nextDate,
          current.auto_save_frequency,
          anchor,
        );
        safety += 1;
      }
    }
  }

  const { data, error } = await supabase
    .from("savings_accounts")
    .update({
      auto_save_enabled: enabled,
      next_auto_save_date: nextDate,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update auto-save setting.",
    };
  }

  revalidateSavingsRoutes();
  return { success: true, data: normalizeAccount(data as SavingsAccount) };
}

export async function recordSavingsEntryAction(
  payload: unknown,
): Promise<ActionResult<SavingsAccount>> {
  const parsed = savingsEntrySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the entry details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to update savings." };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("savings_accounts")
    .select("*")
    .eq("id", parsed.data.savings_account_id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Savings account not found." };
  }

  const account = normalizeAccount(existing as SavingsAccount);
  const amount = Number(parsed.data.amount.toFixed(2));

  if (parsed.data.kind === "withdrawal" && amount > account.current_balance) {
    return {
      success: false,
      error: "Withdrawal amount exceeds the current balance.",
    };
  }

  const nextBalance = Number(
    (
      account.current_balance +
      (parsed.data.kind === "deposit" ? amount : -amount)
    ).toFixed(2),
  );

  const { error: entryError } = await supabase.from("savings_entries").insert({
    user_id: user.id,
    savings_account_id: account.id,
    kind: parsed.data.kind,
    amount,
    occurred_on: parsed.data.occurred_on,
    notes: parsed.data.notes,
    is_auto: false,
  });

  if (entryError) {
    return { success: false, error: entryError.message };
  }

  if (parsed.data.record_transaction) {
    await supabase.from("transactions").insert({
      user_id: user.id,
      type: parsed.data.kind === "deposit" ? "expense" : "income",
      amount,
      category: parsed.data.kind === "deposit" ? "Savings" : "Refund",
      description:
        parsed.data.kind === "deposit"
          ? `Deposit to ${account.name}`
          : `Withdrawal from ${account.name}`,
      notes: parsed.data.notes,
      occurred_on: parsed.data.occurred_on,
      is_auto: false,
    });
  }

  const { data: updated, error: updateError } = await supabase
    .from("savings_accounts")
    .update({ current_balance: nextBalance })
    .eq("id", account.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (updateError || !updated) {
    return {
      success: false,
      error: updateError?.message ?? "Could not update savings balance.",
    };
  }

  revalidateSavingsRoutes();
  return { success: true, data: normalizeAccount(updated as SavingsAccount) };
}

export async function syncSavingsAction(): Promise<
  ActionResult<{ savingsDepositsPosted: number }>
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
  if (result.savingsSetupRequired) {
    return {
      success: false,
      error:
        "Database migration required. Run supabase/migrations/20270104000000_savings.sql in Supabase SQL Editor.",
    };
  }

  revalidateSavingsRoutes();
  return {
    success: true,
    data: { savingsDepositsPosted: result.savingsDepositsPosted },
  };
}

export async function deleteSavingsAccountAction(
  id: string,
): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid savings account identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to delete savings accounts.",
    };
  }

  const { error } = await supabase
    .from("savings_accounts")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateSavingsRoutes();
  return { success: true };
}
