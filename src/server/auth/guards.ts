import "server-only";

import { createServerSupabaseClient } from "@/server/db/server";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import type { AdminProfile, AppUser, AuthenticatedContext } from "@/types/domain.types";

export async function getAuthenticatedContext(): Promise<AuthenticatedContext | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    return null;
  }

  const { data: userRow, error: userError } = await supabase
    .from("users")
    .select("id, email, full_name, role, is_suspended, created_at, updated_at")
    .eq("id", authUser.id)
    .single();

  if (userError || !userRow) {
    return null;
  }

  const appUser: AppUser = {
    id: userRow.id,
    email: userRow.email,
    fullName: userRow.full_name,
    role: userRow.role,
    isSuspended: userRow.is_suspended,
    createdAt: userRow.created_at,
    updatedAt: userRow.updated_at,
  };

  let adminProfile: AdminProfile | null = null;
  if (appUser.role === "admin") {
    const { data: adminRow } = await supabase
      .from("admin_profiles")
      .select("user_id, title, is_super_admin, is_active")
      .eq("user_id", appUser.id)
      .single();

    if (adminRow) {
      adminProfile = {
        userId: adminRow.user_id,
        title: adminRow.title,
        isSuperAdmin: adminRow.is_super_admin,
        isActive: adminRow.is_active,
      };
    }
  }

  return { user: appUser, adminProfile };
}

export async function requireUser(): Promise<AuthenticatedContext> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    throw new UnauthorizedError();
  }
  if (ctx.user.isSuspended) {
    throw new ForbiddenError("Account is suspended", "ACCOUNT_SUSPENDED");
  }
  return ctx;
}

export async function requireAdmin(): Promise<AuthenticatedContext> {
  const ctx = await requireUser();
  if (ctx.user.role !== "admin" || !ctx.adminProfile?.isActive) {
    throw new ForbiddenError("Administrator privileges required", "ADMIN_REQUIRED");
  }
  return ctx;
}
