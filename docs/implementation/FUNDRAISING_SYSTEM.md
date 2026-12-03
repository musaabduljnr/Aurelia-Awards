# Fundraising System

- **Source of Truth:** [reports/fundraising/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/reports/fundraising/route.ts) computes all revenue strictly from `payments.status = 'verified'` (never from generated or unassigned Voter IDs).
- **Metrics:** Returns `totalGenerated`, `totalAssigned`, `totalDistributed`, `totalVerifiedPayments`, `totalActive`, `totalLinked`, `totalVerifiedCents`, and per-vendor attribution (`byVendor`).
- **Export:** Supports `?format=csv` for downloading `fundraising-report.csv`.
