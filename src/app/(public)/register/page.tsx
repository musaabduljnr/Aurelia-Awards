"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }
    if (!acceptTerms) {
      setErrorMsg("You must accept the terms and conditions.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          confirmPassword,
          acceptTerms,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Registration failed.");
        return;
      }

      setSuccess(true);
    } catch {
      setErrorMsg("Network error during registration.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="rounded-lg border border-border bg-card p-6 md:p-8">
        <h1 className="font-serif text-2xl font-bold text-foreground">Create Voter Account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Register to link your verified Voter ID and participate in the awards.
        </p>

        {success ? (
          <div className="mt-6 rounded-md border border-emerald-700/40 bg-emerald-950/40 p-4 text-sm text-emerald-200">
            Account created! Please check your email to confirm your address, then{" "}
            <Link href="/login" className="font-semibold text-primary underline">
              sign in
            </Link>
            .
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {errorMsg}
              </div>
            )}
            <div>
              <label htmlFor="fullName" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                Full Name
              </label>
              <Input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                Email Address
              </label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="phone" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                Phone Number
              </label>
              <Input id="phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                Password (min. 8 characters)
              </label>
              <Input id="password" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
                Confirm Password
              </label>
              <Input id="confirmPassword" type="password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5"
                required
              />
              <span>I accept the platform terms and official voting rules.</span>
            </label>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Creating Account..." : "Register"}
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-muted-foreground">
          Already registered?{" "}
          <Link href="/login" className="text-primary hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
