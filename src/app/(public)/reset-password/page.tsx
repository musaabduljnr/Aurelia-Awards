"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Unable to send recovery email.");
        return;
      }

      setSent(true);
    } catch {
      setErrorMsg("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-lg border border-border bg-card p-6 md:p-8">
        <h1 className="font-serif text-2xl font-bold text-foreground">Recover Password</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter your registered email to receive a password recovery link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-md border border-emerald-700/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
            If an account exists for that email, a password recovery link has been sent.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {errorMsg}
              </div>
            )}
            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                Email
              </label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Sending..." : "Send Recovery Link"}
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-muted-foreground">
          <Link href="/login" className="text-primary hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
