import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { listActiveVendors } from "@/server/services/vendor.service";

export async function GET() {
  try {
    const vendors = await listActiveVendors();
    return NextResponse.json({ data: { vendors }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
