import { NextResponse } from "next/server";
import { ConflictError, ForbiddenError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { assignVoterIdsSchema } from "@/validations/admin.schema";

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = assignVoterIdsSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data: vendor } = await db
      .from("vendors")
      .select("id, is_active")
      .eq("id", input.vendorId)
      .maybeSingle();

    if (!vendor) throw new NotFoundError("Vendor not found");
    if (!vendor.is_active) {
      throw new ForbiddenError("Cannot assign Voter IDs to a suspended vendor", "VENDOR_SUSPENDED");
    }

    const { data: targets } = await db
      .from("voter_ids")
      .select("id, status")
      .in("id", input.voterIds);

    const invalid = (targets ?? []).filter((t) => t.status !== "unassigned");
    if (invalid.length > 0 || (targets ?? []).length !== input.voterIds.length) {
      throw new ConflictError("Only unassigned Voter IDs can be assigned in this operation.");
    }

    const assignmentRows = input.voterIds.map((vid) => ({
      voter_id: vid,
      vendor_id: input.vendorId,
      assigned_by: user.id,
      is_current: true,
    }));

    const { error: assignErr } = await db.from("voter_id_assignments").insert(assignmentRows);
    if (assignErr) throw new Error(assignErr.message);

    const { error: updErr } = await db
      .from("voter_ids")
      .update({ status: "assigned_unpaid" })
      .in("id", input.voterIds);
    if (updErr) throw new Error(updErr.message);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "voter_id.assigned_to_vendor",
      entityType: "vendor",
      entityId: input.vendorId,
      metadata: { count: input.voterIds.length, voterIds: input.voterIds },
    });

    return NextResponse.json(
      { data: { assignedCount: input.voterIds.length }, error: null },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
