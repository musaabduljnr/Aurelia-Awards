import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { getAdminResultsPreview } from "@/server/services/results.service";
import { uuidSchema } from "@/validations/common.schema";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const eventId = uuidSchema.parse(searchParams.get("eventId"));

    const preview = await getAdminResultsPreview(eventId);
    return NextResponse.json({ data: preview, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
