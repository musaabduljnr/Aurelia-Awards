import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { listActiveCategories } from "@/server/services/catalog.service";
import { uuidSchema } from "@/validations/common.schema";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const eventIdParam = searchParams.get("eventId");
    const eventId = eventIdParam ? uuidSchema.parse(eventIdParam) : undefined;

    const categories = await listActiveCategories(eventId);
    return NextResponse.json({ data: { categories }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
