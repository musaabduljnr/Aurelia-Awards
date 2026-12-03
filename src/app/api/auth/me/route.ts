import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireUser } from "@/server/auth/guards";
import { getUserLinkedVoterId } from "@/server/services/voter-id.service";

export async function GET() {
  try {
    const { user, adminProfile } = await requireUser();
    const voterId = await getUserLinkedVoterId(user.id);

    return NextResponse.json(
      {
        data: {
          user,
          isAdmin: user.role === "admin" && Boolean(adminProfile?.isActive),
          voterId: voterId
            ? {
                status: voterId.status,
                codePrefix: voterId.code_prefix,
                linkedAt: voterId.linked_at,
                activatedAt: voterId.activated_at,
              }
            : null,
        },
        error: null,
      },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
