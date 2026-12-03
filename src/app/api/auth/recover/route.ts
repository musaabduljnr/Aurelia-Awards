import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requestPasswordRecovery } from "@/server/services/auth.service";
import { recoverPasswordSchema } from "@/validations/auth.schema";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = recoverPasswordSchema.parse(body);
    await requestPasswordRecovery(input);

    return NextResponse.json(
      {
        data: {
          message: "If an account exists for that email, a password recovery link has been sent.",
        },
        error: null,
      },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
