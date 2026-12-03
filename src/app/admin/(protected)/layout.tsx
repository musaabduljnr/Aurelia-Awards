import { redirect } from "next/navigation";
import { getAuthenticatedContext } from "@/server/auth/guards";
import { AdminShell } from "@/components/layout/AdminShell";

export default async function ProtectedAdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ctx = await getAuthenticatedContext();

  if (!ctx) {
    redirect("/admin/login");
  }

  if (ctx.user.isSuspended || ctx.user.role !== "admin" || !ctx.adminProfile?.isActive) {
    redirect("/");
  }

  return <AdminShell adminEmail={ctx.user.email}>{children}</AdminShell>;
}
