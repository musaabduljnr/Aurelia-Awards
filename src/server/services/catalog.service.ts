import "server-only";

import { createServerSupabaseClient } from "@/server/db/server";

export async function listActiveCategories(eventId?: string) {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("categories")
    .select("id, event_id, name, slug, description, image_path, display_order, voting_starts_at, voting_ends_at")
    .eq("is_active", true)
    .eq("status", "published")
    .order("display_order", { ascending: true });

  if (eventId) {
    query = query.eq("event_id", eventId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function listActiveCelebrities() {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("celebrities")
    .select("id, full_name, slug, stage_name, bio, image_path")
    .eq("is_active", true)
    .eq("status", "published")
    .order("full_name", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function listActiveNominations(eventId?: string, categoryId?: string) {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("nominations")
    .select(
      "id, event_id, category_id, celebrity_id, description, display_order, celebrities!inner(id, full_name, slug, stage_name, bio, image_path, status, is_active)",
    )
    .eq("is_active", true)
    .eq("status", "published")
    .eq("celebrities.is_active", true)
    .eq("celebrities.status", "published")
    .order("display_order", { ascending: true });

  if (eventId) query = query.eq("event_id", eventId);
  if (categoryId) query = query.eq("category_id", categoryId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}
