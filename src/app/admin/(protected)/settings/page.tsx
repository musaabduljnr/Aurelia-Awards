"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PriceHistoryRow {
  id: string;
  previous_price_cents: number;
  new_price_cents: number;
  currency: string;
  created_at: string;
  users?: { email: string } | null;
}

export default function AdminSettingsPage() {
  const [priceUsd, setPriceUsd] = useState("75.00");
  const [currency, setCurrency] = useState("USD");
  const [history, setHistory] = useState<PriceHistoryRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/settings");
    const json = await res.json();
    if (json.data?.settings) {
      setPriceUsd((json.data.settings.voter_id_price_cents / 100).toFixed(2));
      setCurrency(json.data.settings.currency ?? "USD");
    }
    setHistory(json.data?.priceHistory ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    const voterIdPriceCents = Math.round(Number(priceUsd) * 100);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voterIdPriceCents }),
    });
    setSaving(false);
    if (res.ok) {
      setSavedMsg("Platform settings updated and recorded in price history.");
      await load();
    }
  }

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h1 className="font-serif text-2xl font-bold">Platform Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure official Voter ID pricing. Historical purchases retain their original price snapshot.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4 rounded-lg border border-border bg-white p-6">
        <div>
          <label htmlFor="voter-price" className="mb-1 block text-xs font-semibold uppercase tracking-wider">
            Voter ID Price ({currency})
          </label>
          <Input
            id="voter-price"
            type="number"
            step="0.01"
            min="1"
            value={priceUsd}
            onChange={(e) => setPriceUsd(e.target.value)}
            className="tabular-nums-mono"
            required
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Initial default is $75.00 USD. Updating this value only affects newly generated Voter IDs.
          </p>
        </div>

        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Settings"}
        </Button>

        {savedMsg && <p className="text-sm font-medium text-emerald-700">{savedMsg}</p>}
      </form>

      <section className="rounded-lg border border-border bg-white p-6">
        <h2 className="font-serif text-lg font-semibold">Price Change History</h2>
        {history.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No price changes recorded yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-border text-sm">
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="tabular-nums-mono font-semibold">
                    ${(h.previous_price_cents / 100).toFixed(2)} → ${(h.new_price_cents / 100).toFixed(2)} {h.currency}
                  </span>
                  <p className="text-xs text-muted-foreground">By {h.users?.email ?? "Admin"}</p>
                </div>
                <span className="tabular-nums-mono text-xs text-muted-foreground">
                  {h.created_at.slice(0, 16).replace("T", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
