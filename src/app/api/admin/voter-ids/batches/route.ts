import { NextResponse } from "next/server";
import { generateVoterCode } from "@/lib/crypto";
import { ForbiddenError, handleApiError, NotFoundError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { voterIdBatchSchema } from "@/validations/admin.schema";

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = voterIdBatchSchema.parse(await request.json());
    const db = createServiceRoleClient();

    if (input.vendorId) {
      const { data: vendor } = await db
        .from("vendors")
        .select("id, is_active")
        .eq("id", input.vendorId)
        .maybeSingle();

      if (!vendor) throw new NotFoundError("Vendor not found");
      if (!vendor.is_active) {
        throw new ForbiddenError(
          "Cannot assign Voter IDs to a suspended vendor",
          "VENDOR_SUSPENDED",
        );
      }
    }

    const { data: settings, error: settingsError } = await db
      .from("platform_settings")
      .select("voter_id_price_cents, currency")
      .eq("id", 1)
      .single();

    if (settingsError) throw new Error(settingsError.message);
    const priceCents = settings.voter_id_price_cents;
    const currency = settings.currency ?? "USD";

    let batch = null;
    if (input.vendorId) {
      const { data: batchRow, error: batchError } = await db
        .from("voter_id_batches")
        .insert({
          event_id: input.eventId,
          vendor_id: input.vendorId,
          batch_label: input.batchLabel,
          quantity: input.quantity,
          unit_price_cents_snapshot: priceCents,
          generated_by: user.id,
        })
        .select()
        .single();

      if (batchError) throw new Error(batchError.message);
      batch = batchRow;
    }

    const generatedCodes: string[] = [];
    const voterIdRows = Array.from({ length: input.quantity }, () => {
      const { rawCode, codeHash, codePrefix } = generateVoterCode();
      generatedCodes.push(rawCode);
      return {
        event_id: input.eventId,
        batch_id: batch?.id ?? null,
        code_hash: codeHash,
        code_prefix: codePrefix,
        status: input.vendorId ? "assigned_unpaid" : "unassigned",
        price_cents_snapshot: priceCents,
        currency_snapshot: currency,
      };
    });

    const { data: insertedVoterIds, error: insertError } = await db
      .from("voter_ids")
      .insert(voterIdRows)
      .select("id");

    if (insertError) throw new Error(insertError.message);

    if (input.vendorId) {
      const assignmentRows = (insertedVoterIds ?? []).map((v) => ({
        voter_id: v.id,
        vendor_id: input.vendorId!,
        assigned_by: user.id,
        is_current: true,
      }));

      const { error: assignError } = await db
        .from("voter_id_assignments")
        .insert(assignmentRows);

      if (assignError) throw new Error(assignError.message);
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "voter_id.batch_generated",
      entityType: "voter_id_batch",
      entityId: batch?.id ?? null,
      metadata: {
        vendorId: input.vendorId ?? null,
        quantity: input.quantity,
        batchLabel: input.batchLabel,
        unitPriceCents: priceCents,
        currency,
      },
    });

    return NextResponse.json(
      { data: { batch, generatedCodes }, error: null },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
