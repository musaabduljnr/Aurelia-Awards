import { z } from "zod";

export const linkVoterIdSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, "Please enter a valid Voter ID code")
    .max(64, "Voter ID code is too long"),
});

export type LinkVoterIdInput = z.infer<typeof linkVoterIdSchema>;
