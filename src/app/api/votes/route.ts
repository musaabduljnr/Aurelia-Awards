import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/server/auth/guards";
import { castVote } from "@/server/services/voting.service";
import { castVoteSchema } from "@/validations/vote.schema";

export async function POST(request: Request) {
  try {
    const { user } = await requireUser();
    checkRateLimit(`vote:${user.id}`, 20, 60 * 1000);

    const body = await request.json();
    const { categoryId, nominationId } = castVoteSchema.parse(body);

    const vote = await castVote(user.id, categoryId, nominationId);
    return NextResponse.json({ data: { vote }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
