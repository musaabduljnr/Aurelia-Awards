import { NextResponse } from "next/server";
import { ConflictError, handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { celebritySchema } from "@/validations/admin.schema";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const db = createServiceRoleClient();
    let query = db
      .from("celebrities")
      .select("*")
      .order("full_name", { ascending: true });

    if (status) query = query.eq("status", status);
    if (search) query = query.or(`full_name.ilike.%${search}%,slug.ilike.%${search}%,stage_name.ilike.%${search}%`);

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return NextResponse.json({ data: { celebrities: data ?? [] }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = celebritySchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data, error } = await db
      .from("celebrities")
      .insert({
        full_name: input.fullName,
        slug: input.slug,
        stage_name: input.stageName ?? null,
        bio: input.bio ?? null,
        image_path: input.imagePath ?? null,
        status: input.status,
        is_active: input.status === "published" ? input.isActive : false,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("A celebrity with this slug already exists.");
      }
      throw new Error(error.message);
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "celebrity.created",
      entityType: "celebrity",
      entityId: data.id,
      metadata: { full_name: data.full_name, slug: data.slug, status: data.status },
    });

    return NextResponse.json({ data: { celebrity: data }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
