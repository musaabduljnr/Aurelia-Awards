import Link from "next/link";
import { getAuthenticatedContext } from "@/server/auth/guards";
import { getUserLinkedVoterId } from "@/server/services/voter-id.service";
import { listActiveVendors } from "@/server/services/vendor.service";
import { VoterIDVerificationForm } from "@/features/voter-id/VoterIDVerificationForm";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function LinkVoterIdPage() {
  const ctx = await getAuthenticatedContext();
  const vendors = await listActiveVendors();

  let existingVoterId: {
    codePrefix: string;
    status: string;
    linkedAt: string | null;
  } | null = null;

  if (ctx) {
    const linked = await getUserLinkedVoterId(ctx.user.id);
    if (linked) {
      existingVoterId = {
        codePrefix: linked.code_prefix,
        status: linked.status,
        linkedAt: linked.linked_at,
      };
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 md:px-6">
      <h1 className="font-serif text-3xl font-bold text-foreground">Link Your Voter ID</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Each registered account can link one verified Voter ID obtained from an authorized vendor.
      </p>

      <div className="mt-8">
        {!ctx ? (
          <div className="rounded-lg border border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Please sign in or register an account before linking your Voter ID.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link href="/login?redirect=/link-voter-id">
                <Button>Sign In</Button>
              </Link>
              <Link href="/register">
                <Button variant="outline">Register</Button>
              </Link>
            </div>
          </div>
        ) : (
          <VoterIDVerificationForm existingVoterId={existingVoterId} />
        )}
      </div>

      {vendors.length > 0 && (
        <div className="mt-10">
          <h2 className="font-serif text-xl font-semibold text-foreground">
            Need a Voter ID? Authorized Vendors
          </h2>
          <div className="mt-4 space-y-3">
            {vendors.map((v) => (
              <div
                key={v.id}
                className="flex flex-col justify-between gap-2 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-foreground">{v.name}</p>
                  {v.location && <p className="text-xs text-muted-foreground">{v.location}</p>}
                </div>
                <div className="text-xs text-muted-foreground">
                  {v.email ? `Email: ${v.email} · ` : ""}
                  <span className="tabular-nums-mono">WhatsApp: {v.whatsapp}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
