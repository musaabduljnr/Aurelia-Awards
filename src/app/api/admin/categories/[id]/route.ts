import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { deleteCatalogImageIfUnused } from "@/server/services/storage.service";
import { categorySchema } from "@/validations/admin.schema";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = categorySchema.partial().parse(await request.json());
    const db = createServiceRoleClient();

    const { data: existing, error: fetchErr } = await db
      .from("categories")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existing) throw new NotFoundError("Category not found");

    const updates: Record<string, unknown> = {};
    if (input.eventId !== undefined) updates.event_id = input.eventId;
    if (input.name !== undefined) updates.name = input.name;
    if (input.slug !== undefined) updates.slug = input.slug;
    if (input.description !== undefined) updates.description = input.description;
    if (input.imagePath !== undefined) updates.image_path = input.imagePath;
    if (input.displayOrder !== undefined) updates.display_order = input.displayOrder;
    if (input.votingStartsAt !== undefined) updates.voting_starts_at = input.votingStartsAt;
    if (input.votingEndsAt !== undefined) updates.voting_ends_at = input.votingEndsAt;

    if (input.status !== undefined) {
      updates.status = input.status;
      updates.is_active = input.status === "published";
      updates.archived_at = input.status === "archived" ? new Date().toISOString() : null;
    } else if (input.isActive !== undefined) {
      updates.is_active = input.isActive;
      updates.status = input.isActive ? "published" : "archived";
    }

    const { data, error } = await db
      .from("categories")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("A category with this name or slug already exists in this event.");
      }
      throw new Error(error.message);
    }

    if (input.imagePath !== undefined && existing.image_path && existing.image_path !== input.imagePath) {
      await deleteCatalogImageIfUnused(existing.image_path);
    }

    const action =
      input.status === "archived"
        ? "category.archived"
        : input.status === "published"
          ? "category.published"
          : "category.updated";

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action,
      entityType: "category",
      entityId: id,
      metadata: updates,
    });

    return NextResponse.json({ data: { category: data }, error: null }, { status: 200 });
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
      .eq("category_id", id);

    if ((voteCount ?? 0) > 0) {
      throw new ConflictError(
        "Cannot delete a category with historical voting records. Archive it instead.",
        "HISTORICAL_VOTES_EXIST",
      );
    }

    const { data: existing } = await db
      .from("categories")
      .select("id, image_path, name")
      .eq("id", id)
      .maybeSingle();

    if (!existing) throw new NotFoundError("Category not found");

    const { error } = await db.from("categories").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await deleteCatalogImageIfUnused(existing.image_path);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "category.deleted",
      entityType: "category",
      entityId: id,
      metadata: { name: existing.name },
    });

    return NextResponse.json({ data: { success: true }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
