import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  vendorSchema,
  voterIdBatchSchema,
  assignVoterIdsSchema,
  distributeVoterIdSchema,
  recordPaymentSchema,
} from "@/validations/admin.schema";

const migration6 = fs.readFileSync(
  path.resolve(__dirname, "../../supabase/migrations/20261203000006_vendor_voter_id_enhancements.sql"),
  "utf8",
);

describe("Phase 08 Vendor, Voter ID & Payment Schemas", () => {
  it("validates vendor_code and optional email without login fields", () => {
    const v = vendorSchema.parse({
      vendorCode: "vnd-001",
      name: "Authorized Vendor",
      phone: "+1-555-0101",
      whatsapp: "+1-555-0101",
      email: "desk@example.com",
    });
    expect(v.vendorCode).toBe("VND-001");
  });

  it("supports unassigned batch generation and assignment/distribution schemas", () => {
    const batch = voterIdBatchSchema.parse({
      eventId: "11111111-1111-1111-1111-111111111111",
      vendorId: null,
      quantity: 25,
      batchLabel: "Unassigned-01",
    });
    expect(batch.vendorId).toBeNull();

    const assign = assignVoterIdsSchema.parse({
      voterIds: ["22222222-2222-2222-2222-222222222201"],
      vendorId: "44444444-4444-4444-4444-444444444401",
    });
    expect(assign.voterIds).toHaveLength(1);

    const dist = distributeVoterIdSchema.parse({
      purchaserName: "John Doe",
      purchaserContact: "+1-555-0199",
    });
    expect(dist.purchaserName).toBe("John Doe");
  });

  it("validates cash and bank_transfer payment recording", () => {
    const p = recordPaymentSchema.parse({
      voterId: "22222222-2222-2222-2222-222222222201",
      vendorId: "44444444-4444-4444-4444-444444444401",
      amountCents: 7500,
      currency: "USD",
      paymentMethod: "bank_transfer",
      referenceNumber: "TXN-2026-001",
    });
    expect(p.amountCents).toBe(7500);
  });
});

describe("Phase 08 Database Security & Transaction Contracts", () => {
  it("prevents suspended vendor assignments and enforces payment terms in RPC", () => {
    expect(migration6).toContain("trg_prevent_suspended_vendor_assignment");
    expect(migration6).toContain("VENDOR_SUSPENDED");
    expect(migration6).toContain("PAYMENT_TERMS_MISMATCH");
    expect(migration6).toContain("uq_payments_reference_number");
    expect(migration6).toContain("CREATE TABLE IF NOT EXISTS public.price_history");
  });
});
