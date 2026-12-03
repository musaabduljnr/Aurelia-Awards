import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { vendorSchema } from "@/validations/admin.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = vendorSchema.partial().parse(await request.json());
    const db = createServiceRoleClient();

    const updates: Record<string, unknown> = {};
    if (input.vendorCode !== undefined) updates.vendor_code = input.vendorCode;
    if (input.name !== undefined) updates.name = input.name;
    if (input.phone !== undefined) updates.phone = input.phone;
    if (input.whatsapp !== undefined) updates.whatsapp = input.whatsapp;
    if (input.email !== undefined) updates.email = input.email;
    if (input.location !== undefined) updates.location = input.location;
    if (input.notes !== undefined) updates.notes = input.notes;
    if (input.isActive !== undefined) updates.is_active = input.isActive;

    const { data, error } = await db
      .from("vendors")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("Vendor code already exists.", "DUPLICATE_VENDOR_CODE");
      }
      throw new Error(error.message);
    }
    if (!data) throw new NotFoundError("Vendor not found");

    const action =
      input.isActive === false
        ? "vendor.suspended"
        : input.isActive === true
          ? "vendor.activated"
          : "vendor.updated";

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action,
      entityType: "vendor",
      entityId: id,
      metadata: updates,
    });

    return NextResponse.json({ data: { vendor: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
