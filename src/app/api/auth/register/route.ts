import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { registerVoter } from "@/server/services/auth.service";
import { registerSchema } from "@/validations/auth.schema";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = registerSchema.parse(body);
    const user = await registerVoter(input);

    return NextResponse.json({ data: { user }, error: null }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
