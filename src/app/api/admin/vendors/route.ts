import { NextResponse } from "next/server";
import { ConflictError, handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { vendorSchema } from "@/validations/admin.schema";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const activeParam = searchParams.get("isActive");

    const db = createServiceRoleClient();
    let vQuery = db.from("vendors").select("*").order("created_at", { ascending: false });
    if (activeParam === "true") vQuery = vQuery.eq("is_active", true);
    if (activeParam === "false") vQuery = vQuery.eq("is_active", false);

    const [{ data: vendors, error }, { data: assignments }, { data: payments }] = await Promise.all([
      vQuery,
      db
        .from("voter_id_assignments")
        .select("vendor_id, voter_ids(status)")
        .eq("is_current", true),
      db.from("payments").select("vendor_id, amount_cents, status"),
    ]);

    if (error) throw new Error(error.message);

    const summary = (vendors ?? []).map((v) => {
      const vAssign = (assignments ?? []).filter((a) => a.vendor_id === v.id);
      const assignedCount = vAssign.length;
      const distributedCount = vAssign.filter((a) => {
        const vid = Array.isArray(a.voter_ids) ? a.voter_ids[0] : a.voter_ids;
        return vid?.status && ["distributed", "payment_pending", "active"].includes(vid.status);
      }).length;
      const activeCount = vAssign.filter((a) => {
        const vid = Array.isArray(a.voter_ids) ? a.voter_ids[0] : a.voter_ids;
        return vid?.status === "active";
      }).length;
      const verifiedRevenueCents = (payments ?? [])
        .filter((p) => p.vendor_id === v.id && p.status === "verified")
        .reduce((acc, p) => acc + p.amount_cents, 0);

      return {
        ...v,
        assignedCount,
        distributedCount,
        activeCount,
        verifiedRevenueCents,
      };
    });

    return NextResponse.json({ data: { vendors: summary }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = vendorSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data, error } = await db
      .from("vendors")
      .insert({
        vendor_code: input.vendorCode,
        name: input.name,
        phone: input.phone,
        whatsapp: input.whatsapp,
        email: input.email ?? null,
        location: input.location ?? null,
        notes: input.notes ?? null,
        is_active: input.isActive,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("Vendor code already exists.", "DUPLICATE_VENDOR_CODE");
      }
      throw new Error(error.message);
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "vendor.created",
      entityType: "vendor",
      entityId: data.id,
      metadata: { vendorCode: data.vendor_code, name: data.name },
    });

    return NextResponse.json({ data: { vendor: data }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
