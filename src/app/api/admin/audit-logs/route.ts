import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { paginationSchema } from "@/validations/common.schema";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const { page, limit } = paginationSchema.parse({
      page: searchParams.get("page") ?? 1,
      limit: searchParams.get("limit") ?? 25,
    });
    const offset = (page - 1) * limit;

    const db = createServiceRoleClient();
    const { data, count, error } = await db
      .from("audit_logs")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(error.message);

    return NextResponse.json(
      { data: { logs: data ?? [], total: count ?? 0, page, limit }, error: null },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
