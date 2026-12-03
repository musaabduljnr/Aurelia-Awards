import "server-only";

import { getAuthenticatedContext } from "@/server/auth/guards";
import { createServiceRoleClient } from "@/server/db/server";

export type EligibilityOutcome =
  | "ELIGIBLE"
  | "NOT_AUTHENTICATED"
  | "NO_VOTER_ID"
  | "INVALID_VOTER_ID"
  | "ID_NOT_ACTIVE"
  | "PAYMENT_NOT_VERIFIED"
  | "ID_SUSPENDED"
  | "ID_REVOKED"
  | "ALREADY_VOTED"
  | "VOTING_CLOSED";

export interface EligibilityResult {
  eligible: boolean;
  outcome: EligibilityOutcome;
  message: string;
}

export async function checkVoterEligibility(categoryId?: string): Promise<EligibilityResult> {
  const ctx = await getAuthenticatedContext();
  if (!ctx) {
    return {
      eligible: false,
      outcome: "NOT_AUTHENTICATED",
      message: "Please sign in to vote.",
    };
  }

  if (ctx.user.isSuspended) {
    return {
      eligible: false,
      outcome: "ID_SUSPENDED",
      message: "Your account is currently suspended.",
    };
  }

  const db = createServiceRoleClient();
  const { data: voterId } = await db
    .from("voter_ids")
    .select("id, event_id, status, expires_at")
    .eq("assigned_user_id", ctx.user.id)
    .maybeSingle();

  if (!voterId) {
    return {
      eligible: false,
      outcome: "NO_VOTER_ID",
      message: "You must obtain and link an authorized Voter ID before voting.",
    };
  }

  if (voterId.status === "suspended") {
    return {
      eligible: false,
      outcome: "ID_SUSPENDED",
      message: "Your Voter ID is suspended. Please contact an administrator.",
    };
  }

  if (voterId.status === "revoked") {
    return {
      eligible: false,
      outcome: "ID_REVOKED",
      message: "Your Voter ID has been revoked.",
    };
  }

  if (voterId.expires_at && new Date(voterId.expires_at) <= new Date()) {
    return {
      eligible: false,
      outcome: "INVALID_VOTER_ID",
      message: "Your Voter ID has expired.",
    };
  }

  if (voterId.status !== "active") {
    return {
      eligible: false,
      outcome: "ID_NOT_ACTIVE",
      message: "Your Voter ID is not active yet.",
    };
  }

  const { count: verifiedPayCount } = await db
    .from("payments")
    .select("id", { count: "exact", head: true })
    .eq("voter_id", voterId.id)
    .eq("status", "verified");

  if ((verifiedPayCount ?? 0) === 0) {
    return {
      eligible: false,
      outcome: "PAYMENT_NOT_VERIFIED",
      message: "Offline payment for your Voter ID has not been verified.",
    };
  }

  if (categoryId) {
    const { data: category } = await db
      .from("categories")
      .select("id, event_id, is_active, status, voting_starts_at, voting_ends_at")
      .eq("id", categoryId)
      .maybeSingle();

    if (!category || !category.is_active || category.status !== "published" || category.event_id !== voterId.event_id) {
      return {
        eligible: false,
        outcome: "VOTING_CLOSED",
        message: "This category is not open for your Voter ID.",
      };
    }

    const { data: event } = await db
      .from("voting_events")
      .select("status, voting_starts_at, voting_ends_at")
      .eq("id", category.event_id)
      .maybeSingle();

    const now = new Date();
    if (
      !event ||
      event.status !== "open" ||
      (event.voting_starts_at && now < new Date(event.voting_starts_at)) ||
      (event.voting_ends_at && now > new Date(event.voting_ends_at)) ||
      (category.voting_starts_at && now < new Date(category.voting_starts_at)) ||
      (category.voting_ends_at && now > new Date(category.voting_ends_at))
    ) {
      return {
        eligible: false,
        outcome: "VOTING_CLOSED",
        message: "Voting is currently closed for this category.",
      };
    }

    const { count: existingVoteCount } = await db
      .from("votes")
      .select("id", { count: "exact", head: true })
      .eq("category_id", categoryId)
      .or(`user_id.eq.${ctx.user.id},voter_id.eq.${voterId.id}`);

    if ((existingVoteCount ?? 0) > 0) {
      return {
        eligible: false,
        outcome: "ALREADY_VOTED",
        message: "You have already cast your vote in this category.",
      };
    }
  }

  return {
    eligible: true,
    outcome: "ELIGIBLE",
    message: "You are eligible to vote.",
  };
}
