import { NextResponse } from "next/server";
import { z } from "zod";
import { ForbiddenError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";

const updateUserStatusSchema = z.object({
  isSuspended: z.boolean(),
  reason: z.string().trim().max(300).optional(),
});

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user: admin } = await requireAdmin();
    const { id } = await params;
    const input = updateUserStatusSchema.parse(await request.json());

    if (id === admin.id && input.isSuspended) {
      throw new ForbiddenError("Administrators cannot suspend their own account.");
    }

    const db = createServiceRoleClient();
    const { data, error } = await db
      .from("users")
      .update({ is_suspended: input.isSuspended })
      .eq("id", id)
      .select("id, email, full_name, role, is_suspended")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new NotFoundError("User not found");

    await writeAuditLog({
      actorId: admin.id,
      actorRole: "admin",
      action: input.isSuspended ? "user.suspended" : "user.unsuspended",
      entityType: "user",
      entityId: id,
      metadata: { reason: input.reason ?? null },
    });

    return NextResponse.json({ data: { user: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
