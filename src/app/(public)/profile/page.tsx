"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface ProfileResponse {
  profile: {
    email: string;
    full_name: string | null;
    phone: string | null;
    is_suspended: boolean;
  };
  voterId: {
    codePrefix: string;
    status: string;
    linkedAt: string | null;
  } | null;
  votingHistory: {
    id: string;
    created_at: string;
    categories?: { name: string } | null;
    nominations?: { celebrities?: { full_name: string } | null } | null;
  }[];
}

export default function VoterProfilePage() {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/profile");
      if (res.status === 401) {
        window.location.href = "/login?redirect=/profile";
        return;
      }
      const json = await res.json();
      if (json.data) {
        setData(json.data);
        setFullName(json.data.profile?.full_name ?? "");
        setPhone(json.data.profile?.phone ?? "");
      }
      setLoading(false);
    }
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, phone }),
    });
    setSaving(false);
    if (res.ok) {
      setNotice("Profile updated.");
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-muted-foreground">
        Loading your profile...
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Account Profile</h1>
          <p className="text-sm text-muted-foreground">{data.profile.email}</p>
        </div>
        <Badge variant={data.profile.is_suspended ? "destructive" : "success"}>
          {data.profile.is_suspended ? "Suspended" : "Account Active"}
        </Badge>
      </div>

      <form onSubmit={handleSave} className="space-y-4 rounded-lg border border-border bg-card p-6">
        <h2 className="font-serif text-xl font-semibold">Contact Details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">Full Name</label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider">Phone</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </Button>
        {notice && <p className="text-sm text-emerald-300">{notice}</p>}
      </form>

      <section className="rounded-lg border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold">Linked Voter ID</h2>
          {!data.voterId && (
            <Link href="/link-voter-id">
              <Button size="sm">Link Voter ID</Button>
            </Link>
          )}
        </div>
        {data.voterId ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="tabular-nums-mono rounded bg-[#1B1B1E] px-3 py-1.5 text-sm font-semibold">
              {data.voterId.codePrefix}
            </span>
            <Badge variant={data.voterId.status === "active" ? "success" : "warning"}>
              {data.voterId.status.toUpperCase()}
            </Badge>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            No Voter ID linked to your account yet.
          </p>
        )}
      </section>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-serif text-xl font-semibold">Your Voting History</h2>
        {data.votingHistory.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">You have not cast any votes yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-border text-sm">
            {data.votingHistory.map((v) => (
              <div key={v.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-semibold">{v.nominations?.celebrities?.full_name ?? "Nominee"}</p>
                  <p className="text-xs text-muted-foreground">{v.categories?.name ?? "Category"}</p>
                </div>
                <span className="tabular-nums-mono text-xs text-muted-foreground">
                  {v.created_at.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
