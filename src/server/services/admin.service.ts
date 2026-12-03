import "server-only";

import { createServiceRoleClient } from "@/server/db/server";

export async function getAdminDashboardData() {
  const db = createServiceRoleClient();

  const [
    votersCount,
    voterIdsRes,
    paymentsRes,
    votesCount,
    vendorsCount,
    recentPaymentsRes,
    recentAssignmentsRes,
    recentAuditsRes,
    eventsRes,
  ] = await Promise.all([
    db.from("users").select("id", { count: "exact", head: true }).eq("role", "voter"),
    db.from("voter_ids").select("id, status"),
    db.from("payments").select("id, amount_cents, status, created_at"),
    db.from("votes").select("id, created_at", { count: "exact" }).order("created_at", { ascending: false }).limit(500),
    db.from("vendors").select("id", { count: "exact", head: true }).eq("is_active", true),
    db
      .from("payments")
      .select("id, amount_cents, payment_method, reference_number, status, created_at, vendors(name)")
      .order("created_at", { ascending: false })
      .limit(8),
    db
      .from("voter_id_assignments")
      .select("id, assigned_at, vendors(name), voter_ids(code_prefix, status)")
      .eq("is_current", true)
      .order("assigned_at", { ascending: false })
      .limit(8),
    db
      .from("audit_logs")
      .select("id, action, entity_type, entity_id, actor_role, created_at")
      .order("created_at", { ascending: false })
      .limit(10),
    db.from("voting_events").select("id, title, status, results_published").order("created_at", { ascending: false }),
  ]);

  const voterIds = voterIdsRes.data ?? [];
  const payments = paymentsRes.data ?? [];
  const verifiedPayments = payments.filter((p) => p.status === "verified");
  const totalVerifiedCents = verifiedPayments.reduce((acc, p) => acc + p.amount_cents, 0);

  // Group verified revenue by date (YYYY-MM-DD)
  const revenueByDateMap = new Map<string, number>();
  for (const p of verifiedPayments) {
    const day = p.created_at.slice(0, 10);
    revenueByDateMap.set(day, (revenueByDateMap.get(day) ?? 0) + p.amount_cents);
  }

  // Group recent votes by date (YYYY-MM-DD)
  const votesByDateMap = new Map<string, number>();
  for (const v of votesCount.data ?? []) {
    const day = v.created_at.slice(0, 10);
    votesByDateMap.set(day, (votesByDateMap.get(day) ?? 0) + 1);
  }

  return {
    kpis: {
      registeredVoters: votersCount.count ?? 0,
      totalGeneratedVoterIds: voterIds.length,
      activeVoterIds: voterIds.filter((v) => v.status === "active").length,
      totalVerifiedPayments: verifiedPayments.length,
      totalVotes: votesCount.count ?? 0,
      activeVendors: vendorsCount.count ?? 0,
      totalVerifiedFundraisingCents: totalVerifiedCents,
    },
    charts: {
      fundraisingByDay: Array.from(revenueByDateMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, amountCents]) => ({ date, amountCents })),
      votingActivityByDay: Array.from(votesByDateMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
    },
    recentPayments: recentPaymentsRes.data ?? [],
    recentAssignments: recentAssignmentsRes.data ?? [],
    recentAudits: recentAuditsRes.data ?? [],
    events: eventsRes.data ?? [],
  };
}
