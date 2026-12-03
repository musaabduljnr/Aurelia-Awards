import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim();

    const db = createServiceRoleClient();
    let query = db
      .from("users")
      .select("id, email, full_name, phone, role, is_suspended, created_at, voter_ids(id, code_prefix, status, linked_at)")
      .order("created_at", { ascending: false })
      .limit(200);

    if (search) {
      query = query.or(`email.ilike.%${search}%,full_name.ilike.%${search}%,phone.ilike.%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return NextResponse.json({ data: { users: data ?? [] }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
