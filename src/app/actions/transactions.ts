"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { transactionSchema } from "@/lib/validation";
import type { ActionResult, Transaction } from "@/types/database";

function revalidateFinanceRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/analytics");
}

function normalize(row: Transaction): Transaction {
  return {
    ...row,
    amount: Number(row.amount),
  };
}

export async function createTransactionAction(
  payload: unknown,
): Promise<ActionResult<Transaction>> {
  const parsed = transactionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the transaction details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to add transactions." };
  }

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: user.id,
      type: parsed.data.type,
      amount: Number(parsed.data.amount.toFixed(2)),
      category: parsed.data.category,
      description: parsed.data.description,
      notes: parsed.data.notes,
      occurred_on: parsed.data.occurred_on,
    })
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not save transaction.",
    };
  }

  revalidateFinanceRoutes();
  return { success: true, data: normalize(data) };
}

export async function updateTransactionAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<Transaction>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid transaction identifier." };
  }

  const parsed = transactionSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the transaction details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to edit transactions." };
  }

  const { data, error } = await supabase
    .from("transactions")
    .update({
      type: parsed.data.type,
      amount: Number(parsed.data.amount.toFixed(2)),
      category: parsed.data.category,
      description: parsed.data.description,
      notes: parsed.data.notes,
      occurred_on: parsed.data.occurred_on,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update transaction.",
    };
  }

  revalidateFinanceRoutes();
  return { success: true, data: normalize(data) };
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid transaction identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: "You must be signed in to delete transactions.",
    };
  }

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateFinanceRoutes();
  return { success: true };
}
