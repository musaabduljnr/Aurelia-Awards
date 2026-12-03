# Price Configuration & Historical Snapshots

- **Initial Price:** `$75.00 USD` (`7500` cents) seeded in `platform_settings` (`id = 1`).
- **Updates:** [settings/route.ts](file:///home/musa-a-abu/Desktop/voting_system/src/app/api/admin/settings/route.ts) updates `voter_id_price_cents`, inserts a record into `price_history`, and writes `settings.price_updated` to `audit_logs`.
- **Historical Preservation:** `voter_id_batches.unit_price_cents_snapshot`, `voter_ids.price_cents_snapshot`, `voter_ids.currency_snapshot`, and `payments.expected_price_cents_snapshot` preserve the purchase terms at issuance/payment time.
