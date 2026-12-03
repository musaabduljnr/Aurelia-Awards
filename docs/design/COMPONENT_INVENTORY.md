# Reusable Component Inventory

All components follow the Phase 02 `src/components/` and `src/features/` separation and use `shadcn/ui` primitives styled with Phase 04B design tokens.

---

## 1. Public Portal Components (`src/features/voting/`, `src/components/layout/`)

| Component | Purpose | Key Props / Inputs |
| :--- | :--- | :--- |
| `PublicHeader` | Sticky 64px dark editorial header with logo, nav links (Categories, Results, Link Voter ID), Auth CTA, and mobile drawer | `user`, `voterIdStatus` |
| `PublicFooter` | Platform branding, event info, legal/support links | `eventTitle` |
| `HeroSection` | Full-bleed hero with `"OFFICIAL BALLOT OPEN"` badge, Playfair Display headline, `"Cast Official Vote"` & `"How Voting Works"` CTAs | `eventStatus`, `ctaHref` |
| `CategoryCard` | Displays category title, discipline tag, nominee count, voting status pill, and `"View Nominees"` action | `category`, `nomineeCount`, `votingOpen` |
| `CelebrityCard` | Nominee card with portrait, name, short bio, `"View Profile"` link, and `"Vote"` button | `nomination`, `hasVotedInCategory`, `onVote` |
| `CelebrityProfile` | Detailed nominee view with `"OFFICIAL NOMINEE"` badge, large portrait, nominated work, Nomination ID, bio, Vote CTA, related nominations | `nomination`, `relatedNominations` |
| `VendorContactModal` | Modal triggered when user attempts to vote without a valid/active Voter ID; lists active vendors (`name`, `phone` `tel:`, `whatsapp` link) + `"Already have a Voter ID? Link it"` link (no direct purchase button) | `open`, `onOpenChange`, `vendors` |
| `VoterIDVerificationForm` | Code input (`VOTE-XXXX-XXXX-XXXX`), `"Verify & Link Voter ID"` CTA, and status banners (Linked, Invalid, Already Linked, Suspended) | `linkedVoterId`, `onSuccess` |
| `VoteConfirmation` | `"OFFICIAL BALLOT RECORDED"` card displaying Celebrity, Category, Submission Ref (`Mono MD`), and `"Return to Categories"` CTA | `voteRecord` |
| `ResultsDisplay` | `"VOTING CLOSED · OFFICIAL RESULTS PUBLISHED"` view with category combobox, ranked standings, `"OFFICIAL WINNER"` badge, percentage bars, and vote counts (or unpublished notice when gated) | `published`, `resultsByCategory` |

---

## 2. Admin Portal Components (`src/features/admin/`, `src/components/layout/`)

| Component | Purpose | Key Props / Inputs |
| :--- | :--- | :--- |
| `AdminSidebar` | Persistent 256px light-mode left sidebar grouped into *Overview*, *Awards & Ballots*, and *Voters & Finance* (drawer on `<1024px`) | `activePath`, `adminUser` |
| `AdminHeader` | 64px top bar with mobile menu trigger, current event status pill, and admin profile menu | `eventStatus`, `adminUser`, `onMenuClick` |
| `DashboardStatCard` | KPI card with label, `Mono MD` numeric/currency value, and live DB subtitle | `title`, `value`, `subtitle`, `icon` |
| `DataTable` | Reusable sortable/filterable/paginated table with empty, loading, and row-action slots | `columns`, `data`, `pagination`, `isLoading` |
| `CategoryForm` | Create/edit category (event, name, description, display order, voting window override, active toggle) | `initialData?`, `events`, `onSubmit` |
| `CelebrityForm` | Create/edit celebrity profile + Supabase Storage image upload preview | `initialData?`, `onSubmit` |
| `VendorForm` | Create/edit vendor contact (`name`, `phone`, `whatsapp`, `location`, `notes`, `isActive`) | `initialData?`, `onSubmit` |
| `VoterIDForm` | Generate Voter ID batch assigned to a vendor (`eventId`, `vendorId`, `quantity`, `batchLabel`) and display one-time generated codes | `events`, `vendors`, `onGenerated` |
| `PaymentVerificationDialog` | Confirmation dialog to record/verify/reject an offline payment (`amountCents`, `paymentMethod`, `referenceNumber`, `notes`) | `payment?`, `voterId`, `onVerify` |
| `ResultsManagement` | Event voting close toggle + explicit `"Publish Official Results"` confirmation workflow | `event`, `onUpdate` |
| `SettingsForm` | Update global Voter ID price (default `$75.00 USD`) with confirmation & audit note | `settings`, `onSubmit` |
