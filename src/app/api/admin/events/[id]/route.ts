import { NextResponse } from "next/server";
import { handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { votingEventSchema } from "@/validations/admin.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = votingEventSchema.partial().parse(await request.json());
    const db = createServiceRoleClient();

    const updates: Record<string, unknown> = {};
    if (input.title !== undefined) updates.title = input.title;
    if (input.slug !== undefined) updates.slug = input.slug;
    if (input.description !== undefined) updates.description = input.description;
    if (input.status !== undefined) updates.status = input.status;
    if (input.votingStartsAt !== undefined) updates.voting_starts_at = input.votingStartsAt;
    if (input.votingEndsAt !== undefined) updates.voting_ends_at = input.votingEndsAt;

    const { data, error } = await db
      .from("voting_events")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError("Voting event not found");

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "event.updated",
      entityType: "voting_event",
      entityId: id,
      metadata: updates,
    });

    return NextResponse.json({ data: { event: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
