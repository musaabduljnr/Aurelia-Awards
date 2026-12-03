import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const vendorId = searchParams.get("vendorId");

    const db = createServiceRoleClient();
    let query = db
      .from("voter_ids")
      .select(
        "id, event_id, code_prefix, status, price_cents_snapshot, assigned_user_id, linked_at, activated_at, created_at, voter_id_assignments(vendor_id, is_current, vendors(id, name)), users(email)",
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let rows = data ?? [];
    if (vendorId) {
      rows = rows.filter((r) =>
        Array.isArray(r.voter_id_assignments)
          ? r.voter_id_assignments.some((a) => a.is_current && a.vendor_id === vendorId)
          : false,
      );
    }

    return NextResponse.json({ data: { voterIds: rows }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
