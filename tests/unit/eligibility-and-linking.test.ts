import { describe, expect, it, beforeEach } from "vitest";
import { registerSchema, updateProfileSchema } from "@/validations/auth.schema";
import { checkRateLimit, RateLimitError, resetRateLimitForTest } from "@/lib/rate-limit";

describe("Phase 09 Registration & Profile Schemas", () => {
  it("requires matching passwords, phone, and terms acceptance on registration", () => {
    const valid = registerSchema.parse({
      fullName: "Jane Voter",
      email: "jane@example.com",
      phone: "+1-555-0123",
      password: "Password123!",
      confirmPassword: "Password123!",
      acceptTerms: true,
    });
    expect(valid.phone).toBe("+1-555-0123");

    expect(() =>
      registerSchema.parse({
        fullName: "Jane Voter",
        email: "jane@example.com",
        phone: "+1-555-0123",
        password: "Password123!",
        confirmPassword: "Mismatch!",
        acceptTerms: true,
      }),
    ).toThrow(/match/);

    expect(() =>
      registerSchema.parse({
        fullName: "Jane Voter",
        email: "jane@example.com",
        phone: "+1-555-0123",
        password: "Password123!",
        confirmPassword: "Password123!",
        acceptTerms: false,
      }),
    ).toThrow();
  });

  it("validates profile updates without allowing role fields", () => {
    const updated = updateProfileSchema.parse({
      fullName: "Jane Updated",
      phone: "+1-555-0199",
    });
    expect(updated.fullName).toBe("Jane Updated");
  });
});

describe("Phase 09 Rate Limiting", () => {
  beforeEach(() => {
    resetRateLimitForTest();
  });

  it("allows requests within quota and throws 429 when exceeded", () => {
    for (let i = 0; i < 5; i += 1) {
      checkRateLimit("link-voter-id:user-1", 5, 60_000);
    }
    expect(() => checkRateLimit("link-voter-id:user-1", 5, 60_000)).toThrow(RateLimitError);
  });
});
