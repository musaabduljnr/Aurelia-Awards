import { Lock, CheckCircle2 } from "lucide-react";
import { createServerSupabaseClient } from "@/server/db/server";
import { getPublishedEventResults } from "@/server/services/results.service";
import { ResultsDisplay } from "@/features/results/ResultsDisplay";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function PublicResultsPage() {
  const supabase = await createServerSupabaseClient();
  const { data: event } = await supabase
    .from("voting_events")
    .select("id, title, status, results_published")
    .in("status", ["open", "closed"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const isPublished = Boolean(
    event && event.status === "closed" && event.results_published === true,
  );

  const results = isPublished && event ? await getPublishedEventResults(event.id) : [];

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-12 md:px-6">
      <div className="mb-8">
        <Badge
          variant={isPublished ? "success" : "warning"}
          className="mb-3 gap-1.5 uppercase tracking-widest"
        >
          {isPublished ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Voting Closed · Official Results Published
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              Results Pending Publication
            </>
          )}
        </Badge>
        <h1 className="font-serif text-3xl font-bold text-foreground md:text-4xl">
          {event?.title ?? "Official Award Results"}
        </h1>
      </div>

      {!isPublished ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-primary" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-foreground">
            Results Are Not Yet Available
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Official voting results will become publicly visible once the voting period closes and the administrator publishes the certified results.
          </p>
        </div>
      ) : (
        <ResultsDisplay categories={results} />
      )}
    </div>
  );
}
