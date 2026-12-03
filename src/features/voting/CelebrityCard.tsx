"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VendorContactModal } from "@/features/voting/VendorContactModal";
import { VoteConfirmation } from "@/features/voting/VoteConfirmation";
import type { Vendor } from "@/types/domain.types";

interface CelebrityCardProps {
  nominationId: string;
  categoryId: string;
  categoryName: string;
  celebrityId: string;
  celebrityName: string;
  stageName?: string | null;
  bio?: string | null;
  imageUrl?: string | null;
  hasVotedInCategory: boolean;
  votedForThisNominee: boolean;
  activeVendors: Vendor[];
  voterIdPriceCents: number;
  isAuthenticated: boolean;
}

export function CelebrityCard({
  nominationId,
  categoryId,
  categoryName,
  celebrityId,
  celebrityName,
  stageName,
  bio,
  imageUrl,
  hasVotedInCategory,
  votedForThisNominee,
  activeVendors,
  voterIdPriceCents,
  isAuthenticated,
}: CelebrityCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [votedHere, setVotedHere] = useState(votedForThisNominee);
  const [alreadyVoted, setAlreadyVoted] = useState(hasVotedInCategory);
  const [confirmedVoteId, setConfirmedVoteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [modalVendors, setModalVendors] = useState<Vendor[]>(activeVendors);

  function handleVoteClick() {
    if (!isAuthenticated) {
      window.location.href = `/login?redirect=/categories/${categoryId}`;
      return;
    }
    setConfirmOpen(true);
  }

  async function handleConfirmVote() {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, nominationId }),
      });
      const json = await res.json();
      setConfirmOpen(false);

      if (res.status === 403 && json?.error?.code === "VOTER_ID_REQUIRED") {
        if (Array.isArray(json.error.details?.vendors)) {
          setModalVendors(json.error.details.vendors);
        }
        setShowVendorModal(true);
        return;
      }

      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Unable to record vote.");
        return;
      }

      setVotedHere(true);
      setAlreadyVoted(true);
      setConfirmedVoteId(json.data?.vote?.id ?? "RECORDED");
    } catch {
      setConfirmOpen(false);
      setErrorMsg("Network error while submitting vote. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <article className="flex flex-col justify-between overflow-hidden rounded-lg border border-border bg-card">
        <div>
          <div className="aspect-[4/3] w-full bg-[#1B1B1E]">
            {imageUrl ? (
              <img src={imageUrl} alt={celebrityName} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-serif text-2xl text-muted-foreground">
                {celebrityName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <div className="p-5">
            <h3 className="font-serif text-xl font-semibold text-foreground">{celebrityName}</h3>
            {stageName && (
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {stageName}
              </p>
            )}
            {bio && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{bio}</p>}
            {errorMsg && (
              <p role="alert" className="mt-3 text-xs font-medium text-destructive">
                {errorMsg}
              </p>
            )}
          </div>
        </div>

        <div className="flex gap-2 border-t border-border p-4">
          <Link href={`/celebrities/${celebrityId}`} className="flex-1">
            <Button variant="outline" size="sm" className="w-full">
              View Profile
            </Button>
          </Link>
          <Button
            size="sm"
            className="flex-1"
            disabled={submitting || alreadyVoted}
            onClick={handleVoteClick}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Voting...
              </>
            ) : votedHere ? (
              <>
                <Check className="h-4 w-4" />
                Voted
              </>
            ) : alreadyVoted ? (
              "Category Voted"
            ) : (
              "Vote"
            )}
          </Button>
        </div>
      </article>

      {confirmOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => !submitting && setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-border bg-[#1B1B1E] p-6 text-foreground shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-xl font-bold">Confirm Official Vote</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              You are about to cast your single official vote in{" "}
              <span className="font-semibold text-foreground">{categoryName}</span> for{" "}
              <span className="font-semibold text-primary">{celebrityName}</span>. Votes cannot be changed once submitted.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleConfirmVote} disabled={submitting}>
                {submitting ? "Submitting..." : "Confirm Vote"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmedVoteId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setConfirmedVoteId(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg">
            <VoteConfirmation
              celebrityName={celebrityName}
              categoryName={categoryName}
              voteId={confirmedVoteId}
            />
          </div>
        </div>
      )}

      <VendorContactModal
        open={showVendorModal}
        onClose={() => setShowVendorModal(false)}
        vendors={modalVendors}
        voterIdPriceCents={voterIdPriceCents}
      />
    </>
  );
}
