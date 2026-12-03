import "server-only";

import { createServerSupabaseClient } from "@/server/db/server";
import { getPublicEnv } from "@/lib/env";
import { ConflictError, ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { getAuthenticatedContext } from "@/server/auth/guards";
import { writeAuditLog } from "@/server/services/audit.service";
import type { LoginInput, RecoverPasswordInput, RegisterInput } from "@/validations/auth.schema";

export async function registerVoter(input: RegisterInput) {
  const supabase = await createServerSupabaseClient();
  const { NEXT_PUBLIC_APP_URL } = getPublicEnv();

  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: {
        full_name: input.fullName,
        phone: input.phone,
        terms_accepted_at: new Date().toISOString(),
      },
      emailRedirectTo: `${NEXT_PUBLIC_APP_URL}/api/auth/callback`,
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      throw new ConflictError("An account with this email already exists", "EMAIL_EXISTS");
    }
    throw new UnauthorizedError(error.message);
  }

  return {
    id: data.user?.id ?? null,
    email: data.user?.email ?? input.email,
    role: "voter" as const,
  };
}

export async function loginUser(input: LoginInput) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });

  if (error || !data.user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    throw new UnauthorizedError("User profile not found");
  }

  if (ctx.user.isSuspended) {
    await supabase.auth.signOut();
    throw new ForbiddenError("Account is suspended", "ACCOUNT_SUSPENDED");
  }

  if (ctx.user.role === "admin") {
    await writeAuditLog({
      actorId: ctx.user.id,
      actorRole: "admin",
      action: "auth.admin_login",
      entityType: "user",
      entityId: ctx.user.id,
    });
  }

  return ctx.user;
}

export async function logoutUser() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
}

export async function requestPasswordRecovery(input: RecoverPasswordInput) {
  const supabase = await createServerSupabaseClient();
  const { NEXT_PUBLIC_APP_URL } = getPublicEnv();

  const { error } = await supabase.auth.resetPasswordForEmail(input.email, {
    redirectTo: `${NEXT_PUBLIC_APP_URL}/api/auth/callback?next=/reset-password`,
  });

  if (error) {
    throw new UnauthorizedError(error.message);
  }
}
