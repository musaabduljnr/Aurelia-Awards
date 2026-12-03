import { describe, expect, it, vi } from "vitest";
import { registerSchema, loginSchema, recoverPasswordSchema } from "@/validations/auth.schema";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";

vi.mock("@/server/db/server", () => ({
  createServerSupabaseClient: vi.fn(),
  createServiceRoleClient: vi.fn(),
}));

describe("Auth validation schemas", () => {
  it("accepts valid voter registration input", () => {
    const parsed = registerSchema.parse({
      email: "voter@example.com",
      password: "StrongPassword123!",
      confirmPassword: "StrongPassword123!",
      fullName: "Jane Voter",
      phone: "+1-555-0123",
      acceptTerms: true,
    });
    expect(parsed.email).toBe("voter@example.com");
  });

  it("rejects weak passwords during registration", () => {
    expect(() =>
      registerSchema.parse({
        email: "voter@example.com",
        password: "short",
        fullName: "Jane Voter",
      }),
    ).toThrow();
  });

  it("validates login and recovery schemas", () => {
    expect(loginSchema.parse({ email: "a@b.com", password: "secret" }).email).toBe("a@b.com");
    expect(recoverPasswordSchema.parse({ email: "a@b.com" }).email).toBe("a@b.com");
  });
});

describe("Authorization error classes", () => {
  it("uses 401 for UnauthorizedError and 403 for ForbiddenError", () => {
    expect(new UnauthorizedError().statusCode).toBe(401);
    expect(new ForbiddenError("Admin required", "ADMIN_REQUIRED").statusCode).toBe(403);
  });
});
