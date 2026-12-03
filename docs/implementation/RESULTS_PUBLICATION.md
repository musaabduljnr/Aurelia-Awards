# Results Publication

- **Database Gate:** `public.get_published_results(p_event_id)` throws an exception unless `voting_events.status = 'closed'` AND `results_published = TRUE`.
- **Admin Controls:** [results/page.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/admin/(protected)/results/page.tsx), `/api/admin/results`, `/api/admin/events/[id]/publish-results`, and `/api/admin/events/[id]/unpublish-results` provide live preview and audited publish/unpublish actions.
- **Public View:** [results/page.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/app/(public)/results/page.tsx) and [ResultsDisplay.tsx](file:///home/musa-a-abu/Desktop/voting_system/src/features/results/ResultsDisplay.tsx) render ranked results only after publication.
