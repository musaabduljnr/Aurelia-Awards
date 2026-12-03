# Interaction Specifications

*(UI/UX behavior specification only — business logic is implemented in Phase 05+.)*

## 1. Navigation
- **PublicHeader:** Sticky top bar; active route highlighted with Champagne Gold underline/text. Mobile hamburger opens a full-height slide-over drawer and traps focus until closed.
- **AdminSidebar:** Grouped navigation (*Overview*, *Awards & Ballots*, *Voters & Finance*). Active item uses subtle surface highlight + gold left indicator.

## 2. Dropdowns & Comboboxes
- Used for category selection on `Results`, event/status filters in `Admin`, and vendor selection in `VoterIDForm`.
- Must support keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`), type-to-filter in long lists, and visible focus rings.

## 3. Modals & Confirmation Dialogs
- **VendorContactModal:** Triggered when an unauthenticated user or user without an active verified Voter ID clicks `"Vote"`. Displays active vendor `tel:` and WhatsApp links + `"Link Voter ID"` action. Closes on `Escape`, backdrop click, or `Close` button; returns focus to the triggering `"Vote"` button.
- **Confirmation Dialogs:** Required for destructive or irreversible actions (`Revoke Voter ID`, `Verify Offline Payment`, `Close Voting`, `Publish Official Results`). Must clearly state the action's consequence before confirming.

## 4. Search, Filtering & Pagination
- **Search:** Debounced (`300ms`) search input on Public Categories and Admin DataTables, with a clear (`X`) button.
- **Filtering:** Status pills / dropdowns (`All`, `Active`, `Pending`, `Suspended`, `Revoked`) update URL query params or table state and reset pagination to page `1`.
- **Pagination:** Server-backed page controls (`Previous`, page numbers, `Next`, total count in `Mono MD`).

## 5. Forms
- Inline field-level validation on blur and submit, with `aria-invalid="true"` and `aria-describedby` pointing to the error message.
- Submit buttons enter a disabled loading state (`Saving...` / spinner) to prevent double submissions.

## 6. Loading, Error & Empty States
- **Loading States:** Skeleton placeholders matching card/table geometry on initial load; inline button spinners during mutations.
- **Error States:** Dismissible top alert banner (`#BA1A1A` / `#FFB4AB`) for API/server errors + inline field errors for validation failures.
- **Empty States:** Centered icon (`Material Symbols Outlined` / `lucide-react`), concise explanation, and primary action button (e.g., `"No vendors found — Add Vendor"`).
