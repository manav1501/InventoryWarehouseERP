# 10 — UI/UX Design System

**Product:** STOCKFLOW ERP  
**Tagline:** Intelligent Inventory. Seamless Operations.  
**Context:** Premium enterprise SaaS · INR/GST · React frontend

This document defines brand tokens, typography, spacing, components, motion, layout, and landing-page direction for STOCKFLOW ERP.

**Inspiration (not copies):** SAP Fiori · NetSuite · Dynamics 365 · Odoo · Zoho Inventory · Cin7 · Shopify Admin — clarity, density control, and operational hierarchy without cloning any vendor skin.

---

## 1. Design Principles

1. **Operational clarity** — Dense tables and forms stay scannable; color encodes status, not decoration.
2. **Brand-first marketing, product-first app** — Landing is expressive; app shell is restrained and trustworthy.
3. **One job per surface** — Avoid dashboard clutter on transactional screens.
4. **Motion with purpose** — Entrances and state changes; never constant noise.
5. **Accessible enterprise** — Contrast, focus rings, keyboard, `prefers-reduced-motion`.
6. **Illustrative honesty** — Demo charts/KPIs labeled as sample/illustrative where needed; no fake “verified” testimonials.

---

## 2. Brand Color Tokens

### 2.1 Core palette (directional)

| Role | Name | Light hex (ref) | Notes |
|------|------|-----------------|-------|
| Primary | Deep Navy / Indigo | `#0B1F3A` → `#132A4A` | App chrome, primary text on light, sidebar |
| Secondary | Electric Blue | `#2F6BFF` | Links, focus, secondary buttons, chart accent |
| Accent | Emerald | `#0F9F6E` | Success, positive deltas, “in stock” |
| Warning | Amber | `#D97706` | Low stock, pending approval |
| Danger | Rose | `#E11D48` | Errors, destructive, stockouts |
| Background | Neutral Slate / Off-white | `#F5F7FA` / `#EEF1F6` | App canvas |
| Surface | White / elevated | `#FFFFFF` | Panels, tables |
| Border | Slate | `#D6DCE6` | Hairlines |

Avoid default AI clichés: purple-on-white gradients, cream+terracotta editorial, broadsheet newspaper layouts, glow-heavy dark neon.

### 2.2 CSS variables (light)

```css
:root {
  /* Brand */
  --sf-primary: #0b1f3a;
  --sf-primary-hover: #132a4a;
  --sf-primary-foreground: #f8fafc;
  --sf-secondary: #2f6bff;
  --sf-secondary-hover: #1f56e5;
  --sf-accent: #0f9f6e;
  --sf-warning: #d97706;
  --sf-danger: #e11d48;

  /* Neutrals */
  --sf-bg: #f5f7fa;
  --sf-bg-muted: #eef1f6;
  --sf-surface: #ffffff;
  --sf-surface-elevated: #ffffff;
  --sf-border: #d6dce6;
  --sf-border-strong: #b8c0ce;
  --sf-text: #0b1f3a;
  --sf-text-secondary: #5b6b7c;
  --sf-text-muted: #8492a6;
  --sf-text-inverse: #f8fafc;

  /* Focus */
  --sf-ring: color-mix(in srgb, var(--sf-secondary) 55%, white);
  --sf-ring-offset: var(--sf-bg);

  /* Overlay */
  --sf-overlay: rgb(11 31 58 / 45%);
  --sf-glass: rgb(255 255 255 / 72%);
  --sf-glass-border: rgb(255 255 255 / 40%);
}
```

### 2.3 CSS variables (dark)

```css
[data-theme='dark'] {
  --sf-primary: #93b4ff;
  --sf-primary-hover: #b4c9ff;
  --sf-primary-foreground: #0b1f3a;
  --sf-secondary: #5b8cff;
  --sf-secondary-hover: #7aa3ff;
  --sf-accent: #34d399;
  --sf-warning: #fbbf24;
  --sf-danger: #fb7185;

  --sf-bg: #0a121f;
  --sf-bg-muted: #111a2b;
  --sf-surface: #121c2e;
  --sf-surface-elevated: #182338;
  --sf-border: #243247;
  --sf-border-strong: #33465f;
  --sf-text: #e8eef7;
  --sf-text-secondary: #a8b6c8;
  --sf-text-muted: #7d8da3;
  --sf-text-inverse: #0b1f3a;

  --sf-overlay: rgb(0 0 0 / 55%);
  --sf-glass: rgb(18 28 46 / 75%);
  --sf-glass-border: rgb(255 255 255 / 8%);
}
```

Theme via `data-theme="light" | "dark"` on `<html>`, driven by `settingsStore`.

---

## 3. Typography

