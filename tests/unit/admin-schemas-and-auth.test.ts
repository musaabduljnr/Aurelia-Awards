import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  vendorSchema,
  voterIdBatchSchema,
  verifyPaymentSchema,
  settingsSchema,
} from "@/validations/admin.schema";

describe("Admin validation schemas", () => {
  it("validates vendor contact creation without login credentials", () => {
    const parsed = vendorSchema.parse({
      vendorCode: "VND-099",
      name: "Authorized Desk",
      email: "desk@example.com",
      whatsapp: "+1-555-0199",
    });
    expect(parsed.isActive).toBe(true);
  });

  it("enforces Voter ID batch quantity bounds (1..500)", () => {
    expect(() =>
      voterIdBatchSchema.parse({
        eventId: "11111111-1111-1111-1111-111111111111",
        vendorId: "44444444-4444-4444-4444-444444444401",
        quantity: 0,
        batchLabel: "Batch-0",
      }),
    ).toThrow();
  });

  it("validates offline payment verification decision and settings price", () => {
    expect(verifyPaymentSchema.parse({ decision: "verified" }).decision).toBe("verified");
    expect(settingsSchema.parse({ voterIdPriceCents: 7500 }).voterIdPriceCents).toBe(7500);
    expect(() => settingsSchema.parse({ voterIdPriceCents: 50 })).toThrow();
  });
});

describe("Admin API server-side RBAC contract", () => {
  const adminApiDir = path.resolve(__dirname, "../../src/app/api/admin");

  function collectRoutes(dir: string): string[] {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    return entries.flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return collectRoutes(full);
      return entry.name === "route.ts" ? [full] : [];
    });
  }

  it("enforces requireAdmin() in every /api/admin/** route", () => {
    const routes = collectRoutes(adminApiDir);
    expect(routes.length).toBeGreaterThan(0);
    for (const file of routes) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).toContain("requireAdmin()");
    }
  });
});
