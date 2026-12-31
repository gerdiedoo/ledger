"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { taskSchema } from "@/lib/validation";
import type { ActionResult, Task } from "@/types/database";

function revalidateTaskRoutes() {
  revalidatePath("/tasks");
  revalidatePath("/calendar");
}

export async function createTaskAction(
  payload: unknown,
): Promise<ActionResult<Task>> {
  const parsed = taskSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the task details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to create tasks." };
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert({ ...parsed.data, user_id: user.id })
    .select("*")
    .single();
  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not create task." };
  }

  revalidateTaskRoutes();
  return { success: true, data };
}

export async function updateTaskAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<Task>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid task identifier." };
  }
  const parsed = taskSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the task details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to update tasks." };
  }

  const { data, error } = await supabase
    .from("tasks")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();
  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not update task." };
  }

  revalidateTaskRoutes();
  return { success: true, data };
}

export async function deleteTaskAction(id: string): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid task identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to delete tasks." };
  }

  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { success: false, error: error.message };

  revalidateTaskRoutes();
  return { success: true };
}
