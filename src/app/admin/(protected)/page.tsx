import {
  Users,
  KeyRound,
  ShieldCheck,
  CreditCard,
  Vote,
  Store,
  DollarSign,
} from "lucide-react";
import { getAdminDashboardData } from "@/server/services/admin.service";
import { DashboardStatCard } from "@/features/admin/DashboardStatCard";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const data = await getAdminDashboardData();
  const { kpis, charts, recentPayments, recentAssignments, recentAudits, events } = data;

  const formatUsd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  const maxVotesDay = Math.max(1, ...charts.votingActivityByDay.map((d) => d.count));
  const maxRevDay = Math.max(1, ...charts.fundraisingByDay.map((d) => d.amountCents));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-foreground md:text-3xl">
          Platform Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live operational metrics queried directly from PostgreSQL.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardStatCard title="Registered Voters" value={kpis.registeredVoters} icon={Users} />
        <DashboardStatCard title="Generated Voter IDs" value={kpis.totalGeneratedVoterIds} icon={KeyRound} />
        <DashboardStatCard title="Active Voter IDs" value={kpis.activeVoterIds} icon={ShieldCheck} />
        <DashboardStatCard title="Verified Payments" value={kpis.totalVerifiedPayments} icon={CreditCard} />
        <DashboardStatCard title="Total Votes" value={kpis.totalVotes} icon={Vote} />
        <DashboardStatCard title="Active Vendors" value={kpis.activeVendors} icon={Store} />
        <DashboardStatCard
          title="Verified Fundraising"
          value={formatUsd(kpis.totalVerifiedFundraisingCents)}
          icon={DollarSign}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-white p-5">
          <h2 className="font-serif text-lg font-semibold">Voting Activity</h2>
          {charts.votingActivityByDay.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No votes recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {charts.votingActivityByDay.slice(-7).map((d) => (
                <div key={d.date} className="flex items-center gap-3 text-xs">
                  <span className="tabular-nums-mono w-24 text-muted-foreground">{d.date}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded bg-[#F6F2F7]">
                    <div
                      className="h-full bg-[#775A00]"
                      style={{ width: `${Math.round((d.count / maxVotesDay) * 100)}%` }}
                    />
                  </div>
                  <span className="tabular-nums-mono w-10 text-right font-semibold">{d.count}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-border bg-white p-5">
          <h2 className="font-serif text-lg font-semibold">Verified Fundraising</h2>
          {charts.fundraisingByDay.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No verified payments recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2">
              {charts.fundraisingByDay.slice(-7).map((d) => (
                <div key={d.date} className="flex items-center gap-3 text-xs">
                  <span className="tabular-nums-mono w-24 text-muted-foreground">{d.date}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded bg-[#F6F2F7]">
                    <div
                      className="h-full bg-emerald-700"
                      style={{ width: `${Math.round((d.amountCents / maxRevDay) * 100)}%` }}
                    />
                  </div>
                  <span className="tabular-nums-mono w-20 text-right font-semibold">
                    {formatUsd(d.amountCents)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-white p-5">
          <h2 className="font-serif text-lg font-semibold">Recent Payments</h2>
          {recentPayments.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No payment records yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-border text-sm">
              {recentPayments.map((p) => {
                const vendor = Array.isArray(p.vendors) ? p.vendors[0] : p.vendors;
                return (
                  <div key={p.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-medium">{vendor?.name ?? "Vendor"}</p>
                      <p className="tabular-nums-mono text-xs text-muted-foreground">
                        {p.payment_method} · {p.reference_number ?? "No ref"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tabular-nums-mono font-semibold">{formatUsd(p.amount_cents)}</p>
                      <Badge variant={p.status === "verified" ? "success" : p.status === "rejected" ? "destructive" : "warning"}>
                        {p.status}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-border bg-white p-5">
          <h2 className="font-serif text-lg font-semibold">Recent Voter ID Assignments</h2>
          {recentAssignments.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No Voter ID assignments yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-border text-sm">
              {recentAssignments.map((a) => {
                const vendor = Array.isArray(a.vendors) ? a.vendors[0] : a.vendors;
                const vid = Array.isArray(a.voter_ids) ? a.voter_ids[0] : a.voter_ids;
                return (
                  <div key={a.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="tabular-nums-mono font-semibold">{vid?.code_prefix ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{vendor?.name ?? "Vendor"}</p>
                    </div>
                    <Badge variant="outline">{vid?.status ?? "unknown"}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-white p-5">
          <h2 className="font-serif text-lg font-semibold">Voting Events Summary</h2>
          {events.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No voting events configured.</p>
          ) : (
            <div className="mt-4 divide-y divide-border text-sm">
              {events.map((ev) => (
                <div key={ev.id} className="flex items-center justify-between py-2.5">
                  <span className="font-medium">{ev.title}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{ev.status}</Badge>
                    {ev.results_published && <Badge variant="success">Published</Badge>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-border bg-white p-5">
          <h2 className="font-serif text-lg font-semibold">Recent Administrative Activities</h2>
          {recentAudits.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No audit entries yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-border text-xs">
              {recentAudits.map((log) => (
                <div key={log.id} className="flex items-center justify-between py-2">
                  <div>
                    <span className="tabular-nums-mono font-semibold">{log.action}</span>
                    <span className="ml-2 text-muted-foreground">({log.entity_type})</span>
                  </div>
                  <span className="tabular-nums-mono text-muted-foreground">
                    {log.created_at.slice(0, 16).replace("T", " ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
