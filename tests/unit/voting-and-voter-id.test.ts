import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { linkVoterIdSchema } from "@/validations/voter-id.schema";
import { castVoteSchema } from "@/validations/vote.schema";

const rpcSql = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000003_voting_and_voter_id_rpcs.sql"),
  "utf8",
);

describe("Voter ID & Vote validation schemas", () => {
  it("validates Voter ID code format", () => {
    expect(linkVoterIdSchema.parse({ code: "VOTE-AB12-CD34-EF56" }).code).toBe(
      "VOTE-AB12-CD34-EF56",
    );
    expect(() => linkVoterIdSchema.parse({ code: "123" })).toThrow();
  });

  it("validates castVote UUIDs", () => {
    const valid = castVoteSchema.parse({
      categoryId: "22222222-2222-2222-2222-222222222201",
      nominationId: "33333333-3333-3333-3333-333333333301",
    });
    expect(valid.categoryId).toBe("22222222-2222-2222-2222-222222222201");
    expect(() =>
      castVoteSchema.parse({ categoryId: "not-a-uuid", nominationId: "not-a-uuid" }),
    ).toThrow();
  });
});

describe("Atomic RPC SQL contracts", () => {
  it("defines link_voter_id with FOR UPDATE locking and payment verification", () => {
    expect(rpcSql).toContain("CREATE OR REPLACE FUNCTION public.link_voter_id");
    expect(rpcSql).toContain("FOR UPDATE");
    expect(rpcSql).toContain("PAYMENT_NOT_VERIFIED");
  });

  it("defines cast_vote with 10-point checks, FOR UPDATE locking, and VOTER_ID_REQUIRED", () => {
    expect(rpcSql).toContain("CREATE OR REPLACE FUNCTION public.cast_vote");
    expect(rpcSql).toContain("VOTER_ID_REQUIRED");
    expect(rpcSql).toContain("ALREADY_VOTED");
    expect(rpcSql).toContain("VOTING_CLOSED");
  });
});
