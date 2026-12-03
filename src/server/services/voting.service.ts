import "server-only";

import { ConflictError, ForbiddenError, ValidationError } from "@/lib/errors";
import { createServerSupabaseClient, createServiceRoleClient } from "@/server/db/server";
import { listActiveVendors } from "@/server/services/vendor.service";

export async function getUserVotesForEvent(userId: string, eventId: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("votes")
    .select("id, category_id, nomination_id, created_at")
    .eq("user_id", userId)
    .eq("event_id", eventId);

  if (error) {
    throw new Error(`Failed to load user votes: ${error.message}`);
  }

  return data ?? [];
}

export async function castVote(userId: string, categoryId: string, nominationId: string) {
  const adminClient = createServiceRoleClient();
  const { data, error } = await adminClient.rpc("cast_vote", {
    p_user_id: userId,
    p_category_id: categoryId,
    p_nomination_id: nominationId,
  });

  if (error) {
    const msg = error.message;
    if (msg.includes("VOTER_ID_REQUIRED")) {
      const vendors = await listActiveVendors();
      throw new ForbiddenError(
        "A verified and active Voter ID is required to cast your vote.",
        "VOTER_ID_REQUIRED",
        { vendors },
      );
    }
    if (msg.includes("ALREADY_VOTED") || msg.includes("uq_votes_")) {
      throw new ConflictError("You have already voted in this category.", "ALREADY_VOTED");
    }
    if (msg.includes("VOTING_CLOSED") || msg.includes("VOTING_WINDOW_CLOSED") || msg.includes("CATEGORY_WINDOW_CLOSED")) {
      throw new ForbiddenError("Voting is currently closed for this category.", "VOTING_CLOSED");
    }
    if (msg.includes("CATEGORY_NOT_ELIGIBLE") || msg.includes("NOMINEE_NOT_ELIGIBLE") || msg.includes("VOTER_ID_EVENT_MISMATCH")) {
      throw new ValidationError("The selected category or nominee is not eligible for your Voter ID.");
    }
    throw new Error(`Failed to cast vote: ${msg}`);
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    id: row.vote_id,
    eventId: row.event_id,
    categoryId: row.category_id,
    nominationId: row.nomination_id,
    createdAt: row.created_at,
  };
}
