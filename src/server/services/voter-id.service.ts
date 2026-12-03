import "server-only";

import { hashVoterCode } from "@/lib/crypto";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { createServerSupabaseClient, createServiceRoleClient } from "@/server/db/server";

export async function getUserLinkedVoterId(userId: string) {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("voter_ids")
    .select("id, event_id, code_prefix, status, linked_at, activated_at, expires_at")
    .eq("assigned_user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load Voter ID status: ${error.message}`);
  }

  return data;
}

export async function linkVoterIdToUser(userId: string, rawCode: string) {
  const codeHash = hashVoterCode(rawCode);
  const adminClient = createServiceRoleClient();

  const { data, error } = await adminClient.rpc("link_voter_id", {
    p_user_id: userId,
    p_code_hash: codeHash,
  });

  if (error) {
    const msg = error.message;
    if (msg.includes("USER_ALREADY_LINKED")) {
      throw new ConflictError("Your account already has a linked Voter ID.", "USER_ALREADY_LINKED");
    }
    if (msg.includes("VOTER_ID_ALREADY_CLAIMED")) {
      throw new ConflictError("This Voter ID is already linked to another account.", "VOTER_ID_ALREADY_CLAIMED");
    }
    if (msg.includes("VOTER_ID_SUSPENDED")) {
      throw new ForbiddenError("This Voter ID has been suspended.", "VOTER_ID_SUSPENDED");
    }
    if (msg.includes("VOTER_ID_REVOKED")) {
      throw new ForbiddenError("This Voter ID has been revoked.", "VOTER_ID_REVOKED");
    }
    if (msg.includes("VOTER_ID_EXPIRED")) {
      throw new ForbiddenError("This Voter ID has expired.", "VOTER_ID_EXPIRED");
    }
    if (msg.includes("VOTER_ID_NOT_ACTIVE") || msg.includes("PAYMENT_NOT_VERIFIED")) {
      throw new ForbiddenError(
        "This Voter ID has not been verified and activated yet. Please contact your vendor or administrator.",
        "VOTER_ID_NOT_ACTIVE",
      );
    }
    if (msg.includes("VOTER_ID_INVALID")) {
      throw new NotFoundError("Invalid Voter ID code. Please check and try again.");
    }
    throw new Error(`Failed to link Voter ID: ${msg}`);
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    voterId: row.voter_id,
    eventId: row.event_id,
    codePrefix: row.code_prefix,
    status: row.status,
    linkedAt: row.linked_at,
  };
}
