import { NextResponse } from "next/server";
import { ConflictError, handleApiError, NotFoundError, ValidationError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { verifyPaymentSchema } from "@/validations/admin.schema";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { user } = await requireAdmin();
    const { id } = await params;
    const input = verifyPaymentSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data, error } = await db.rpc("verify_offline_payment", {
      p_admin_id: user.id,
      p_payment_id: id,
      p_decision: input.decision,
      p_notes: input.notes ?? null,
    });

    if (error) {
      if (error.message.includes("PAYMENT_NOT_FOUND")) {
        throw new NotFoundError("Payment record not found");
      }
      if (error.message.includes("PAYMENT_ALREADY_PROCESSED")) {
        throw new ConflictError("Payment has already been verified or rejected", "PAYMENT_ALREADY_PROCESSED");
      }
      if (error.message.includes("PAYMENT_TERMS_MISMATCH")) {
        throw new ValidationError("Payment amount or currency does not match Voter ID purchase terms");
      }
      if (error.message.includes("VOTER_ID_INELIGIBLE")) {
        throw new ConflictError("Voter ID is revoked, suspended, or expired", "VOTER_ID_INELIGIBLE");
      }
      throw new Error(error.message);
    }

    const row = Array.isArray(data) ? data[0] : data;
    return NextResponse.json({ data: row, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
