"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { DashboardStatCard } from "@/features/admin/DashboardStatCard";

interface CategoryStanding {
  categoryId: string;
  categoryName: string;
  isActive: boolean;
  totalVotes: number;
  nominees: {
    nominationId: string;
    celebrityName: string;
    stageName: string | null;
    voteCount: number;
  }[];
}

export default function AdminVotesPage() {
  const [totalVotes, setTotalVotes] = useState(0);
  const [standings, setStandings] = useState<CategoryStanding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch("/api/admin/votes");
      const json = await res.json();
      setTotalVotes(json.data?.totalVotes ?? 0);
      setStandings(json.data?.standings ?? []);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold">Votes &amp; Category Tallies</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <DashboardStatCard title="Total Recorded Votes" value={totalVotes} />
        <DashboardStatCard title="Tracked Categories" value={standings.length} />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading vote tallies...</p>
      ) : standings.length === 0 ? (
        <p className="text-sm text-muted-foreground">No categories or votes recorded yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {standings.map((cat) => (
            <section key={cat.categoryId} className="rounded-lg border border-border bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold">{cat.categoryName}</h2>
                <Badge variant="outline" className="tabular-nums-mono">
                  {cat.totalVotes} votes
                </Badge>
              </div>
              <div className="mt-4 divide-y divide-border text-sm">
                {cat.nominees.map((nom, idx) => (
                  <div key={nom.nominationId} className="flex items-center justify-between py-2">
                    <span>
                      <span className="tabular-nums-mono mr-2 text-xs text-muted-foreground">
                        #{idx + 1}
                      </span>
                      {nom.celebrityName}
                    </span>
                    <span className="tabular-nums-mono font-semibold">{nom.voteCount}</span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