**Do not use Inter, Roboto, Arial, or system UI as the primary brand face.**

### Recommended pairs (web-available)

| Role | Font | Fallback stack | Use |
|------|------|----------------|-----|
| **UI / Sans** | **Geist Sans** (or **Satoshi** if self-hosted) | `'Geist Sans', 'Satoshi', 'DM Sans', ui-sans-serif, sans-serif` | App chrome, tables, forms, buttons |
| **Display / Serif** | **Source Serif 4** (or **Fraunces** for landing only) | `'Source Serif 4', 'Iowan Old Style', Georgia, serif` | Landing headline, report titles, empty-state titles |
| **Mono** | **Geist Mono** / **IBM Plex Mono** | `'Geist Mono', ui-monospace, monospace` | SKUs, GSTIN, IDs, ledger qty |

### Scale

| Token | Size | Weight | Line height |
|-------|------|--------|-------------|
| `--sf-text-xs` | 12px | 400/500 | 1.4 |
| `--sf-text-sm` | 13px | 400/500 | 1.45 |
| `--sf-text-base` | 14px | 400 | 1.5 |
| `--sf-text-md` | 16px | 400/500 | 1.5 |
| `--sf-text-lg` | 18px | 500 | 1.4 |
| `--sf-text-xl` | 22px | 600 | 1.3 |
| `--sf-text-2xl` | 28px | 600 | 1.25 |
| `--sf-text-3xl` | 36px | 600 | 1.2 |
| `--sf-text-hero` | clamp(40px, 6vw, 64px) | 600 serif | 1.1 |

App default body: **14px** Geist/Satoshi for enterprise density. Landing hero uses serif display.

---

## 4. Spacing, Radius, Shadows, Glass

### Spacing scale (4px base)

```text
0, 1 (4), 2 (8), 3 (12), 4 (16), 5 (20), 6 (24), 8 (32), 10 (40), 12 (48), 16 (64)
```

CSS: `--sf-space-1` … `--sf-space-16`.

### Radius

| Token | Value | Use |
|-------|-------|-----|
| `--sf-radius-sm` | 6px | Inputs, badges |
| `--sf-radius-md` | 10px | Buttons, menu items |
| `--sf-radius-lg` | 14px | Cards/panels (use sparingly in app) |
| `--sf-radius-xl` | 20px | Landing media frames only |
| `--sf-radius-pill` | 999px | **Avoid** as default; status dots ok |

Prefer modest radius — enterprise, not consumer candy.

### Shadows

```css
--sf-shadow-sm: 0 1px 2px rgb(11 31 58 / 6%);
--sf-shadow-md: 0 4px 16px rgb(11 31 58 / 8%);
--sf-shadow-lg: 0 12px 40px rgb(11 31 58 / 12%);
```

Dark theme: softer, lower-opacity luminous borders over heavy shadows.

### Glass

Use sparingly on landing topbar / modal overlays:

```css
.sf-glass {
  background: var(--sf-glass);
  border: 1px solid var(--sf-glass-border);
  backdrop-filter: blur(12px);
}
```

Respect `prefers-reduced-transparency` by falling back to solid surface.

---

## 5. Status Badges & Chart Palette

### Status badge colors

| Status family | Bg (light) | Text | Examples |
|---------------|------------|------|----------|
| Neutral / Draft | `#E8EEF5` | `#3A4A5C` | Draft, Closed |
| Info / Open | `#E3ECFF` | `#1E4FD6` | Ordered, Confirmed |
| Progress | `#E0F2FE` | `#0369A1` | In Transit, Picking |
| Success | `#D1FAE5` | `#047857` | Received, Delivered, Posted |
| Warning | `#FEF3C7` | `#B45309` | Pending Approval, Low stock |
| Danger | `#FFE4E6` | `#BE123C` | Rejected, Stockout, Overdue |
| Special / Quarantine | `#F3E8FF` | `#6B21A8` | Quarantine, Recall *(muted violet, not primary brand)* |

Badge component: small padding, `--sf-radius-sm`, semibold 12px, optional leading status dot.

### Chart palette

Ordered categorical:

1. Electric Blue `#2F6BFF`  
2. Emerald `#0F9F6E`  
3. Amber `#D97706`  
4. Deep Navy `#0B1F3A`  
5. Cyan `#0891B2`  
6. Rose `#E11D48`  
7. Slate `#64748B`  
8. Teal `#0D9488`

Sequential (inventory heat): navy → blue → cyan → emerald.  
Always provide non-color cues (patterns/labels) for critical series.

---

## 6. Components

Implementation intent: headless primitives (Radix) + Tailwind token classes, or shadcn-style wrappers themed to STOCKFLOW tokens.

