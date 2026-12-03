# Design System — Aurelia Awards (Celebrity Voting & Awards Platform)

Extracted from the Google Stitch project (`https://stitch.google.com/projects/17175891158391129977`) and prepared for Tailwind CSS + `shadcn/ui` implementation.

---

## 1. Color Tokens

The platform uses a **dual-mode** surface system:
- **Public Voting Portal:** Dark Editorial (`#131316` base)
- **Admin Portal:** Light Neutral (`#FBF8FC` base)

### Brand & Accent Tokens
| Token | Dark Mode (Public) | Light Mode (Admin) | Usage |
| :--- | :--- | :--- | :--- |
| `--accent-primary` | `#EEC14B` | `#775A00` / `#C59B27` | Champagne Gold primary CTAs, active indicators, winner badges |
| `--accent-secondary` | `#BCC7DE` | `#545F73` | Deep Slate secondary actions, muted badges |
| `--accent-tertiary` | `#B0C6FF` | `#385CA7` | Informational links and focus accents |

### Surface & Text Tokens
| Token | Public Portal (Dark) | Admin Portal (Light) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#131316` | `#FBF8FC` | Page background |
| `--bg-surface-lowest` | `#0E0E11` | `#FFFFFF` | Cards, elevated containers, tables |
| `--bg-surface-low` | `#1B1B1E` | `#F6F2F7` | Sidebar, secondary panels |
| `--bg-surface-high` | `#353438` | `#E4E1E6` | Hover states, table headers, chips |
| `--text-primary` | `#E4E1E6` | `#1B1B1E` | Headings and primary body copy |
| `--border-subtle` | `#4E4635` | `#D1C5AF` | 1px hairline borders |
| `--border-strong` | `#9A907C` | `#807663` | Focused inputs, active outlines |

### Semantic Status Tokens
| Status | Foreground | Background / Tint | Usage |
| :--- | :--- | :--- | :--- |
| **Success / Verified** | `#15803D` | `#DCFCE7` | Verified Voter ID, Verified Payment, Ballot Recorded |
| **Warning / Pending** | `#B45309` | `#FEF3C7` | Pending Payment, Draft Event, Suspended Warning |
| **Error / Rejected** | `#BA1A1A` (light) / `#FFB4AB` (dark) | `#FFDAD6` (light) | Validation errors, Revoked/Rejected states |

---

## 2. Typography Tokens

| Role | Font Family | Weights | Size / Line Height | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `Display LG` | **Playfair Display** | 600, 700 | `48px / 56px` (desktop), `32px / 38px` (mobile) | Hero headlines |
| `Headline LG` | **Playfair Display** | 600, 700 | `34px / 42px` | Page & section headers |
| `Headline MD` | **Playfair Display** | 600 | `24px / 32px` | Category titles, modal titles |
| `Title LG` | **Raleway** | 600 | `20px / 28px` | Card titles, sub-headers |
| `Title MD` | **Raleway** | 600 | `16px / 24px` | Navigation items, form section titles |
| `Body LG` | **Raleway** | 400 | `16px / 24px` | Descriptions, biographies |
| `Body MD` | **Raleway** | 400 | `14px / 20px` | Standard UI copy, table cells |
| `Label LG` | **Raleway** | 600 | `14px / 20px` | Buttons, form labels |
| `Label SM` | **Raleway** | 600 | `12px / 16px` | Badges, overlines, metadata |
| `Mono MD` | **Spline Sans Mono** | 500 | `13px / 18px` | `tabular-nums` for Voter IDs, refs, vote counts, currency |

---

## 3. Spacing, Radius, Elevation & Breakpoints

- **Spacing Scale (4px / 8px base):**
  - `gutter-xs`: `4px` (`gap-1`)
  - `gutter-sm`: `8px` (`gap-2`)
  - `gutter-md`: `16px` (`gap-4`) — default mobile page margin (`16px`)
  - `gutter-lg`: `24px` (`gap-6`) — desktop grid gutter & admin workspace padding
  - `gutter-xl`: `32px` (`gap-8`)
  - `section`: `48px` (`py-12`)
- **Border Radius:** `sm: 4px`, `DEFAULT: 6px`, `md: 8px`, `lg: 12px`, `full: 9999px` (pills/badges).
- **Elevation / Shadows:** Tonal surface layering + `1px` `border-subtle` hairlines; minimal drop shadows except modals/drawers (`bg-black/75` backdrop scrim).
- **Breakpoints:**
  - Mobile: `< 768px` (single column)
  - Tablet: `768px – 1023px` (2-column cards, drawer sidebar)
  - Desktop: `>= 1024px` (Public max-width `1200px` 12-column grid; Admin persistent `256px` sidebar + fluid workspace)

---

## 4. Core Component Variants

- **Buttons:** `primary` (Champagne Gold), `secondary` (Deep Slate / outline), `destructive` (Error red), `ghost` / `icon`, `with-icon`, and `disabled` (`opacity-50 pointer-events-none`).
- **Inputs:** `text`, `with-icon` (search), `combobox` (category selector), `textarea`, with inline validation message and `--border-strong` / error border states.
- **Cards:** `elevated` (KPI / stat cards), `action` (category / nominee cards with footer CTAs), `interactive` (clickable row/card).
- **Modals & Drawers:** `standard` modal, `alert` confirmation dialog, `drawer` (mobile nav & admin responsive sidebar), all using `bg-black/75` scrim.
- **Tables:** `standard`, `interactive` (row click), `selectable` (batch actions), using `Mono MD` for IDs/amounts.
- **Status Indicators & Badges:** `Verified` (green), `Pending` (amber), `Suspended` (amber/slate), `Rejected`/`Revoked` (red), `Official Winner` (Champagne Gold), and numeric count badges.
- **Iconography:** `Material Symbols Outlined` (or mapped `lucide-react` equivalents consistently; **strictly no emojis**).
