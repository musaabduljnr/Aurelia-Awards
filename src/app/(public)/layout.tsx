import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { getAuthenticatedContext } from "@/server/auth/guards";
import { getUserLinkedVoterId } from "@/server/services/voter-id.service";

export default async function PublicPortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let userEmail: string | null = null;
  let voterIdPrefix: string | null = null;
  let voterIdStatus: string | null = null;

  try {
    const ctx = await getAuthenticatedContext();
    if (ctx) {
      userEmail = ctx.user.email;
      const linked = await getUserLinkedVoterId(ctx.user.id);
      if (linked) {
        voterIdPrefix = linked.code_prefix;
        voterIdStatus = linked.status;
      }
    }
  } catch {
    // Allow public rendering even if env/session is unavailable during static build
  }

  return (
    <div className="public-dark flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader
        userEmail={userEmail}
        voterIdPrefix={voterIdPrefix}
        voterIdStatus={voterIdStatus}
      />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