### 6.1 Button

| Variant | Use |
|---------|-----|
| `primary` | Main CTA (navy fill) |
| `secondary` | Electric blue outline/fill soft |
| `ghost` | Toolbar |
| `destructive` | Delete / void |
| `link` | Inline |

Sizes: `sm` `md` `lg`. Loading spinner replaces label width-stable. Icon+label common in toolbars.

### 6.2 Input / Select / Textarea

- Height 36px compact / 40px comfortable (density setting).
- Clear focus ring using `--sf-ring`.
- Prefix/suffix slots for ₹, %, UOM.
- Inline error text below; `aria-invalid`.

**Select:** Radix select or combobox for long lists (products, parties).

### 6.3 Dialog / Drawer / Sheet

| Type | When |
|------|------|
| **Dialog** | Confirms, short forms, MFA, destructive confirm |
| **Drawer** (right) | Detail peek, notifications, quick edit |
| **Sheet** | Mobile-friendly filters / create on small screens |

Escape + overlay click dismiss (except destructive irreversible without confirm). Focus trap mandatory.

### 6.4 Tabs

Underline or subtle segmented control. URL-synced via `?tab=` when content is shareable.

### 6.5 Table (TanStack Table)

Enterprise defaults:
- Sticky header
- Column resize/reorder optional
- Sort, filter, pagination
- Row selection + bulk actions bar
- Compact row height (~36–40px) in `compact` density
- Numeric columns right-aligned (qty, INR)
- Empty → `EmptyState`
- Loading → `Skeleton` rows

### 6.6 KPI Card

- Used on Overview **and** module headers sparingly.
- Structure: label, value, optional delta, optional sparkline.
- **Not cards-for-decoration** — only for metrics that drive decisions.
- Avoid stacking many KPI cards above transactional tables (max 4–6 on dashboard).

### 6.7 Chart wrappers

- Recharts or Visx wrapped as `<SfChart type="line|bar|donut" … />`.
- Shared tooltip, legend, empty & loading states.
- Currency formatting `en-IN`.

### 6.8 EmptyState

Illustration (simple line warehouse motif) + title (serif optional) + one sentence + primary CTA. No fake stats.

### 6.9 Skeleton

Match layout geometry (table rows, KPI blocks). Pulse opacity gentle.

### 6.10 Badge

See status colors. Variants: `status`, `count`, `outline`.

### 6.11 Command Palette

cmdk · `Ctrl/Cmd+K` · grouped commands · keyboard nav · permission-filtered. Glass panel optional on landing; solid elevated in app.

### 6.12 Sidebar

- Collapsible to icon rail.
- Nested accordion groups per IA.
- Active state: left accent bar + muted blue/navy fill.
- Width: ~240px expanded / ~68px collapsed.

### 6.13 Topbar

- Breadcrumbs (desktop)
- Global search
- Command trigger
- Notifications
- Warehouse context switcher
- User menu (persona, theme, logout)

### 6.14 Form patterns

- Single column preferred for create wizards; two-column for dense masters on wide screens.
- Section headings + short helper text.
- Sticky footer actions: Cancel / Save draft / Submit.
- Unsaved changes guard (router blocker).
- Money fields: INR formatting on blur; store number.

### 6.15 Toast (Sonner)

- Position: top-right (app) / bottom (mobile).
- Types: success, error, info, warning.
- Action button optional (“View PO”).
- Do not duplicate critical errors that already appear inline — toast for async/system outcomes.

---

## 7. Motion (Framer Motion)

### Guidelines

| Do | Don’t |
|----|-------|
| 150–280ms UI transitions | Endless loops on dashboard |
| Ease `easeOut` for entrances | Spring bounce on every table row |
| Animate presence for modals/drawers | Parallax overload in app shell |
| Stagger **≤ 6** children on landing | Stagger 50 KPI tiles |

### Presets

```ts
// Reference presets — not application code dump
fadeUp = { initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.22 } }
pageFade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.18 } }
sidebarSpring = { type: 'spring', stiffness: 380, damping: 36 }
modalScale = { initial: { opacity: 0, scale: 0.98 }, animate: { opacity: 1, scale: 1 } }
```

### Surfaces

- **Page:** mild fade on route change.
- **Sidebar:** width spring; labels fade when expanding.
- **Modal/Drawer:** overlay fade + panel slide/scale.
- **Charts:** once-on-view bar/line draw; disable when reduced motion.

### `prefers-reduced-motion`

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

Framer: respect `useReducedMotion()` — snap to final state.

---

## 8. Layout & Responsive Breakpoints

