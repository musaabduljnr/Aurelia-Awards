"use client";

import { useState } from "react";
import { ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface VoterIDVerificationFormProps {
  existingVoterId: {
    codePrefix: string;
    status: string;
    linkedAt: string | null;
  } | null;
}

export function VoterIDVerificationForm({ existingVoterId }: VoterIDVerificationFormProps) {
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [linked, setLinked] = useState(existingVoterId);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/voter-id/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Unable to link Voter ID.");
        return;
      }

      setLinked({
        codePrefix: json.data.voterId.codePrefix,
        status: json.data.voterId.status,
        linkedAt: json.data.voterId.linkedAt,
      });
      setCode("");
    } catch {
      setErrorMsg("Network error while verifying Voter ID.");
    } finally {
      setSubmitting(false);
    }
  }

  if (linked) {
    return (
      <div className="rounded-lg border border-emerald-700/40 bg-card p-6">
        <div className="flex items-center gap-2 text-emerald-300">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-sm font-semibold">Voter ID Linked to Your Account</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="tabular-nums-mono rounded bg-[#1B1B1E] px-3 py-1.5 text-sm font-semibold">
            {linked.codePrefix}
          </span>
          <Badge variant={linked.status === "active" ? "success" : "warning"}>
            {linked.status.toUpperCase()}
          </Badge>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Each user account may link one verified Voter ID.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-card p-6">
      <label htmlFor="voter-code" className="block text-sm font-semibold text-foreground">
        Enter Your Voter ID Code
      </label>
      <p className="mt-1 text-xs text-muted-foreground">
        Format: <span className="tabular-nums-mono">VOTE-XXXX-XXXX-XXXX</span> (provided by an authorized vendor after payment verification).
      </p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Input
          id="voter-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="VOTE-XXXX-XXXX-XXXX"
          className="tabular-nums-mono uppercase"
          required
        />
        <Button type="submit" disabled={submitting} className="sm:w-auto">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : (
            "Verify & Link Voter ID"
          )}
        </Button>
      </div>

      {errorMsg && (
        <div role="alert" className="mt-4 flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </form>
  );
}
