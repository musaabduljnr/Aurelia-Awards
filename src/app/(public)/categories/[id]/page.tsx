import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createServerSupabaseClient } from "@/server/db/server";
import { getAuthenticatedContext } from "@/server/auth/guards";
import { listActiveVendors } from "@/server/services/vendor.service";
import { CelebrityCard } from "@/features/voting/CelebrityCard";

export const dynamic = "force-dynamic";

export default async function CategoryDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const { data: category } = await supabase
    .from("categories")
    .select("id, event_id, name, description")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (!category) {
    notFound();
  }

  const [{ data: nominations }, { data: settings }, vendors, ctx] = await Promise.all([
    supabase
      .from("nominations")
      .select("id, celebrities(id, full_name, stage_name, bio, image_path)")
      .eq("category_id", id)
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase.from("platform_settings").select("voter_id_price_cents").eq("id", 1).single(),
    listActiveVendors(),
    getAuthenticatedContext(),
  ]);

  let votedNominationId: string | null = null;
  if (ctx) {
    const { data: existingVote } = await supabase
      .from("votes")
      .select("nomination_id")
      .eq("user_id", ctx.user.id)
      .eq("category_id", id)
      .maybeSingle();
    votedNominationId = existingVote?.nomination_id ?? null;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
      <Link href="/categories" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" />
        All Categories
      </Link>

      <h1 className="mt-4 font-serif text-3xl font-bold text-foreground">{category.name}</h1>
      {category.description && (
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{category.description}</p>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {(nominations ?? []).map((nom) => {
          const cel = Array.isArray(nom.celebrities) ? nom.celebrities[0] : nom.celebrities;
          if (!cel) return null;
          const imageUrl = cel.image_path
            ? `${supabaseUrl}/storage/v1/object/public/nominees/${cel.image_path}`
            : null;

          return (
            <CelebrityCard
              key={nom.id}
              nominationId={nom.id}
              categoryId={category.id}
              categoryName={category.name}
              celebrityId={cel.id}
              celebrityName={cel.full_name}
              stageName={cel.stage_name}
              bio={cel.bio}
              imageUrl={imageUrl}
              hasVotedInCategory={votedNominationId !== null}
              votedForThisNominee={votedNominationId === nom.id}
              activeVendors={vendors}
              voterIdPriceCents={settings?.voter_id_price_cents ?? 7500}
              isAuthenticated={Boolean(ctx)}
            />
          );
        })}
      </div>
    </div>
  );
}
