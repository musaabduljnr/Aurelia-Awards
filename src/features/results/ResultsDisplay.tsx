"use client";

import { useState } from "react";
import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { CategoryResultSummary } from "@/lib/results-calculator";

interface ResultsDisplayProps {
  categories: CategoryResultSummary[];
}

export function ResultsDisplay({ categories }: ResultsDisplayProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    categories[0]?.categoryId ?? "",
  );

  if (categories.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No category results available.
      </div>
    );
  }

  const activeCategory =
    categories.find((c) => c.categoryId === selectedCategoryId) ?? categories[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <label htmlFor="results-cat" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Select Award Category
        </label>
        <select
          id="results-cat"
          value={activeCategory.categoryId}
          onChange={(e) => setSelectedCategoryId(e.target.value)}
          className="h-10 rounded-md border border-border bg-card px-3 text-sm text-foreground"
        >
          {categories.map((cat) => (
            <option key={cat.categoryId} value={cat.categoryId}>
              {cat.categoryName} ({cat.totalVotes} votes)
            </option>
          ))}
        </select>
      </div>

      <section className="rounded-lg border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <h2 className="font-serif text-2xl font-bold text-foreground">
            {activeCategory.categoryName}
          </h2>
          <div className="flex items-center gap-2">
            {activeCategory.isTopTied && (
              <Badge variant="warning">Top Position Tied</Badge>
            )}
            <Badge variant="outline" className="tabular-nums-mono">
              {activeCategory.totalVotes} Total Votes
            </Badge>
          </div>
        </div>

        {activeCategory.totalVotes === 0 ? (
          <p className="mt-6 text-sm text-muted-foreground">
            No votes were recorded in this category.
          </p>
        ) : (
          <div className="mt-6 space-y-4">
            {activeCategory.nominees.map((nom) => (
              <div
                key={nom.nominationId}
                className="rounded-md border border-border bg-[#1B1B1E] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums-mono text-sm font-bold text-primary">
                      #{nom.rank}
                    </span>
                    <div>
                      <p className="font-serif text-lg font-semibold text-foreground">
                        {nom.celebrityName}
                      </p>
                      {nom.stageName && (
                        <p className="text-xs text-muted-foreground">{nom.stageName}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {nom.isWinner && (
                      <Badge variant="default" className="gap-1 uppercase">
                        <Trophy className="h-3 w-3" />
                        Official Winner
                      </Badge>
                    )}
                    {nom.isTied && !nom.isWinner && (
                      <Badge variant="warning">Tied</Badge>
                    )}
                    <span className="tabular-nums-mono text-sm font-semibold text-foreground">
                      {nom.voteCount} ({nom.percentageShare}%)
                    </span>
                  </div>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#131316]">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${nom.percentageShare}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
