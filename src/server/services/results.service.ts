import "server-only";

import { ForbiddenError } from "@/lib/errors";
import { aggregateCategoryResults, type RawNomineeTally } from "@/lib/results-calculator";
import { createServerSupabaseClient, createServiceRoleClient } from "@/server/db/server";

export async function getPublishedEventResults(eventId: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("get_published_results", {
    p_event_id: eventId,
  });

  if (error) {
    if (error.message.includes("not available")) {
      throw new ForbiddenError(
        "Results are not available until voting closes and results are published",
        "RESULTS_NOT_PUBLISHED",
      );
    }
    throw new Error(`Failed to fetch results: ${error.message}`);
  }

  const rawRows: RawNomineeTally[] = (data ?? []).map((r: Record<string, unknown>) => ({
    categoryId: String(r.category_id),
    categoryName: String(r.category_name),
    nominationId: String(r.nomination_id),
    celebrityId: String(r.celebrity_id),
    celebrityName: String(r.celebrity_name),
    stageName: (r.stage_name as string | null) ?? null,
    imagePath: (r.image_path as string | null) ?? null,
    voteCount: Number(r.vote_count ?? 0),
  }));

  return aggregateCategoryResults(rawRows);
}

export async function getAdminResultsPreview(eventId: string) {
  const db = createServiceRoleClient();

  const [{ data: categories }, { data: nominations }, { data: votes }] = await Promise.all([
    db
      .from("categories")
      .select("id, name, display_order")
      .eq("event_id", eventId)
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    db
      .from("nominations")
      .select("id, category_id, celebrity_id, celebrities(id, full_name, stage_name, image_path)")
      .eq("event_id", eventId)
      .eq("is_active", true),
    db.from("votes").select("nomination_id").eq("event_id", eventId),
  ]);

  const countMap = new Map<string, number>();
  for (const v of votes ?? []) {
    countMap.set(v.nomination_id, (countMap.get(v.nomination_id) ?? 0) + 1);
  }

  const rawRows: RawNomineeTally[] = [];
  for (const cat of categories ?? []) {
    const catNoms = (nominations ?? []).filter((n) => n.category_id === cat.id);
    for (const nom of catNoms) {
      const cel = Array.isArray(nom.celebrities) ? nom.celebrities[0] : nom.celebrities;
      rawRows.push({
        categoryId: cat.id,
        categoryName: cat.name,
        nominationId: nom.id,
        celebrityId: nom.celebrity_id,
        celebrityName: cel?.full_name ?? "Unknown",
        stageName: cel?.stage_name ?? null,
        imagePath: cel?.image_path ?? null,
        voteCount: countMap.get(nom.id) ?? 0,
      });
    }
  }

  return {
    totalEventVotes: (votes ?? []).length,
    categories: aggregateCategoryResults(rawRows),
  };
}
