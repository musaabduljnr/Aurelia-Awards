import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireAdmin } from "@/server/auth/guards";
import { getAdminDashboardData } from "@/server/services/admin.service";

export async function GET() {
  try {
    await requireAdmin();
    const dashboard = await getAdminDashboardData();
    return NextResponse.json({ data: dashboard, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
