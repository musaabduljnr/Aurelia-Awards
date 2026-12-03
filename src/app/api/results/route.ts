import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { getPublishedEventResults } from "@/server/services/results.service";
import { uuidSchema } from "@/validations/common.schema";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const eventId = uuidSchema.parse(searchParams.get("eventId"));
    const results = await getPublishedEventResults(eventId);

    return NextResponse.json(
      { data: { published: true, results }, error: null },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
