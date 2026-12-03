import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { listActiveCelebrities } from "@/server/services/catalog.service";

export async function GET() {
  try {
    const celebrities = await listActiveCelebrities();
    return NextResponse.json({ data: { celebrities }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
