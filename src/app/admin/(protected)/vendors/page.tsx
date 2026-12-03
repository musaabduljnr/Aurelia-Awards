"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";

interface VendorRow {
  id: string;
  vendor_code: string;
  name: string;
  phone: string;
  whatsapp: string;
  email: string | null;
  location: string | null;
  notes: string | null;
  is_active: boolean;
  assignedCount: number;
  distributedCount: number;
  activeCount: number;
  verifiedRevenueCents: number;
}

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [vendorCode, setVendorCode] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("isActive", statusFilter);
    const res = await fetch(`/api/admin/vendors?${params.toString()}`);
    const json = await res.json();
    setVendors(json.data?.vendors ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  function startEdit(v: VendorRow) {
    setEditingId(v.id);
    setVendorCode(v.vendor_code);
    setName(v.name);
    setPhone(v.phone);
    setWhatsapp(v.whatsapp);
    setEmail(v.email ?? "");
    setLocation(v.location ?? "");
  }

  function resetForm() {
    setEditingId(null);
    setVendorCode("");
    setName("");
    setPhone("");
    setWhatsapp("");
    setEmail("");
    setLocation("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const url = editingId ? `/api/admin/vendors/${editingId}` : "/api/admin/vendors";
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vendorCode: vendorCode.toUpperCase(),
        name,
        phone,
        whatsapp,
        email: email || null,
        location: location || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Failed to save vendor." });
      return;
    }
    setNotice({ type: "success", text: editingId ? "Vendor updated." : "Vendor created." });
    resetForm();
    await load();
  }

  async function toggleActive(v: VendorRow) {
    await fetch(`/api/admin/vendors/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !v.is_active }),
    });
    await load();
  }

  const columns: DataTableColumn<VendorRow>[] = [
    {
      key: "name",
      header: "Vendor",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="tabular-nums-mono text-xs text-muted-foreground">{r.vendor_code}</p>
        </div>
      ),
    },
    {
      key: "contacts",
      header: "Contacts",
      render: (r) => (
        <div className="tabular-nums-mono text-xs">
          <p>Tel: {r.phone}</p>
          <p>WA: {r.whatsapp}</p>
        </div>
      ),
    },
    { key: "location", header: "Location", render: (r) => r.location ?? "—" },
    {
      key: "ids",
      header: "Assigned / Distributed / Active",
      render: (r) => (
        <span className="tabular-nums-mono">
          {r.assignedCount} / {r.distributedCount} / {r.activeCount}
        </span>
      ),
    },
    {
      key: "revenue",
      header: "Verified Revenue",
      render: (r) => (
        <span className="tabular-nums-mono font-semibold">
          ${(r.verifiedRevenueCents / 100).toFixed(2)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge variant={r.is_active ? "success" : "destructive"}>
          {r.is_active ? "Active" : "Suspended"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => startEdit(r)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => toggleActive(r)}>
            {r.is_active ? "Suspend" : "Activate"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold">Vendor Management</h1>
          <p className="text-sm text-muted-foreground">
            Authorized offline Voter ID distributors (contact records only; no vendor login).
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option value="">All Vendors</option>
          <option value="true">Active Only</option>
          <option value="false">Suspended Only</option>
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

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-lg border border-border bg-white p-5 md:grid-cols-3">
        <Input
          placeholder="Vendor Code (e.g. VND-001)"
          value={vendorCode}
          onChange={(e) => setVendorCode(e.target.value.toUpperCase())}
          className="tabular-nums-mono uppercase"
          required
        />
        <Input placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input placeholder="Phone (+1-...)" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <Input placeholder="WhatsApp (+1-...)" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required />
        <Input placeholder="Email (optional)" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="flex gap-2">
          <Input placeholder="Location (optional)" value={location} onChange={(e) => setLocation(e.target.value)} />
          <Button type="submit">
            <Plus className="h-4 w-4" />
            {editingId ? "Update" : "Add"}
          </Button>
          {editingId && (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <DataTable
        data={vendors}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Search vendors by name, code, or location..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) ||
          r.vendor_code.toLowerCase().includes(q) ||
          (r.location ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No vendors registered yet."
      />
    </div>
  );
}
