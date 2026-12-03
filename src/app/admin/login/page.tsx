"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Invalid credentials.");
        return;
      }

      if (json.data?.user?.role !== "admin") {
        await fetch("/api/auth/logout", { method: "POST" });
        setErrorMsg("Administrator privileges are required for this portal.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Network error during sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FBF8FC] px-4 text-[#1B1B1E]">
      <div className="w-full max-w-md rounded-lg border border-border bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2 text-[#775A00]">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-widest">
            Administrator Access
          </span>
        </div>
        <h1 className="mt-2 font-serif text-2xl font-bold">Aurelia Admin Portal</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign in with your administrator credentials.
        </p>

        {errorMsg && (
          <div role="alert" className="mt-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
              Email
            </label>
            <Input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
              Password
            </label>
            <Input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Signing in..." : "Sign In to Admin Portal"}
          </Button>
        </form>

        <div className="mt-5 text-center text-xs text-muted-foreground">
          <Link href="/reset-password" className="hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  );
}
