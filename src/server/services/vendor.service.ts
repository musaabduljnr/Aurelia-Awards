import "server-only";

import { createServerSupabaseClient } from "@/server/db/server";
import type { Vendor } from "@/types/domain.types";

export async function listActiveVendors(): Promise<Vendor[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("vendors")
    .select("id, name, phone, whatsapp, location, is_active")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch active vendors: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    whatsapp: row.whatsapp,
    location: row.location,
    isActive: row.is_active,
  }));
}
