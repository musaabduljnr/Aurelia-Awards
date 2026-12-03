import { z } from "zod";

export const publicationStatusSchema = z.enum(["draft", "published", "archived"]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must use lowercase letters, numbers, and hyphens")
  .min(2)
  .max(120);

export const categorySchema = z.object({
  eventId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  description: z.string().trim().max(500).optional().nullable(),
  imagePath: z.string().trim().max(500).optional().nullable(),
  displayOrder: z.coerce.number().int().min(0).default(0),
  status: publicationStatusSchema.default("published"),
  isActive: z.boolean().default(true),
  votingStartsAt: z.string().datetime().optional().nullable(),
  votingEndsAt: z.string().datetime().optional().nullable(),
});

export const celebritySchema = z.object({
  fullName: z.string().trim().min(2).max(140),
  slug: slugSchema,
  stageName: z.string().trim().max(120).optional().nullable(),
  bio: z.string().trim().max(2000).optional().nullable(),
  imagePath: z.string().trim().max(500).optional().nullable(),
  status: publicationStatusSchema.default("published"),
  isActive: z.boolean().default(true),
});

export const nominationSchema = z.object({
  eventId: z.string().uuid(),
  categoryId: z.string().uuid(),
  celebrityId: z.string().uuid(),
  description: z.string().trim().max(1000).optional().nullable(),
  displayOrder: z.coerce.number().int().min(0).default(0),
  status: publicationStatusSchema.default("published"),
  isActive: z.boolean().default(true),
});

export const vendorSchema = z.object({
  vendorCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]+$/, "Vendor code must be uppercase alphanumeric with hyphens")
    .min(3)
    .max(32),
  name: z.string().trim().min(2).max(140),
  phone: z.string().trim().min(5).max(40),
  whatsapp: z.string().trim().min(5).max(40),
  email: z.string().trim().email().optional().nullable(),
  location: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const voterIdBatchSchema = z.object({
  eventId: z.string().uuid(),
  vendorId: z.string().uuid().optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(500),
  batchLabel: z.string().trim().min(2).max(120),
});

export const assignVoterIdsSchema = z.object({
  voterIds: z.array(z.string().uuid()).min(1).max(500),
  vendorId: z.string().uuid(),
});

export const distributeVoterIdSchema = z.object({
  purchaserName: z.string().trim().min(2).max(140).optional().nullable(),
  purchaserContact: z.string().trim().max(140).optional().nullable(),
});

export const voterIdStatusSchema = z.object({
  status: z.enum(["active", "suspended", "revoked"]),
  reason: z.string().trim().max(500).optional().nullable(),
});

export const recordPaymentSchema = z.object({
  voterId: z.string().uuid(),
  vendorId: z.string().uuid(),
  amountCents: z.coerce.number().int().min(1),
  currency: z.enum(["USD"]).default("USD"),
  paymentMethod: z.enum(["cash", "bank_transfer", "mobile_money", "other"]),
  paymentDate: z.string().datetime().optional().nullable(),
  purchaserRef: z.string().trim().max(140).optional().nullable(),
  referenceNumber: z.string().trim().min(2).max(120),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const verifyPaymentSchema = z.object({
  decision: z.enum(["verified", "rejected"]),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const votingEventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  status: z.enum(["draft", "open", "closed"]).default("draft"),
  votingStartsAt: z.string().datetime().optional().nullable(),
  votingEndsAt: z.string().datetime().optional().nullable(),
});

export const settingsSchema = z.object({
  voterIdPriceCents: z.coerce.number().int().min(100, "Minimum price is $1.00 USD"),
});
