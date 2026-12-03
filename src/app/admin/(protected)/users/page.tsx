"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";
import { ConfirmDialog } from "@/features/admin/ConfirmDialog";

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  is_suspended: boolean;
  created_at: string;
  voter_ids?: { id: string; code_prefix: string; status: string }[] | { id: string; code_prefix: string; status: string } | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmUser, setConfirmUser] = useState<AdminUserRow | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    const json = await res.json();
    setUsers(json.data?.users ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleSuspend() {
    if (!confirmUser) return;
    await fetch(`/api/admin/users/${confirmUser.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isSuspended: !confirmUser.is_suspended }),
    });
    setConfirmUser(null);
    await load();
  }

  const columns: DataTableColumn<AdminUserRow>[] = [
    {
      key: "user",
      header: "User",
      render: (r) => (
        <div>
          <p className="font-semibold">{r.full_name ?? "—"}</p>
          <p className="text-xs text-muted-foreground">{r.email}</p>
        </div>
      ),
    },
    { key: "phone", header: "Phone", render: (r) => <span className="tabular-nums-mono text-xs">{r.phone ?? "—"}</span> },
    { key: "role", header: "Role", render: (r) => <Badge variant="outline">{r.role}</Badge> },
    {
      key: "voterId",
      header: "Linked Voter ID",
      render: (r) => {
        const vid = Array.isArray(r.voter_ids) ? r.voter_ids[0] : r.voter_ids;
        return vid ? (
          <span className="tabular-nums-mono text-xs font-semibold">
            {vid.code_prefix} ({vid.status})
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">None</span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge variant={r.is_suspended ? "destructive" : "success"}>
          {r.is_suspended ? "Suspended" : "Active"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        r.role !== "admin" ? (
          <Button variant="outline" size="sm" onClick={() => setConfirmUser(r)}>
            {r.is_suspended ? "Unsuspend" : "Suspend"}
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold">Voter Accounts &amp; Linked IDs</h1>

      <DataTable
        data={users}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Search users by email, name, or phone..."
        searchFilter={(r, q) =>
          r.email.toLowerCase().includes(q) ||
          (r.full_name ?? "").toLowerCase().includes(q) ||
          (r.phone ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No users registered yet."
      />

      <ConfirmDialog
        open={Boolean(confirmUser)}
        title={confirmUser?.is_suspended ? "Unsuspend Account" : "Suspend Account"}
        description="Suspending an account immediately blocks login and voting."
        destructive={!confirmUser?.is_suspended}
        onConfirm={toggleSuspend}
        onCancel={() => setConfirmUser(null)}
      />
    </div>
  );
}
