import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface VoteConfirmationProps {
  celebrityName: string;
  categoryName: string;
  voteId: string;
}

export function VoteConfirmation({
  celebrityName,
  categoryName,
  voteId,
}: VoteConfirmationProps) {
  return (
    <div className="mx-auto max-w-lg rounded-lg border border-emerald-700/40 bg-card p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-950/60 text-emerald-300">
        <CheckCircle2 className="h-7 w-7" />
      </div>
      <Badge variant="success" className="mt-4 uppercase tracking-widest">
        Official Ballot Recorded
      </Badge>
      <h2 className="mt-3 font-serif text-2xl font-bold text-foreground">
        Thank You for Voting
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Your vote for <span className="font-semibold text-foreground">{celebrityName}</span> in{" "}
        <span className="font-semibold text-foreground">{categoryName}</span> has been securely recorded.
      </p>
      <div className="mt-5 rounded-md border border-border bg-[#1B1B1E] p-3 text-xs text-muted-foreground">
        Submission Reference:{" "}
        <span className="tabular-nums-mono font-semibold text-foreground">{voteId}</span>
      </div>
      <div className="mt-6">
        <Link href="/categories">
          <Button className="w-full">Return to Categories</Button>
        </Link>
      </div>
    </div>
  );
}
