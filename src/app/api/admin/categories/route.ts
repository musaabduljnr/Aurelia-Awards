import { NextResponse } from "next/server";
import { ConflictError, handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { categorySchema } from "@/validations/admin.schema";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const db = createServiceRoleClient();
    let query = db
      .from("categories")
      .select("*, voting_events(title)")
      .order("display_order", { ascending: true });

    if (status) query = query.eq("status", status);
    if (search) query = query.or(`name.ilike.%${search}%,slug.ilike.%${search}%`);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ data: { categories: data ?? [] }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = categorySchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data, error } = await db
      .from("categories")
      .insert({
        event_id: input.eventId,
        name: input.name,
        slug: input.slug,
        description: input.description ?? null,
        image_path: input.imagePath ?? null,
        display_order: input.displayOrder,
        status: input.status,
        is_active: input.status === "published" ? input.isActive : false,
        voting_starts_at: input.votingStartsAt ?? null,
        voting_ends_at: input.votingEndsAt ?? null,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("A category with this name or slug already exists in this event.");
      }
      throw new Error(error.message);
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "category.created",
      entityType: "category",
      entityId: data.id,
      metadata: { name: data.name, slug: data.slug, status: data.status },
    });

    return NextResponse.json({ data: { category: data }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
