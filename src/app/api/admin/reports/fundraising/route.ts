import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format");
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const db = createServiceRoleClient();
    let paymentsQuery = db
      .from("payments")
      .select("vendor_id, amount_cents, status, verified_at, created_at");

    if (from) paymentsQuery = paymentsQuery.gte("created_at", from);
    if (to) paymentsQuery = paymentsQuery.lte("created_at", to);

    const [{ data: vendors }, { data: voterIds }, { data: assignments }, { data: payments }] =
      await Promise.all([
        db.from("vendors").select("id, vendor_code, name, is_active"),
        db.from("voter_ids").select("id, status, assigned_user_id"),
        db.from("voter_id_assignments").select("vendor_id, voter_ids(status)").eq("is_current", true),
        paymentsQuery,
      ]);

    const allVoterIds = voterIds ?? [];
    const totals = {
      totalGenerated: allVoterIds.length,
      totalAssigned: (assignments ?? []).length,
      totalDistributed: allVoterIds.filter((v) =>
        ["distributed", "payment_pending", "active"].includes(v.status),
      ).length,
      totalVerifiedPayments: (payments ?? []).filter((p) => p.status === "verified").length,
      totalActive: allVoterIds.filter((v) => v.status === "active").length,
      totalLinked: allVoterIds.filter((v) => v.assigned_user_id !== null).length,
    };

    const rows = (vendors ?? []).map((vendor) => {
      const vendorAssigns = (assignments ?? []).filter((a) => a.vendor_id === vendor.id);
      const idsDistributed = vendorAssigns.filter((a) => {
        const vid = Array.isArray(a.voter_ids) ? a.voter_ids[0] : a.voter_ids;
        return vid?.status && ["distributed", "payment_pending", "active"].includes(vid.status);
      }).length;
      const idsActivated = vendorAssigns.filter((a) => {
        const vid = Array.isArray(a.voter_ids) ? a.voter_ids[0] : a.voter_ids;
        return vid?.status === "active";
      }).length;

      const vendorPayments = (payments ?? []).filter((p) => p.vendor_id === vendor.id);
      const verifiedRevenueCents = vendorPayments
        .filter((p) => p.status === "verified")
        .reduce((sum, p) => sum + p.amount_cents, 0);
      const pendingCount = vendorPayments.filter((p) => p.status === "pending").length;

      return {
        vendorId: vendor.id,
        vendorCode: vendor.vendor_code,
        vendorName: vendor.name,
        isActive: vendor.is_active,
        idsAssigned: vendorAssigns.length,
        idsDistributed,
        idsActivated,
        pendingPayments: pendingCount,
        verifiedRevenueCents,
      };
    });

    const totalVerifiedCents = rows.reduce((sum, r) => sum + r.verifiedRevenueCents, 0);

    if (format === "csv") {
      const header =
        "Vendor Code,Vendor Name,Status,IDs Assigned,IDs Distributed,IDs Activated,Pending Payments,Verified Revenue (USD)\n";
      const csvBody = rows
        .map(
          (r) =>
            `"${r.vendorCode}","${r.vendorName.replace(/"/g, '""')}",${r.isActive ? "Active" : "Suspended"},${r.idsAssigned},${r.idsDistributed},${r.idsActivated},${r.pendingPayments},${(r.verifiedRevenueCents / 100).toFixed(2)}`,
        )
        .join("\n");

      return new NextResponse(header + csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="fundraising-report.csv"',
        },
      });
    }

    return NextResponse.json(
      { data: { ...totals, totalVerifiedCents, byVendor: rows }, error: null },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
