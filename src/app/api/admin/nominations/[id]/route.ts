import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { nominationSchema } from "@/validations/admin.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = nominationSchema.partial().parse(await request.json());
    const db = createServiceRoleClient();

    const updates: Record<string, unknown> = {};
    if (input.description !== undefined) updates.description = input.description;
    if (input.displayOrder !== undefined) updates.display_order = input.displayOrder;

    if (input.status !== undefined) {
      updates.status = input.status;
      updates.is_active = input.status === "published";
      updates.archived_at = input.status === "archived" ? new Date().toISOString() : null;
    } else if (input.isActive !== undefined) {
      updates.is_active = input.isActive;
      updates.status = input.isActive ? "published" : "archived";
    }

    const { data, error } = await db
      .from("nominations")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError("Nomination not found");

    const action =
      input.status === "archived"
        ? "nomination.archived"
        : input.status === "published"
          ? "nomination.published"
          : "nomination.updated";

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action,
      entityType: "nomination",
      entityId: id,
      metadata: updates,
    });

    return NextResponse.json({ data: { nomination: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const db = createServiceRoleClient();

    const { count: voteCount } = await db
      .from("votes")
      .select("id", { count: "exact", head: true })
      .eq("nomination_id", id);

    if ((voteCount ?? 0) > 0) {
      throw new ConflictError(
        "Cannot delete a nomination with historical voting records. Archive it instead.",
        "HISTORICAL_VOTES_EXIST",
      );
    }

    const { error } = await db.from("nominations").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "nomination.deleted",
      entityType: "nomination",
      entityId: id,
    });

    return NextResponse.json({ data: { success: true }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
