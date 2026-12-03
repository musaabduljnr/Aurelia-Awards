import { createServerSupabaseClient } from "@/server/db/server";
import { CategoryCard } from "@/features/voting/CategoryCard";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const supabase = await createServerSupabaseClient();

  const [{ data: event }, { data: cats }] = await Promise.all([
    supabase
      .from("voting_events")
      .select("status")
      .in("status", ["open", "closed"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("categories")
      .select("id, name, description, nominations(count)")
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
  ]);

  const votingOpen = event?.status === "open";
  const categories = (cats ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    nomineeCount: Array.isArray(c.nominations) ? (c.nominations[0]?.count ?? 0) : 0,
  }));

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6">
      <h1 className="font-serif text-3xl font-bold text-foreground">Award Categories</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Browse all active award categories and select a category to vote.
      </p>

      {categories.length === 0 ? (
        <div className="mt-8 rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No categories available.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <CategoryCard
              key={cat.id}
              id={cat.id}
              name={cat.name}
              description={cat.description}
              nomineeCount={cat.nomineeCount}
              votingOpen={votingOpen}
            />
          ))}
        </div>
      )}
    </div>
  );
}
