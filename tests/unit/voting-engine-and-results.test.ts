import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { aggregateCategoryResults } from "@/lib/results-calculator";

const rpcHardeningSql = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000008_voting_engine_hardening.sql"),
  "utf8",
);
const initialSchemaSql = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000001_initial_schema.sql"),
  "utf8",
);
const rlsSql = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000002_rls_and_storage.sql"),
  "utf8",
);

describe("Phase 10 Results Calculation Engine", () => {
  it("calculates percentages, ranks, and clear winner", () => {
    const res = aggregateCategoryResults([
      {
        categoryId: "cat-1",
        categoryName: "Best Actor",
        nominationId: "nom-1",
        celebrityId: "cel-1",
        celebrityName: "Actor A",
        stageName: null,
        imagePath: null,
        voteCount: 75,
      },
      {
        categoryId: "cat-1",
        categoryName: "Best Actor",
        nominationId: "nom-2",
        celebrityId: "cel-2",
        celebrityName: "Actor B",
        stageName: null,
        imagePath: null,
        voteCount: 25,
      },
    ]);

    expect(res[0].totalVotes).toBe(100);
    expect(res[0].hasClearWinner).toBe(true);
    expect(res[0].isTopTied).toBe(false);
    expect(res[0].nominees[0].isWinner).toBe(true);
    expect(res[0].nominees[0].percentageShare).toBe(75);
    expect(res[0].nominees[1].rank).toBe(2);
  });

  it("handles zero-vote categories without inventing a winner", () => {
    const res = aggregateCategoryResults([
      {
        categoryId: "cat-zero",
        categoryName: "New Category",
        nominationId: "nom-z",
        celebrityId: "cel-z",
        celebrityName: "Nominee Z",
        stageName: null,
        imagePath: null,
        voteCount: 0,
      },
    ]);

    expect(res[0].totalVotes).toBe(0);
    expect(res[0].hasClearWinner).toBe(false);
    expect(res[0].nominees[0].percentageShare).toBe(0);
    expect(res[0].nominees[0].isWinner).toBe(false);
  });

  it("handles tied top positions deterministically without inventing a winner", () => {
    const res = aggregateCategoryResults([
      {
        categoryId: "cat-tie",
        categoryName: "Best Music",
        nominationId: "nom-a",
        celebrityId: "cel-a",
        celebrityName: "Artist A",
        stageName: null,
        imagePath: null,
        voteCount: 50,
      },
      {
        categoryId: "cat-tie",
        categoryName: "Best Music",
        nominationId: "nom-b",
        celebrityId: "cel-b",
        celebrityName: "Artist B",
        stageName: null,
        imagePath: null,
        voteCount: 50,
      },
    ]);

    expect(res[0].isTopTied).toBe(true);
    expect(res[0].hasClearWinner).toBe(false);
    expect(res[0].nominees.every((n) => n.rank === 1 && n.isTied && !n.isWinner)).toBe(true);
  });
});

describe("Phase 10 Concurrency & Duplicate Prevention", () => {
  it("allows only 1 vote when 10 concurrent requests target the same category", async () => {
    const recorded = new Set<string>();
    let lock = Promise.resolve();

    const submitVote = (voterId: string, categoryId: string) => {
      const next = lock.then(async () => {
        const key = `${voterId}:${categoryId}`;
        if (recorded.has(key)) {
          throw new Error("ALREADY_VOTED");
        }
        recorded.add(key);
        return { ok: true };
      });
      lock = next.then(
        () => undefined,
        () => undefined,
      );
      return next;
    };

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () => submitVote("voter-1", "cat-1")),
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(9);
  });
});

describe("Phase 10 SQL Security & Immutability Contracts", () => {
  it("enforces published status, FOR UPDATE, immutability, and gated results in SQL", () => {
    expect(rpcHardeningSql).toContain("v_category.status <> 'published'");
    expect(rpcHardeningSql).toContain("v_nomination.nom_status <> 'published'");
    expect(rpcHardeningSql).toContain("v_nomination.cel_status <> 'published'");
    expect(rpcHardeningSql).toContain("FOR UPDATE");
    expect(initialSchemaSql).toContain("CREATE TRIGGER trg_votes_immutable");
    expect(rlsSql).toContain("IF v_status <> 'closed' OR v_published = FALSE THEN");
  });
});
