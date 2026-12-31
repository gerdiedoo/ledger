"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { noteSchema } from "@/lib/validation";
import type { ActionResult, Note } from "@/types/database";

function revalidateNoteRoutes() {
  revalidatePath("/notes");
  revalidatePath("/calendar");
}

export async function createNoteAction(
  payload: unknown,
): Promise<ActionResult<Note>> {
  const parsed = noteSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the note details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to create notes." };
  }

  const { data, error } = await supabase
    .from("notes")
    .insert({ ...parsed.data, user_id: user.id })
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not create note." };
  }

  revalidateNoteRoutes();
  return { success: true, data };
}

export async function updateNoteAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<Note>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid note identifier." };
  }
  const parsed = noteSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the note details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to update notes." };
  }

  const { data, error } = await supabase
    .from("notes")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Could not update note." };
  }

  revalidateNoteRoutes();
  return { success: true, data };
}

export async function deleteNoteAction(id: string): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid note identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to delete notes." };
  }

  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { success: false, error: error.message };

  revalidateNoteRoutes();
  return { success: true };
}
