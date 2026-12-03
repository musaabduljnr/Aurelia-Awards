import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";

export async function GET() {
  try {
    await requireAdmin();
    const db = createServiceRoleClient();

    const [{ data: categories }, { data: nominations }, { data: votes }] = await Promise.all([
      db.from("categories").select("id, name, event_id, is_active").order("display_order", { ascending: true }),
      db.from("nominations").select("id, category_id, celebrities(full_name, stage_name)"),
      db.from("votes").select("id, category_id, nomination_id, created_at"),
    ]);

    const tallyByNomination = new Map<string, number>();
    for (const v of votes ?? []) {
      tallyByNomination.set(v.nomination_id, (tallyByNomination.get(v.nomination_id) ?? 0) + 1);
    }

    const standings = (categories ?? []).map((cat) => {
      const catNoms = (nominations ?? [])
        .filter((n) => n.category_id === cat.id)
        .map((n) => {
          const cel = Array.isArray(n.celebrities) ? n.celebrities[0] : n.celebrities;
          return {
            nominationId: n.id,
            celebrityName: cel?.full_name ?? "Unknown",
            stageName: cel?.stage_name ?? null,
            voteCount: tallyByNomination.get(n.id) ?? 0,
          };
        })
        .sort((a, b) => b.voteCount - a.voteCount);

      return {
        categoryId: cat.id,
        categoryName: cat.name,
        isActive: cat.is_active,
        totalVotes: catNoms.reduce((sum, n) => sum + n.voteCount, 0),
        nominees: catNoms,
      };
    });

    return NextResponse.json(
      { data: { totalVotes: (votes ?? []).length, standings }, error: null },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
