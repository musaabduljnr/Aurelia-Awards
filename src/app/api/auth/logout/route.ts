import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { logoutUser } from "@/server/services/auth.service";

export async function POST() {
  try {
    await logoutUser();
    return NextResponse.json({ data: { success: true }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
