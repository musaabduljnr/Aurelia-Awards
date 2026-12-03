import { z } from "zod";

export const castVoteSchema = z.object({
  categoryId: z.string().uuid("Valid categoryId is required"),
  nominationId: z.string().uuid("Valid nominationId is required"),
});

export type CastVoteInput = z.infer<typeof castVoteSchema>;
