import "server-only";

import { requireAdmin } from "@/server/auth/guards";
import { createServerSupabaseClient } from "@/server/db/server";

export async function listOfflinePayments() {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("payments")
    .select("id, voter_id, vendor_id, amount_cents, expected_price_cents_snapshot, payment_method, reference_number, status, created_at, verified_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to list payments: ${error.message}`);
  }

  return data ?? [];
}
