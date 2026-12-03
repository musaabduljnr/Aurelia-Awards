"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";
import { ConfirmDialog } from "@/features/admin/ConfirmDialog";

interface NominationRow {
  id: string;
  description: string | null;
  status: "draft" | "published" | "archived";
  is_active: boolean;
  categories?: { name: string } | null;
  celebrities?: { full_name: string; stage_name: string | null } | null;
}

export default function AdminNominationsPage() {
  const [nominations, setNominations] = useState<NominationRow[]>([]);
  const [categories, setCategories] = useState<{ id: string; event_id: string; name: string }[]>([]);
  const [celebrities, setCelebrities] = useState<{ id: string; full_name: string }[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [celebrityId, setCelebrityId] = useState("");
  const [description, setDescription] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NominationRow | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    const [nomRes, catRes, celRes] = await Promise.all([
      fetch(`/api/admin/nominations?${params.toString()}`),
      fetch("/api/admin/categories"),
      fetch("/api/admin/celebrities"),
    ]);
    const nomJson = await nomRes.json();
    const catJson = await catRes.json();
    const celJson = await celRes.json();
    setNominations(nomJson.data?.nominations ?? []);
    setCategories(catJson.data?.categories ?? []);
    setCelebrities(celJson.data?.celebrities ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat || !celebrityId) return;

    const res = await fetch("/api/admin/nominations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId: cat.event_id,
        categoryId,
        celebrityId,
        description: description || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Failed to create nomination." });
      return;
    }
    setDescription("");
    setNotice({ type: "success", text: "Nomination added." });
    await load();
  }

  async function changeStatus(row: NominationRow, nextStatus: "published" | "draft" | "archived") {
    await fetch(`/api/admin/nominations/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await load();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/nominations/${deleteTarget.id}`, { method: "DELETE" });
    const json = await res.json();
    setDeleteTarget(null);
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Cannot delete nomination." });
      return;
    }
    setNotice({ type: "success", text: "Nomination deleted." });
    await load();
  }

  const columns: DataTableColumn<NominationRow>[] = [
    { key: "celebrity", header: "Celebrity", render: (r) => r.celebrities?.full_name ?? "—" },
    { key: "category", header: "Category", render: (r) => r.categories?.name ?? "—" },
    { key: "desc", header: "Work / Notes", render: (r) => r.description ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge variant={r.status === "published" ? "success" : "warning"}>{r.status}</Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex flex-wrap gap-2">
          {r.status !== "published" ? (
            <Button size="sm" onClick={() => changeStatus(r, "published")}>Publish</Button>
          ) : (
            <Button variant="outline" size="sm" onClick={() => changeStatus(r, "draft")}>Unpublish</Button>
          )}
          {r.status !== "archived" && (
            <Button variant="outline" size="sm" onClick={() => changeStatus(r, "archived")}>Archive</Button>
          )}
          <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(r)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-bold">Nomination Management</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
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

      <form onSubmit={handleCreate} className="grid gap-3 rounded-lg border border-border bg-white p-5 md:grid-cols-4">
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          required
        >
          <option value="">Select Category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={celebrityId}
          onChange={(e) => setCelebrityId(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          required
        >
          <option value="">Select Celebrity</option>
          {celebrities.map((c) => (
            <option key={c.id} value={c.id}>{c.full_name}</option>
          ))}
        </select>
        <Input
          placeholder="Nominated work / description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button type="submit">
          <Plus className="h-4 w-4" />
          Add Nomination
        </Button>
      </form>

      <DataTable
        data={nominations}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Search nominations..."
        searchFilter={(r, q) =>
          (r.celebrities?.full_name ?? "").toLowerCase().includes(q) ||
          (r.categories?.name ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No nominations created yet."
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Nomination"
        description="Nominations with historical votes cannot be deleted and must be archived instead."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
