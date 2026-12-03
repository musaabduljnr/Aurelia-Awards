import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";
import { writeAuditLog } from "@/server/services/audit.service";
import { votingEventSchema } from "@/validations/admin.schema";

export async function GET() {
  try {
    await requireAdmin();
    const db = createServiceRoleClient();
    const { data, error } = await db
      .from("voting_events")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return NextResponse.json({ data: { events: data ?? [] }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireAdmin();
    const input = votingEventSchema.parse(await request.json());
    const db = createServiceRoleClient();

    const { data, error } = await db
      .from("voting_events")
      .insert({
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        status: input.status,
        voting_starts_at: input.votingStartsAt ?? null,
        voting_ends_at: input.votingEndsAt ?? null,
        created_by: user.id,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await writeAuditLog({
      actorId: user.id,
      actorRole: "admin",
      action: "event.created",
      entityType: "voting_event",
      entityId: data.id,
      metadata: { title: data.title, status: data.status },
    });

    return NextResponse.json({ data: { event: data }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
