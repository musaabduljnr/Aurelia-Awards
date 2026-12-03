"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";
import { ConfirmDialog } from "@/features/admin/ConfirmDialog";

interface CategoryRow {
  id: string;
  event_id: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  status: "draft" | "published" | "archived";
  is_active: boolean;
  voting_events?: { title: string } | null;
}

const toSlug = (val: string) =>
  val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [events, setEvents] = useState<{ id: string; title: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "archived">("published");
  const [eventId, setEventId] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    const [catRes, evRes] = await Promise.all([
      fetch(`/api/admin/categories?${params.toString()}`),
      fetch("/api/admin/events"),
    ]);
    const catJson = await catRes.json();
    const evJson = await evRes.json();
    setCategories(catJson.data?.categories ?? []);
    const evList = evJson.data?.events ?? [];
    setEvents(evList);
    if (!eventId && evList[0]?.id) setEventId(evList[0].id);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  function startEdit(row: CategoryRow) {
    setEditingId(row.id);
    setEventId(row.event_id);
    setName(row.name);
    setSlug(row.slug);
    setDescription(row.description ?? "");
    setStatus(row.status);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setStatus("published");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!eventId) return;
    setSaving(true);
    setNotice(null);

    const url = editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories";
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId,
        name,
        slug: slug || toSlug(name),
        description,
        status,
        displayOrder: categories.length,
      }),
    });
    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Operation failed." });
      return;
    }

    setNotice({
      type: "success",
      text: editingId ? "Category updated successfully." : "Category created successfully.",
    });
    resetForm();
    await load();
  }

  async function changeStatus(row: CategoryRow, nextStatus: "published" | "draft" | "archived") {
    setNotice(null);
    const res = await fetch(`/api/admin/categories/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setNotice({ type: "success", text: `Category marked as ${nextStatus}.` });
      await load();
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setNotice(null);
    const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, { method: "DELETE" });
    const json = await res.json();
    setDeleteTarget(null);
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Could not delete category." });
      return;
    }
    setNotice({ type: "success", text: "Category deleted." });
    await load();
  }

  const columns: DataTableColumn<CategoryRow>[] = [
    {
      key: "name",
      header: "Category",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="tabular-nums-mono text-xs text-muted-foreground">/{r.slug}</p>
        </div>
      ),
    },
    { key: "event", header: "Event", render: (r) => r.voting_events?.title ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge variant={r.status === "published" ? "success" : r.status === "draft" ? "outline" : "warning"}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => startEdit(r)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          {r.status !== "published" && (
            <Button size="sm" onClick={() => changeStatus(r, "published")}>
              Publish
            </Button>
          )}
          {r.status === "published" && (
            <Button variant="outline" size="sm" onClick={() => changeStatus(r, "draft")}>
              Unpublish
            </Button>
          )}
          {r.status !== "archived" && (
            <Button variant="outline" size="sm" onClick={() => changeStatus(r, "archived")}>
              Archive
            </Button>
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
        <h1 className="font-serif text-2xl font-bold">Category Management</h1>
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

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-lg border border-border bg-white p-5 md:grid-cols-3">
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
        <Input
          placeholder="Category Name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!editingId) setSlug(toSlug(e.target.value));
          }}
          required
        />
        <Input
          placeholder="category-slug"
          value={slug}
          onChange={(e) => setSlug(toSlug(e.target.value))}
          className="tabular-nums-mono"
          required
        />
        <Input
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="md:col-span-2"
        />
        <div className="flex gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "draft" | "published" | "archived")}
            className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
          <Button type="submit" disabled={saving} className="flex-1">
            <Plus className="h-4 w-4" />
            {saving ? "Saving..." : editingId ? "Update" : "Create"}
          </Button>
          {editingId && (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <DataTable
        data={categories}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Search categories by name or slug..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
        }
        emptyMessage="No categories created yet."
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        description="Categories with historical voting records cannot be deleted and must be archived instead. Continue?"
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
