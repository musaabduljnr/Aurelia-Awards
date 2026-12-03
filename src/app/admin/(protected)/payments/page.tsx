"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/features/admin/DataTable";
import { ConfirmDialog } from "@/features/admin/ConfirmDialog";

interface PaymentRow {
  id: string;
  amount_cents: number;
  currency: string;
  payment_method: string;
  reference_number: string | null;
  purchaser_ref: string | null;
  status: string;
  created_at: string;
  vendors?: { name: string } | null;
  voter_ids?: { code_prefix: string; users?: { email: string } | null } | null;
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [voterIds, setVoterIds] = useState<{ id: string; code_prefix: string }[]>([]);
  const [vendors, setVendors] = useState<{ id: string; name: string }[]>([]);
  const [voterId, setVoterId] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [amountUsd, setAmountUsd] = useState("75.00");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [purchaserRef, setPurchaserRef] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [confirmDecision, setConfirmDecision] = useState<{
    id: string;
    decision: "verified" | "rejected";
  } | null>(null);

  async function load() {
    setLoading(true);
    const [payRes, vidRes, venRes] = await Promise.all([
      fetch("/api/admin/payments"),
      fetch("/api/admin/voter-ids"),
      fetch("/api/admin/vendors"),
    ]);
    const payJson = await payRes.json();
    const vidJson = await vidRes.json();
    const venJson = await venRes.json();
    setPayments(payJson.data?.payments ?? []);
    setVoterIds(vidJson.data?.voterIds ?? []);
    setVendors(venJson.data?.vendors ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const amountCents = Math.round(Number(amountUsd) * 100);
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        voterId,
        vendorId,
        amountCents,
        currency: "USD",
        paymentMethod,
        referenceNumber,
        purchaserRef: purchaserRef || null,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Failed to record payment." });
      return;
    }
    setReferenceNumber("");
    setPurchaserRef("");
    setNotice({ type: "success", text: "Offline payment recorded as pending verification." });
    await load();
  }

  async function handleVerify() {
    if (!confirmDecision) return;
    setNotice(null);
    const res = await fetch(`/api/admin/payments/${confirmDecision.id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: confirmDecision.decision }),
    });
    const json = await res.json();
    setConfirmDecision(null);
    if (!res.ok) {
      setNotice({ type: "error", text: json?.error?.message ?? "Verification failed." });
      return;
    }
    setNotice({
      type: "success",
      text: `Payment ${confirmDecision.decision}. Voter ID status: ${json.data?.voter_id_status ?? "updated"}.`,
    });
    await load();
  }

  const columns: DataTableColumn<PaymentRow>[] = [
    {
      key: "ref",
      header: "Reference",
      render: (r) => <span className="tabular-nums-mono">{r.reference_number ?? r.id.slice(0, 8)}</span>,
    },
    {
      key: "voterId",
      header: "Voter ID",
      render: (r) => <span className="tabular-nums-mono font-semibold">{r.voter_ids?.code_prefix ?? "—"}</span>,
    },
    { key: "vendor", header: "Vendor", render: (r) => r.vendors?.name ?? "—" },
    { key: "purchaser", header: "Purchaser", render: (r) => r.purchaser_ref ?? "—" },
    {
      key: "amount",
      header: "Amount",
      render: (r) => (
        <span className="tabular-nums-mono font-semibold">
          ${(r.amount_cents / 100).toFixed(2)} {r.currency ?? "USD"}
        </span>
      ),
    },
    { key: "method", header: "Method", render: (r) => r.payment_method },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge variant={r.status === "verified" ? "success" : r.status === "rejected" ? "destructive" : "warning"}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        r.status === "pending" ? (
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setConfirmDecision({ id: r.id, decision: "verified" })}>
              Verify
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setConfirmDecision({ id: r.id, decision: "rejected" })}>
              Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Processed</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold">Offline Payment Management</h1>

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

      <form onSubmit={handleRecord} className="grid gap-3 rounded-lg border border-border bg-white p-5 md:grid-cols-3">
        <select
          value={voterId}
          onChange={(e) => setVoterId(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          required
        >
          <option value="">Select Voter ID</option>
          {voterIds.map((v) => (
            <option key={v.id} value={v.id}>{v.code_prefix}</option>
          ))}
        </select>
        <select
          value={vendorId}
          onChange={(e) => setVendorId(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
          required
        >
          <option value="">Select Vendor</option>
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>
        <Input type="number" step="0.01" value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} required />
        <select
          value={paymentMethod}
          onChange={(e) => setPaymentMethod(e.target.value)}
          className="h-10 rounded-md border border-input bg-white px-3 text-sm"
        >
          <option value="cash">Cash</option>
          <option value="bank_transfer">Bank Transfer</option>
          <option value="mobile_money">Mobile Money</option>
          <option value="other">Other</option>
        </select>
        <Input
          placeholder="Unique Receipt / Reference #"
          value={referenceNumber}
          onChange={(e) => setReferenceNumber(e.target.value)}
          required
        />
        <div className="flex gap-2">
          <Input
            placeholder="Purchaser Name/Ref (optional)"
            value={purchaserRef}
            onChange={(e) => setPurchaserRef(e.target.value)}
          />
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Record
          </Button>
        </div>
      </form>

      <DataTable
        data={payments}
        columns={columns}
        isLoading={loading}
        searchPlaceholder="Search by reference, Voter ID, or vendor..."
        searchFilter={(r, q) =>
          (r.reference_number ?? "").toLowerCase().includes(q) ||
          (r.voter_ids?.code_prefix ?? "").toLowerCase().includes(q) ||
          (r.vendors?.name ?? "").toLowerCase().includes(q)
        }
        emptyMessage="No offline payments recorded yet."
      />

      <ConfirmDialog
        open={Boolean(confirmDecision)}
        title={confirmDecision?.decision === "verified" ? "Verify Offline Payment" : "Reject Offline Payment"}
        description={
          confirmDecision?.decision === "verified"
            ? "Verifying this payment will activate the linked Voter ID for voting and record an immutable audit entry."
            : "Rejecting this payment will return the Voter ID to unpaid status."
        }
        destructive={confirmDecision?.decision === "rejected"}
        onConfirm={handleVerify}
        onCancel={() => setConfirmDecision(null)}
      />
    </div>
  );
}
