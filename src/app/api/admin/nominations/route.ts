import { NextResponse } from "next/server";
import { ConflictError, handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { nominationSchema } from "@/validations/admin.schema";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const categoryId = searchParams.get("categoryId");

    const db = createServiceRoleClient();
    let query = db
      .from("nominations")
      .select("*, categories(name), celebrities(full_name, stage_name), voting_events(title)")
      .order("display_order", { ascending: true });

    if (status) query = query.eq("status", status);
    if (categoryId) query = query.eq("category_id", categoryId);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ data: { nominations: data ?? [] }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = nominationSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data, error } = await db
      .from("nominations")
      .insert({
        event_id: input.eventId,
        category_id: input.categoryId,
        celebrity_id: input.celebrityId,
        description: input.description ?? null,
        display_order: input.displayOrder,
        status: input.status,
        is_active: input.status === "published" ? input.isActive : false,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError(
          "This celebrity is already nominated in the selected category.",
          "DUPLICATE_NOMINATION",
        );
      }
      throw new Error(error.message);
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "nomination.created",
      entityType: "nomination",
      entityId: data.id,
      metadata: { categoryId: input.categoryId, celebrityId: input.celebrityId, status: data.status },
    });

    return NextResponse.json({ data: { nomination: data }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
