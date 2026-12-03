"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";
import { ConfirmDialog } from "@/features/admin/ConfirmDialog";

interface VoterIdRow {
  id: string;
  code_prefix: string;
  status: string;
  price_cents_snapshot: number;
  users?: { email: string } | null;
  voter_id_assignments?: { is_current: boolean; vendors?: { id: string; name: string } | null }[];
}

export default function AdminVoterIdsPage() {
  const [voterIds, setVoterIds] = useState<VoterIdRow[]>([]);
  const [events, setEvents] = useState<{ id: string; title: string }[]>([]);
  const [vendors, setVendors] = useState<{ id: string; name: string; is_active: boolean }[]>([]);
  const [eventId, setEventId] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [quantity, setQuantity] = useState("10");
  const [batchLabel, setBatchLabel] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [generatedCodes, setGeneratedCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ id: string; status: "suspended" | "revoked" | "active" } | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);

    const [vidRes, evRes, venRes] = await Promise.all([
      fetch(`/api/admin/voter-ids?${params.toString()}`),
      fetch("/api/admin/events"),
      fetch("/api/admin/vendors"),
    ]);
    const vidJson = await vidRes.json();
    const evJson = await evRes.json();
    const venJson = await venRes.json();

    setVoterIds(vidJson.data?.voterIds ?? []);
    const evList = evJson.data?.events ?? [];
    const venList = venJson.data?.vendors ?? [];
    setEvents(evList);
    setVendors(venList);
    if (!eventId && evList[0]?.id) setEventId(evList[0].id);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/admin/voter-ids/batches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId,
        vendorId: vendorId || null,
        quantity: Number(quantity),
        batchLabel,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Generation failed." });
      return;
    }
    setGeneratedCodes(json.data?.generatedCodes ?? []);
    setBatchLabel("");
    setNotice({ type: "success", text: `Generated ${json.data?.generatedCodes?.length ?? 0} Voter ID(s).` });
    await load();
  }

  async function handleDistribute(id: string) {
    setNotice(null);
    const res = await fetch(`/api/admin/voter-ids/${id}/distribute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setNotice({ type: "success", text: "Voter ID marked as distributed." });
      await load();
    }
  }

  async function handleStatusChange() {
    if (!confirmTarget) return;
    await fetch(`/api/admin/voter-ids/${confirmTarget.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: confirmTarget.status }),
    });
    setConfirmTarget(null);
    await load();
  }

  const columns: DataTableColumn<VoterIdRow>[] = [
    {
      key: "code",
      header: "Code Prefix",
      render: (r) => <span className="tabular-nums-mono font-semibold">{r.code_prefix}</span>,
    },
    {
      key: "vendor",
      header: "Assigned Vendor",
      render: (r) => {
        const cur = r.voter_id_assignments?.find((a) => a.is_current);
        return cur?.vendors?.name ?? "Unassigned";
      },
    },
    {
      key: "user",
      header: "Linked Account",
      render: (r) => r.users?.email ?? "Unlinked",
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge
          variant={
            r.status === "active"
              ? "success"
              : r.status === "revoked" || r.status === "suspended"
                ? "destructive"
                : "warning"
          }
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex flex-wrap gap-2">
          {r.status === "assigned_unpaid" && (
            <Button variant="outline" size="sm" onClick={() => handleDistribute(r.id)}>
              Mark Distributed
            </Button>
          )}
          {r.status === "active" && (
            <Button variant="outline" size="sm" onClick={() => setConfirmTarget({ id: r.id, status: "suspended" })}>
              Suspend
            </Button>
          )}
          {r.status === "suspended" && (
            <Button variant="outline" size="sm" onClick={() => setConfirmTarget({ id: r.id, status: "active" })}>
              Reactivate
            </Button>
          )}
          {r.status !== "revoked" && (
            <Button variant="destructive" size="sm" onClick={() => setConfirmTarget({ id: r.id, status: "revoked" })}>
              Revoke
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold">Voter ID Management</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="unassigned">Unassigned</option>
          <option value="assigned_unpaid">Assigned (Unpaid)</option>
          <option value="distributed">Distributed</option>
          <option value="payment_pending">Payment Pending</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="revoked">Revoked</option>
        </select>
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-md border p-3 text-sm ${
            notice.type === "error"
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          {notice.text}
        </div>
      )}

      <form onSubmit={handleGenerate} className="grid gap-3 rounded-lg border border-border bg-white p-5 md:grid-cols-5">
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          required
        >
          <option value="">Select Event</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>{ev.title}</option>
          ))}
        </select>
        <select
          value={vendorId}
          onChange={(e) => setVendorId(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option value="">Unassigned Inventory</option>
          {vendors.filter((v) => v.is_active).map((v) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
        <Input
          type="number"
          min={1}
          max={500}
          placeholder="Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          required
        />
        <Input
          placeholder="Batch Label (e.g. Batch-01)"
          value={batchLabel}
          onChange={(e) => setBatchLabel(e.target.value)}
          required
        />
        <Button type="submit">
          <Plus className="h-4 w-4" />
          Generate
        </Button>
      </form>

      {generatedCodes.length > 0 && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-5">
          <p className="text-sm font-semibold text-emerald-900">
            Generated Voter IDs (copy or print now — shown once):
          </p>
          <div className="tabular-nums-mono mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
            {generatedCodes.map((c) => (
              <div key={c} className="rounded border border-emerald-200 bg-white px-3 py-1.5 font-semibold">
                {c}
              </div>
            ))}
          </div>
        </div>
      )}

      <DataTable
        data={voterIds}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Search by code prefix or user email..."
        searchFilter={(r, q) =>
          r.code_prefix.toLowerCase().includes(q) || (r.users?.email ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No Voter IDs generated yet."
      />

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={`Confirm Voter ID ${confirmTarget?.status ?? ""}`}
        description={
          confirmTarget?.status === "revoked"
            ? "Revoking a Voter ID is permanent and cannot be undone."
            : "Are you sure you want to update this Voter ID status?"
        }
        destructive={confirmTarget?.status === "revoked"}
        onConfirm={handleStatusChange}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
