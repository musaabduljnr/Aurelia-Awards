import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/errors";
import { createServerSupabaseClient } from "@/server/db/server";

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("platform_settings")
      .select("voter_id_price_cents, currency")
      .eq("id", 1)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return NextResponse.json(
      {
        data: {
          voterIdPriceCents: data.voter_id_price_cents,
          currency: data.currency,
        },
        error: null,
      },
      { status: 200 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
