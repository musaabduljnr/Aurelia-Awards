import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const db = createServiceRoleClient();

    const { data: event, error: fetchError } = await db
      .from("voting_events")
      .select("id, status, results_published")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    if (!event) throw new NotFoundError("Voting event not found");

    if (event.status !== "closed") {
      throw new ConflictError(
        "Voting must be closed before results can be published",
        "VOTING_STILL_OPEN",
      );
    }

    const { data: updated, error } = await db
      .from("voting_events")
      .update({
        results_published: true,
        published_at: new Date().toISOString(),
        published_by: user.id,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "results.published",
      entityType: "voting_event",
      entityId: id,
    });

    return NextResponse.json({ data: { event: updated }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
