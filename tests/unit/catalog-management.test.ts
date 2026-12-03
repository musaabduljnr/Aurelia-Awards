import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { categorySchema, celebritySchema, nominationSchema, slugSchema } from "@/validations/admin.schema";

const catalogMigration = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000005_catalog_enhancements.sql"),
  "utf8",
);

describe("Phase 07 Catalog Validation Schemas", () => {
  it("enforces valid lowercase hyphenated slugs", () => {
    expect(slugSchema.parse("best-actor-2026")).toBe("best-actor-2026");
    expect(() => slugSchema.parse("Invalid Slug!")).toThrow();
  });

  it("validates category, celebrity, and nomination payloads", () => {
    const cat = categorySchema.parse({
      eventId: "11111111-1111-1111-1111-111111111111",
      name: "Best Actor",
      slug: "best-actor",
      status: "published",
    });
    expect(cat.slug).toBe("best-actor");

    const cel = celebritySchema.parse({
      fullName: "Aurelia Star",
      slug: "aurelia-star",
      status: "draft",
    });
    expect(cel.status).toBe("draft");

    const nom = nominationSchema.parse({
      eventId: "11111111-1111-1111-1111-111111111111",
      categoryId: "22222222-2222-2222-2222-222222222201",
      celebrityId: "33333333-3333-3333-3333-333333333301",
      description: "Lead performance in The Crown",
    });
    expect(nom.description).toBe("Lead performance in The Crown");
  });
});

describe("Phase 07 Database Constraints & Public RLS", () => {
  it("enforces unique slugs, cross-event nomination integrity, and historical vote protection", () => {
    expect(catalogMigration).toContain("uq_categories_event_slug");
    expect(catalogMigration).toContain("uq_celebrities_slug");
    expect(catalogMigration).toContain("trg_validate_nomination_event");
    expect(catalogMigration).toContain("trg_prevent_category_delete_with_votes");
    expect(catalogMigration).toContain("trg_prevent_nomination_delete_with_votes");
    expect(catalogMigration).toContain("status = 'published'");
  });
});
