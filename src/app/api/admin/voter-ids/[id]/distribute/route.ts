import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { distributeVoterIdSchema } from "@/validations/admin.schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = distributeVoterIdSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data: existing } = await db
      .from("voter_ids")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Voter ID not found");
    if (existing.status !== "assigned_unpaid") {
      throw new ConflictError(
        "Only assigned (unpaid) Voter IDs can be marked as distributed.",
        "INVALID_STATE_TRANSITION",
      );
    }

    const { data, error } = await db
      .from("voter_ids")
      .update({
        status: "distributed",
        distributed_at: new Date().toISOString(),
        distributed_by: user.id,
        purchaser_name: input.purchaserName ?? null,
        purchaser_contact: input.purchaserContact ?? null,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "voter_id.distributed",
      entityType: "voter_id",
      entityId: id,
      metadata: {
        purchaserName: input.purchaserName ?? null,
        purchaserContact: input.purchaserContact ?? null,
      },
    });

    return NextResponse.json({ data: { voterId: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
