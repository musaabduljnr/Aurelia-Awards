import { createServerSupabaseClient } from "@/server/db/server";
import { HeroSection } from "@/features/voting/HeroSection";
import { CategoryCard } from "@/features/voting/CategoryCard";

export const dynamic = "force-dynamic";

export default async function PublicHomePage() {
  let eventTitle = "Aurelia Awards 2026";
  let eventStatus: "draft" | "open" | "closed" = "draft";
  let voterIdPriceCents = 7500;
  let categories: {
    id: string;
    name: string;
    description: string | null;
    nomineeCount: number;
  }[] = [];

  try {
    const supabase = await createServerSupabaseClient();

    const [{ data: settings }, { data: event }, { data: cats }] = await Promise.all([
      supabase.from("platform_settings").select("voter_id_price_cents").eq("id", 1).single(),
      supabase
        .from("voting_events")
        .select("id, title, status")
        .in("status", ["open", "closed"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("categories")
        .select("id, name, description, nominations(count)")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .limit(6),
    ]);

    if (settings?.voter_id_price_cents) {
      voterIdPriceCents = settings.voter_id_price_cents;
    }
    if (event) {
      eventTitle = event.title;
      eventStatus = event.status as "draft" | "open" | "closed";
    }
    if (cats) {
      categories = cats.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        nomineeCount: Array.isArray(c.nominations) ? (c.nominations[0]?.count ?? 0) : 0,
      }));
    }
  } catch {
    // Render gracefully if DB is not yet configured
  }

  return (
    <>
      <HeroSection
        eventTitle={eventTitle}
        eventStatus={eventStatus}
        voterIdPriceCents={voterIdPriceCents}
      />

      <section className="mx-auto max-w-[1200px] px-4 py-12 md:px-6">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold text-foreground md:text-3xl">
              Featured Categories
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Select a category to browse official nominees and cast your ballot.
            </p>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No active award categories are published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <CategoryCard
                key={cat.id}
                id={cat.id}
                name={cat.name}
                description={cat.description}
                nomineeCount={cat.nomineeCount}
                votingOpen={eventStatus === "open"}
              />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-border bg-[#0E0E11] py-12">
        <div className="mx-auto max-w-[1200px] px-4 md:px-6">
          <h2 className="text-center font-serif text-2xl font-bold text-foreground md:text-3xl">
            How Voting Works
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Obtain a Voter ID",
                desc: "Purchase an official Voter ID offline from any authorized vendor.",
              },
              {
                step: "02",
                title: "Verify & Link Account",
                desc: "Register an account and link your verified Voter ID code once.",
              },
              {
                step: "03",
                title: "Cast Your Ballot",
                desc: "Vote for one nominee per category before the voting window closes.",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-lg border border-border bg-card p-6">
                <span className="tabular-nums-mono text-xs font-semibold text-primary">
                  STEP {item.step}
                </span>
                <h3 className="mt-2 font-serif text-xl font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
