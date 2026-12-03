import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { checkVoterEligibility } from "@/server/services/eligibility.service";
import { uuidSchema } from "@/validations/common.schema";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryIdParam = searchParams.get("categoryId");
    const categoryId = categoryIdParam ? uuidSchema.parse(categoryIdParam) : undefined;

    const eligibility = await checkVoterEligibility(categoryId);
    return NextResponse.json({ data: eligibility, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
