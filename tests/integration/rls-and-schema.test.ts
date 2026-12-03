import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const migration1 = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000001_initial_schema.sql"),
  "utf8",
);
const migration2 = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000002_rls_and_storage.sql"),
  "utf8",
);

describe("Database schema & RLS migration contracts", () => {
  const requiredTables = [
    "users",
    "admin_profiles",
    "platform_settings",
    "voting_events",
    "categories",
    "celebrities",
    "nominations",
    "vendors",
    "voter_id_batches",
    "voter_ids",
    "voter_id_assignments",
    "payments",
    "votes",
    "audit_logs",
  ];

  it("enables RLS on every table", () => {
    for (const table of requiredTables) {
      expect(migration2).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it("enforces immutability triggers on votes and audit_logs", () => {
    expect(migration1).toContain("CREATE TRIGGER trg_votes_immutable");
    expect(migration1).toContain("CREATE TRIGGER trg_audit_logs_immutable");
  });

  it("enforces 1 vote per category per voter/user and 1 Voter ID per user", () => {
    expect(migration1).toContain("CONSTRAINT uq_votes_voter_category UNIQUE (voter_id, category_id)");
    expect(migration1).toContain("CONSTRAINT uq_votes_user_category UNIQUE (user_id, category_id)");
    expect(migration1).toContain("assigned_user_id UUID UNIQUE REFERENCES public.users(id)");
  });

  it("seeds default $75 USD (7500 cents) Voter ID price", () => {
    expect(migration1).toContain("voter_id_price_cents INTEGER NOT NULL DEFAULT 7500");
  });
});
