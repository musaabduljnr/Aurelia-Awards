/**
 * Development-only script to provision an initial administrator.
 * Reads credentials from environment variables; never hardcode production secrets.
 *
 * Usage:
 *   DEV_ADMIN_EMAIL=admin@example.com DEV_ADMIN_PASSWORD=... node scripts/seed-admin.mjs
 */
import fs from "fs";
import path from "path";
import dns from "dns";
import net from "net";
import { createClient } from "@supabase/supabase-js";

dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.DEV_ADMIN_EMAIL;
const password = process.env.DEV_ADMIN_PASSWORD;

if (!url || !serviceKey || !email || !password) {
  console.error(
    "Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEV_ADMIN_EMAIL, DEV_ADMIN_PASSWORD",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Initial Administrator" },
  });

  if (createError) {
    console.error("Failed to create auth user:", createError.message);
    process.exit(1);
  }

  const userId = created.user.id;

  const { error: roleError } = await supabase
    .from("users")
    .update({ role: "admin" })
    .eq("id", userId);

  if (roleError) {
    console.error("Failed to promote user role:", roleError.message);
    process.exit(1);
  }

  const { error: profileError } = await supabase.from("admin_profiles").upsert({
    user_id: userId,
    title: "Super Administrator",
    is_super_admin: true,
    is_active: true,
  });

  if (profileError) {
    console.error("Failed to create admin profile:", profileError.message);
    process.exit(1);
  }

  console.log(`Development admin provisioned: ${email} (${userId})`);
}

main();
