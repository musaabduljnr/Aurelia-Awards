# Responsive Design Guidelines

## 1. Breakpoint Strategy

| Breakpoint | Width | Public Portal Layout | Admin Portal Layout |
| :--- | :--- | :--- | :--- |
| **Mobile** | `< 768px` | Single-column stack, `16px` page margins, `64px` header with slide-over drawer | `64px` top header with hamburger menu, slide-over `AdminSidebar` drawer, stacked KPI cards (`1 col`) |
| **Tablet** | `768px – 1023px` | `2-column` category & nominee card grids, `24px` gutters | Drawer `AdminSidebar`, `2-column` KPI grid, horizontally scrollable `DataTable` |
| **Desktop** | `>= 1024px` | `1200px` max-width centered container, `12-column` grid (`3-col` cards), inline top nav | Persistent `256px` left `AdminSidebar`, fluid workspace (`24px` padding), `3-col` / `6-col` KPI grid |

---

## 2. Screen-by-Screen Adaptation

- **Public Homepage & Categories:**
  - Hero headline scales from `32px/38px` (mobile) to `48px/56px` (desktop); CTAs stack vertically on mobile and align inline on tablet/desktop.
  - Category & Celebrity grids adapt `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`.
- **Public Celebrity Profile:**
  - Mobile: portrait image above biography & Vote CTA (sticky bottom Vote bar optional on mobile).
  - Desktop: `2-column` split (portrait left, metadata/bio/CTA right).
- **Modals (`VendorContactModal`, `PaymentVerificationDialog`):**
  - Full-width with `16px` margin on mobile (`max-h-[90vh] overflow-y-auto`), centered fixed-width (`max-w-lg`) on tablet/desktop.
- **Admin Data Tables (`Voter IDs`, `Payments`, `Vendors`, `Reports`, `Audit Logs`):**
  - Wrapped in `overflow-x-auto` container with sticky first identifier column on narrow viewports so all financial/status columns remain readable without clipping.
- **Admin Forms (`CategoryForm`, `CelebrityForm`, `VendorForm`, `VoterIDForm`, `SettingsForm`):**
  - Single-column full-width inputs on mobile; `2-column` form grids on `>= 768px` with `44px` minimum touch targets.