| Breakpoint | Width | Behavior |
|------------|-------|----------|
| `sm` | 640 | Forms stack; sheets for filters |
| `md` | 768 | Two-column forms start |
| `lg` | 1024 | Sidebar persistent; tables full |
| `xl` | 1280 | Comfortable multi-pane |
| `2xl` | 1536 | Wide dashboards / reports |

**App frame**
- Collapsible sidebar + topbar + scrollable main (`min-w-0`).
- Content max width optional for settings (~960px); lists use full width.
- Dense enterprise tables: horizontal scroll over squashing columns; pin first column (SKU/name) when possible.

**Mobile**
- Sidebar → off-canvas drawer.
- Topbar compact.
- Primary create actions in floating or header button.

---

## 9. Landing Page Design Direction

**Goal:** Premium SaaS first viewport that could not belong to another brand after removing nav.

### Hero composition rules (hard)

First viewport contains **only**:
1. **Brand** — STOCKFLOW as hero-level signal (wordmark + logomark), not a tiny nav-only mark  
2. **One headline** — e.g. reinforcing tagline territory without overpowering the brand  
3. **One short supporting sentence** — Intelligent Inventory. Seamless Operations. (or expansion)  
4. **One CTA group** — Try Demo · Sign in  
5. **One dominant visual** — full-bleed / edge-to-edge animated dashboard preview (not inset card collage)

**Avoid in hero:** stats strips, fake testimonials, schedule widgets, address blocks, floating promo stickers, multi-card feature grids, pill clusters.

### Visual direction

- Deep navy atmospheric gradient + subtle grid/warehouse geometry (secondary to product UI preview).
- Animated dashboard preview (Framer): soft pan/ ken-burns **or** UI mock with restrained metric ticks — labeled **“Illustrative preview”**.
- Secondary sections below fold: Modules, GST/INR-ready operations, Workflow strip (PO→GRN→Stock / SO→Ship), Security/demo note, Final CTA.
- Testimonials: if used, clearly **illustrative quotes** — never presented as verified customers.

### Typography on landing

- Brand + headline: Source Serif 4 / Fraunces  
- Body + UI chrome: Geist / Satoshi  
- Motion: brand fade, headline fade-up, CTA fade, preview float — **2–3 intentional motions**, not more.

---

## 10. App Visual Language vs Landing

| Surface | Density | Color | Motion |
|---------|---------|-------|--------|
| Landing | Airy, expressive | Navy + electric accents, glass | Deliberate, cinematic lite |
| App | Dense, calm | Slate bg, white surfaces, status color | Fast, minimal |

Do not carry landing glassmorphism into every ERP panel.

---

## 11. Iconography & Imagery

- Icon set: **Lucide** (consistent stroke) — avoid emoji in product UI.
- Product empty states: custom simple SVG illustrations in navy/blue/emerald.
- Prefer real warehouse/product context imagery only if licensed; otherwise UI mockups.

---

## 12. Content & Localization Tone

- Indian enterprise English; show **₹** with `en-IN`.
- GSTIN, HSN/SAC, state codes in forms.
- Dates: DD MMM YYYY preference in UI (configurable).
- Errors: specific and actionable (“Available qty is 12 in WH-BLR-01”).

---

## 13. Accessibility Checklist

- [ ] Contrast ≥ WCAG AA for text/status badges  
- [ ] Visible focus rings on all interactive elements  
- [ ] Dialog/drawer focus trap + return focus  
- [ ] Tables navigable; sort buttons labeled  
- [ ] Toasts dual-presented with `aria-live`  
- [ ] Reduced motion honored  
- [ ] Non-color status indicators (icon/text)

---

## 14. Implementation Notes

- Define tokens in `src/styles/tokens.css` (or Tailwind theme extension mapping to `--sf-*`).
- Component library under `src/components/ui/*`.
- Domain composites under `src/components/domain/*` (e.g. `StockStatusBadge`, `Money`).
- Dark mode: toggle updates `data-theme` + persists in `settingsStore`.

---

## 15. Acceptance Checklist

- [ ] CSS variables cover light/dark brand roles.  
- [ ] Primary fonts are not Inter/Roboto/Arial/system.  
- [ ] TanStack tables support dense enterprise use.  
- [ ] Command palette + sidebar match IA.  
- [ ] Sonner toasts wired for service results.  
- [ ] Motion presets + reduced-motion path documented in code.  
- [ ] Landing hero follows brand-first single-composition rules.  
- [ ] Illustrative content labeled; no fake verified testimonials.

---

## Related Documents

- [06 — Information Architecture](./06-information-architecture.md)
- [07 — User Flows and Workflows](./07-user-flows-and-workflows.md)
- [08 — Database and Data Model](./08-database-and-data-model.md)
- [09 — Zustand State Management](./09-zustand-state-management.md)
