"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardStatCard } from "@/features/admin/DashboardStatCard";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";

interface VendorReportRow {
  vendorId: string;
  vendorName: string;
  isActive: boolean;
  idsDistributed: number;
  idsActivated: number;
  pendingPayments: number;
  verifiedRevenueCents: number;
}

export default function AdminFundraisingPage() {
  const [rows, setRows] = useState<VendorReportRow[]>([]);
  const [totalVerifiedCents, setTotalVerifiedCents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch("/api/admin/reports/fundraising");
      const json = await res.json();
      setRows(json.data?.byVendor ?? []);
      setTotalVerifiedCents(json.data?.totalVerifiedCents ?? 0);
      setLoading(false);
    }
    load();
  }, []);

  const totalDistributed = rows.reduce((s, r) => s + r.idsDistributed, 0);
  const totalActivated = rows.reduce((s, r) => s + r.idsActivated, 0);
  const totalPending = rows.reduce((s, r) => s + r.pendingPayments, 0);

  const columns: DataTableColumn<VendorReportRow>[] = [
    { key: "name", header: "Vendor", render: (r) => <span className="font-semibold">{r.vendorName}</span> },
    {
      key: "status",
      header: "Status",
      render: (r) => <Badge variant={r.isActive ? "success" : "destructive"}>{r.isActive ? "Active" : "Suspended"}</Badge>,
    },
    { key: "dist", header: "IDs Distributed", render: (r) => <span className="tabular-nums-mono">{r.idsDistributed}</span> },
    { key: "act", header: "IDs Activated", render: (r) => <span className="tabular-nums-mono">{r.idsActivated}</span> },
    { key: "pend", header: "Pending Payments", render: (r) => <span className="tabular-nums-mono">{r.pendingPayments}</span> },
    {
      key: "rev",
      header: "Verified Revenue",
      render: (r) => <span className="tabular-nums-mono font-semibold">${(r.verifiedRevenueCents / 100).toFixed(2)} USD</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold">Fundraising Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Calculated strictly from verified offline payments.
          </p>
        </div>
        <a href="/api/admin/reports/fundraising?format=csv">
          <Button variant="outline">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </a>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard
          title="Total Verified Fundraising"
          value={`$${(totalVerifiedCents / 100).toFixed(2)}`}
        />
        <DashboardStatCard title="IDs Distributed" value={totalDistributed} />
        <DashboardStatCard title="IDs Activated" value={totalActivated} />
        <DashboardStatCard title="Pending Payments" value={totalPending} />
      </div>

      <DataTable
        data={rows}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Filter by vendor name..."
        searchFilter={(r, q) => r.vendorName.toLowerCase().includes(q)}
        emptyMessage="No vendor fundraising data available."
      />
    </div>
  );
}
