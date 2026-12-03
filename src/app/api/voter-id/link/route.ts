import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/server/auth/guards";
import { linkVoterIdToUser } from "@/server/services/voter-id.service";
import { linkVoterIdSchema } from "@/validations/voter-id.schema";

export async function POST(request: Request) {
  try {
    const { user } = await requireUser();
    checkRateLimit(`link-voter-id:${user.id}`, 5, 5 * 60 * 1000);

    const body = await request.json();
    const { code } = linkVoterIdSchema.parse(body);

    const linked = await linkVoterIdToUser(user.id, code);
    return NextResponse.json({ data: { voterId: linked }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
