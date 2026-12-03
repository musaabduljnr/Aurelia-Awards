import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { generateVoterCode, hashVoterCode, normalizeVoterCode } from "@/lib/crypto";
import { getPublicEnv, getServiceRoleKey } from "@/lib/env";

describe("Environment configuration", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("validates public Supabase environment variables", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key-placeholder";

    const env = getPublicEnv();
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://example.supabase.co");
    expect(env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBe("anon-key-placeholder");
  });

  it("throws when NEXT_PUBLIC_SUPABASE_URL is missing or invalid", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "not-a-url";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";

    expect(() => getPublicEnv()).toThrow();
  });

  it("blocks service role key access if window is defined", () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-secret";
    vi.stubGlobal("window", {});
    expect(() => getServiceRoleKey()).toThrow(/browser/);
    vi.unstubAllGlobals();
  });
});

describe("Voter ID cryptographic generation & hashing", () => {
  it("generates unique VOTE-XXXX-XXXX-XXXX codes with matching SHA-256 hash", () => {
    const a = generateVoterCode();
    const b = generateVoterCode();

    expect(a.rawCode).toMatch(/^VOTE-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(a.codePrefix).toMatch(/^VOTE-[0-9A-Z]{4}-\*\*\*\*$/);
    expect(a.codeHash).toHaveLength(64);
    expect(a.rawCode).not.toBe(b.rawCode);
    expect(hashVoterCode(a.rawCode.toLowerCase())).toBe(a.codeHash);
    expect(normalizeVoterCode(" vote-ab12-cd34-ef56 ")).toBe("VOTEAB12CD34EF56");
  });
});
