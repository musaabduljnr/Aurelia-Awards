import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError, ValidationError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { recordPaymentSchema } from "@/validations/admin.schema";

export async function GET() {
  try {
    await requireAdmin();
    const db = createServiceRoleClient();
    const { data, error } = await db
      .from("payments")
      .select("*, vendors(name, vendor_code), voter_ids(code_prefix, status, users(email))")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) throw new Error(error.message);
    return NextResponse.json({ data: { payments: data ?? [] }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = recordPaymentSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data: voterIdRow, error: vidError } = await db
      .from("voter_ids")
      .select("id, status, price_cents_snapshot, currency_snapshot")
      .eq("id", input.voterId)
      .maybeSingle();

    if (vidError) throw new Error(vidError.message);
    if (!voterIdRow) throw new NotFoundError("Voter ID not found");

    if (!["assigned_unpaid", "distributed"].includes(voterIdRow.status)) {
      throw new ConflictError(
        `Voter ID in status '${voterIdRow.status}' is not eligible for payment recording.`,
        "VOTER_ID_INELIGIBLE",
      );
    }

    if (
      input.amountCents !== voterIdRow.price_cents_snapshot ||
      input.currency !== voterIdRow.currency_snapshot
    ) {
      throw new ValidationError(
        `Payment must match the Voter ID purchase terms (${voterIdRow.price_cents_snapshot} cents ${voterIdRow.currency_snapshot}).`,
      );
    }

    const { data: assignment } = await db
      .from("voter_id_assignments")
      .select("vendor_id")
      .eq("voter_id", input.voterId)
      .eq("is_current", true)
      .maybeSingle();

    if (!assignment || assignment.vendor_id !== input.vendorId) {
      throw new ValidationError("Vendor attribution does not match the Voter ID's current assignment.");
    }

    // Recorded as 'pending' — never auto-activates Voter ID until verified
    const { data: payment, error } = await db
      .from("payments")
      .insert({
        voter_id: input.voterId,
        vendor_id: input.vendorId,
        amount_cents: input.amountCents,
        expected_price_cents_snapshot: voterIdRow.price_cents_snapshot,
        currency: input.currency,
        payment_method: input.paymentMethod,
        payment_date: input.paymentDate ?? new Date().toISOString(),
        purchaser_ref: input.purchaserRef ?? null,
        reference_number: input.referenceNumber,
        notes: input.notes ?? null,
        status: "pending",
        recorded_by: user.id,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        throw new ConflictError("A payment with this transaction reference already exists.");
      }
      throw new Error(error.message);
    }

    await db
      .from("voter_ids")
      .update({ status: "payment_pending" })
      .eq("id", input.voterId)
      .in("status", ["assigned_unpaid", "distributed"]);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "payment.recorded_pending",
      entityType: "payment",
      entityId: payment.id,
      metadata: {
        voterId: input.voterId,
        vendorId: input.vendorId,
        amountCents: input.amountCents,
        currency: input.currency,
        referenceNumber: input.referenceNumber,
      },
    });

    return NextResponse.json({ data: { payment }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
