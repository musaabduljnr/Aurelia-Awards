import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { listActiveNominations } from "@/server/services/catalog.service";
import { uuidSchema } from "@/validations/common.schema";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const eventIdParam = searchParams.get("eventId");
    const categoryIdParam = searchParams.get("categoryId");

    const eventId = eventIdParam ? uuidSchema.parse(eventIdParam) : undefined;
    const categoryId = categoryIdParam ? uuidSchema.parse(categoryIdParam) : undefined;

    const nominations = await listActiveNominations(eventId, categoryId);
    return NextResponse.json({ data: { nominations }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
