import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { voterIdStatusSchema } from "@/validations/admin.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = voterIdStatusSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data: existing, error: fetchError } = await db
      .from("voter_ids")
      .select("id, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchError) throw new Error(fetchError.message);
    if (!existing) throw new NotFoundError("Voter ID not found");

    if (existing.status === "revoked") {
      throw new ConflictError("Revoked Voter IDs cannot be modified", "VOTER_ID_REVOKED");
    }

    const updates: Record<string, unknown> = { status: input.status };
    if (input.status === "revoked") {
      updates.revoked_at = new Date().toISOString();
      updates.revoked_reason = input.reason ?? "Revoked by administrator";
    }

    const { data, error } = await db
      .from("voter_ids")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: `voter_id.${input.status}`,
      entityType: "voter_id",
      entityId: id,
      metadata: { previousStatus: existing.status, reason: input.reason ?? null },
    });

    return NextResponse.json({ data: { voterId: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
