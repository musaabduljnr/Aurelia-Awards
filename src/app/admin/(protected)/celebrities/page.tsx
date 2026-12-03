"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";
import { ConfirmDialog } from "@/features/admin/ConfirmDialog";

interface CelebrityRow {
  id: string;
  full_name: string;
  slug: string;
  stage_name: string | null;
  bio: string | null;
  image_path: string | null;
  status: "draft" | "published" | "archived";
  is_active: boolean;
}

const toSlug = (val: string) =>
  val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export default function AdminCelebritiesPage() {
  const [celebrities, setCelebrities] = useState<CelebrityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [slug, setSlug] = useState("");
  const [stageName, setStageName] = useState("");
  const [bio, setBio] = useState("");
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CelebrityRow | null>(null);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/admin/celebrities?${params.toString()}`);
    const json = await res.json();
    setCelebrities(json.data?.celebrities ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  function startEdit(row: CelebrityRow) {
    setEditingId(row.id);
    setFullName(row.full_name);
    setSlug(row.slug);
    setStageName(row.stage_name ?? "");
    setBio(row.bio ?? "");
    setImagePath(row.image_path);
  }

  function resetForm() {
    setEditingId(null);
    setFullName("");
    setSlug("");
    setStageName("");
    setBio("");
    setImagePath(null);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "celebrities");
    const res = await fetch("/api/admin/celebrities/upload-image", {
      method: "POST",
      body: formData,
    });
    const json = await res.json();
    setUploading(false);
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Image upload failed." });
      return;
    }
    setImagePath(json.data.imagePath);
    setNotice({ type: "success", text: "Photograph uploaded successfully." });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const url = editingId ? `/api/admin/celebrities/${editingId}` : "/api/admin/celebrities";
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        slug: slug || toSlug(fullName),
        stageName: stageName || null,
        bio: bio || null,
        imagePath,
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
      text: editingId ? "Celebrity updated." : "Celebrity created.",
    });
    resetForm();
    await load();
  }

  async function toggleArchive(row: CelebrityRow) {
    const nextStatus = row.status === "archived" ? "published" : "archived";
    await fetch(`/api/admin/celebrities/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await load();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/celebrities/${deleteTarget.id}`, { method: "DELETE" });
    const json = await res.json();
    setDeleteTarget(null);
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Cannot delete celebrity." });
      return;
    }
    setNotice({ type: "success", text: "Celebrity deleted." });
    await load();
  }

  const columns: DataTableColumn<CelebrityRow>[] = [
    {
      key: "name",
      header: "Celebrity",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.full_name}</p>
          <p className="tabular-nums-mono text-xs text-muted-foreground">/{r.slug}</p>
        </div>
      ),
    },
    { key: "stage", header: "Stage Name", render: (r) => r.stage_name ?? "—" },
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
          <Button variant="outline" size="sm" onClick={() => startEdit(r)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => toggleArchive(r)}>
            {r.status === "archived" ? "Restore" : "Archive"}
          </Button>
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
        <h1 className="font-serif text-2xl font-bold">Celebrity Management</h1>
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

      <form onSubmit={handleSubmit} className="grid gap-3 rounded-lg border border-border bg-white p-5 md:grid-cols-2">
        <Input
          placeholder="Full Name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            if (!editingId) setSlug(toSlug(e.target.value));
          }}
          required
        />
        <Input
          placeholder="celebrity-slug"
          value={slug}
          onChange={(e) => setSlug(toSlug(e.target.value))}
          className="tabular-nums-mono"
          required
        />
        <Input
          placeholder="Stage Name (optional)"
          value={stageName}
          onChange={(e) => setStageName(e.target.value)}
        />
        <Input
          placeholder="Biography"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
        <div className="flex items-center gap-3 md:col-span-2">
          <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} disabled={uploading} />
          <span className="text-xs text-muted-foreground">
            {uploading ? "Uploading..." : imagePath ? "Image ready" : "Optional (max 5MB)"}
          </span>
          <Button type="submit" disabled={saving || uploading}>
            <Plus className="h-4 w-4" />
            {saving ? "Saving..." : editingId ? "Update" : "Add Celebrity"}
          </Button>
          {editingId && (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <DataTable
        data={celebrities}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Search celebrities..."
        searchFilter={(r, q) =>
          r.full_name.toLowerCase().includes(q) ||
          r.slug.toLowerCase().includes(q) ||
          (r.stage_name ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No celebrities added yet."
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Celebrity"
        description="Celebrities with existing nominations cannot be deleted and must be archived instead."
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
