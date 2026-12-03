import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { requireUser } from "@/server/auth/guards";
import { createServerSupabaseClient } from "@/server/db/server";
import { getUserLinkedVoterId } from "@/server/services/voter-id.service";
import { updateProfileSchema } from "@/validations/auth.schema";

export async function GET() {
  try {
    const { user } = await requireUser();
    const supabase = await createServerSupabaseClient();

    const [{ data: profile }, voterId, { data: votes }] = await Promise.all([
      supabase
        .from("users")
        .select("id, email, full_name, phone, role, is_suspended, terms_accepted_at, created_at")
        .eq("id", user.id)
        .single(),
      getUserLinkedVoterId(user.id),
      supabase
        .from("votes")
        .select("id, created_at, categories(name), nominations(celebrities(full_name))")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    return NextResponse.json(
      {
        data: {
          profile,
          voterId: voterId
            ? {
                codePrefix: voterId.code_prefix,
                status: voterId.status,
                linkedAt: voterId.linked_at,
                activatedAt: voterId.activated_at,
              }
            : null,
          votingHistory: votes ?? [],
        },
        error: null,
      },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { user } = await requireUser();
    const input = updateProfileSchema.parse(await request.json());
    const supabase = await createServerSupabaseClient();

    // Never allow updating role or is_suspended from user profile endpoint
    const { data, error } = await supabase
      .from("users")
      .update({
        full_name: input.fullName,
        phone: input.phone,
      })
      .eq("id", user.id)
      .select("id, email, full_name, phone, role, is_suspended")
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({ data: { profile: data }, error: null }, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
