"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  goalIncrementSchema,
  goalProgressSchema,
  goalSchema,
} from "@/lib/validation";
import type { ActionResult, Goal } from "@/types/database";

function revalidateGoalRoutes() {
  revalidatePath("/dashboard");
  revalidatePath("/goals");
  revalidatePath("/analytics");
}

function normalize(row: Goal): Goal {
  return {
    ...row,
    target_value: Number(row.target_value),
    current_value: Number(row.current_value),
  };
}

function resolveCompletedAt(
  currentValue: number,
  targetValue: number,
  existingCompletedAt: string | null,
): string | null {
  if (currentValue >= targetValue) {
    return existingCompletedAt ?? new Date().toISOString();
  }
  return null;
}

export async function createGoalAction(
  payload: unknown,
): Promise<ActionResult<Goal>> {
  const parsed = goalSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the goal details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to create goals." };
  }

  const currentValue = Number(parsed.data.current_value.toFixed(2));
  const targetValue = Number(parsed.data.target_value.toFixed(2));
  const completedAt = resolveCompletedAt(currentValue, targetValue, null);

  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: user.id,
      period: parsed.data.period,
      kind: parsed.data.kind,
      title: parsed.data.title,
      target_value: targetValue,
      current_value: currentValue,
      unit: parsed.data.unit,
      target_period: parsed.data.target_period,
      completed_at: completedAt,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not create goal." };
  }

  revalidateGoalRoutes();
  return { success: true, data: normalize(data) };
}

export async function updateGoalAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<Goal>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid goal identifier." };
  }

  const parsed = goalSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the goal details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to update goals." };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("goals")
    .select("completed_at")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Goal not found." };
  }

  const currentValue = Number(parsed.data.current_value.toFixed(2));
  const targetValue = Number(parsed.data.target_value.toFixed(2));
  const completedAt = resolveCompletedAt(
    currentValue,
    targetValue,
    existing.completed_at,
  );

  const { data, error } = await supabase
    .from("goals")
    .update({
      period: parsed.data.period,
      kind: parsed.data.kind,
      title: parsed.data.title,
      target_value: targetValue,
      current_value: currentValue,
      unit: parsed.data.unit,
      target_period: parsed.data.target_period,
      completed_at: completedAt,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not update goal." };
  }

  revalidateGoalRoutes();
  return { success: true, data: normalize(data) };
}

export async function updateGoalProgressAction(
  payload: unknown,
): Promise<ActionResult<Goal>> {
  const parsed = goalProgressSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Enter a valid non-negative progress value.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to update progress." };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("goals")
    .select("target_value, completed_at")
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Goal not found." };
  }

  const nextValue = Number(parsed.data.current_value.toFixed(2));
  const targetValue = Number(existing.target_value);
  const completedAt = resolveCompletedAt(
    nextValue,
    targetValue,
    existing.completed_at,
  );

  const { data, error } = await supabase
    .from("goals")
    .update({
      current_value: nextValue,
      completed_at: completedAt,
    })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not update progress." };
  }

  revalidateGoalRoutes();
  return { success: true, data: normalize(data) };
}

export async function incrementGoalAction(
  payload: unknown,
): Promise<ActionResult<Goal>> {
  const parsed = goalIncrementSchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, error: "Enter a valid increment value." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to update progress." };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("goals")
    .select("current_value, target_value, completed_at")
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .single();

  if (fetchError || !existing) {
    return { success: false, error: "Goal not found." };
  }

  const nextValue = Number(
    (Number(existing.current_value) + parsed.data.delta).toFixed(2),
  );
  const targetValue = Number(existing.target_value);
  const completedAt = resolveCompletedAt(
    nextValue,
    targetValue,
    existing.completed_at,
  );

  const { data, error } = await supabase
    .from("goals")
    .update({
      current_value: nextValue,
      completed_at: completedAt,
    })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not update progress." };
  }

  revalidateGoalRoutes();
  return { success: true, data: normalize(data) };
}

export async function deleteGoalAction(id: string): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid goal identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { success: false, error: "You must be signed in to delete goals." };
  }

  const { error } = await supabase
    .from("goals")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidateGoalRoutes();
  return { success: true };
}
