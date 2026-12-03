import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { settingsSchema } from "@/validations/admin.schema";

export async function GET() {
  try {
    await requireAdmin();
    const db = createServiceRoleClient();
    const [{ data, error }, { data: history }] = await Promise.all([
      db.from("platform_settings").select("*").eq("id", 1).single(),
      db
        .from("price_history")
        .select("*, users(email)")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    if (error) throw new Error(error.message);
    return NextResponse.json(
      { data: { settings: data, priceHistory: history ?? [] }, error: null },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = settingsSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data: current } = await db
      .from("platform_settings")
      .select("voter_id_price_cents, currency")
      .eq("id", 1)
      .single();

    const { data, error } = await db
      .from("platform_settings")
      .update({
        voter_id_price_cents: input.voterIdPriceCents,
        updated_by: user.id,
      })
      .eq("id", 1)
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (current && current.voter_id_price_cents !== input.voterIdPriceCents) {
      await db.from("price_history").insert({
        previous_price_cents: current.voter_id_price_cents,
        new_price_cents: input.voterIdPriceCents,
        currency: current.currency ?? "USD",
        changed_by: user.id,
      });
    }

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "settings.price_updated",
      entityType: "platform_settings",
      entityId: "1",
      metadata: {
        previousPriceCents: current?.voter_id_price_cents ?? null,
        newPriceCents: input.voterIdPriceCents,
      },
    });

    return NextResponse.json({ data: { settings: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
