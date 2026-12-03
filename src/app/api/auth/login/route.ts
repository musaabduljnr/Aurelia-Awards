import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { checkRateLimit } from "@/lib/rate-limit";
import { loginUser } from "@/server/services/auth.service";
import { loginSchema } from "@/validations/auth.schema";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    checkRateLimit(`login:${ip}`, 10, 60 * 1000);

    const body = await request.json();
    const input = loginSchema.parse(body);
    const user = await loginUser(input);

    return NextResponse.json({ data: { user }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
