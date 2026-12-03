import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { deleteCatalogImageIfUnused } from "@/server/services/storage.service";
import { celebritySchema } from "@/validations/admin.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = celebritySchema.partial().parse(await request.json());
    const db = createServiceRoleClient();

    const { data: existing, error: fetchErr } = await db
      .from("celebrities")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existing) throw new NotFoundError("Celebrity not found");

    const updates: Record<string, unknown> = {};
    if (input.fullName !== undefined) updates.full_name = input.fullName;
    if (input.slug !== undefined) updates.slug = input.slug;
    if (input.stageName !== undefined) updates.stage_name = input.stageName;
    if (input.bio !== undefined) updates.bio = input.bio;
    if (input.imagePath !== undefined) updates.image_path = input.imagePath;

    if (input.status !== undefined) {
      updates.status = input.status;
      updates.is_active = input.status === "published";
      updates.archived_at = input.status === "archived" ? new Date().toISOString() : null;
    } else if (input.isActive !== undefined) {
      updates.is_active = input.isActive;
      updates.status = input.isActive ? "published" : "archived";
    }

    const { data, error } = await db
      .from("celebrities")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("A celebrity with this slug already exists.");
      }
      throw new Error(error.message);
    }

    const imageChanged = input.imagePath !== undefined && existing.image_path !== input.imagePath;
    if (imageChanged && existing.image_path) {
      await deleteCatalogImageIfUnused(existing.image_path);
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: imageChanged
        ? "celebrity.image_updated"
        : input.status === "archived"
          ? "celebrity.archived"
          : "celebrity.updated",
      entityType: "celebrity",
      entityId: id,
      metadata: updates,
    });

    return NextResponse.json({ data: { celebrity: data }, error: null }, { status: 200 });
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

    const { count: nomCount } = await db
      .from("nominations")
      .select("id", { count: "exact", head: true })
      .eq("celebrity_id", id);

    if ((nomCount ?? 0) > 0) {
      throw new ConflictError(
        "Cannot delete a celebrity with existing nominations. Archive the profile instead.",
        "HISTORICAL_NOMINATIONS_EXIST",
      );
    }

    const { data: existing } = await db
      .from("celebrities")
      .select("id, image_path, full_name")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Celebrity not found");

    const { error } = await db.from("celebrities").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await deleteCatalogImageIfUnused(existing.image_path);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "celebrity.deleted",
      entityType: "celebrity",
      entityId: id,
      metadata: { full_name: existing.full_name },
    });

    return NextResponse.json({ data: { success: true }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
