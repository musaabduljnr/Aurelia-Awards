import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireUser } from "@/server/auth/guards";
import { getUserVotesForEvent } from "@/server/services/voting.service";
import { uuidSchema } from "@/validations/common.schema";

export async function GET(request: Request) {
  try {
    const { user } = await requireUser();
    const { searchParams } = new URL(request.url);
    const eventId = uuidSchema.parse(searchParams.get("eventId"));

    const votes = await getUserVotesForEvent(user.id, eventId);
    return NextResponse.json({ data: { votes }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
