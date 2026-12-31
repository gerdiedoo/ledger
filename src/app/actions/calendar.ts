"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { calendarEventSchema } from "@/lib/validation";
import type { ActionResult, CalendarEvent } from "@/types/database";

function revalidateCalendarRoute() {
  revalidatePath("/calendar");
}

export async function createCalendarEventAction(
  payload: unknown,
): Promise<ActionResult<CalendarEvent>> {
  const parsed = calendarEventSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the event details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to create events." };
  }

  const { data, error } = await supabase
    .from("calendar_events")
    .insert({ ...parsed.data, user_id: user.id })
    .select("*")
    .single();
  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not create calendar event.",
    };
  }

  revalidateCalendarRoute();
  return { success: true, data };
}

export async function updateCalendarEventAction(
  id: string,
  payload: unknown,
): Promise<ActionResult<CalendarEvent>> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid calendar event identifier." };
  }
  const parsed = calendarEventSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      error: "Please check the event details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to update events." };
  }

  const { data, error } = await supabase
    .from("calendar_events")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();
  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Could not update calendar event.",
    };
  }

  revalidateCalendarRoute();
  return { success: true, data };
}

export async function deleteCalendarEventAction(
  id: string,
): Promise<ActionResult> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { success: false, error: "Invalid calendar event identifier." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "You must be signed in to delete events." };
  }

  const { error } = await supabase
    .from("calendar_events")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return { success: false, error: error.message };

  revalidateCalendarRoute();
  return { success: true };
}
