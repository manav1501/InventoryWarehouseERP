# STOCKFLOW ERP — Phase Prompt Pack

**Product:** STOCKFLOW ERP  
**Tagline:** Intelligent Inventory. Seamless Operations.  
**Mode:** Frontend-only · Zustand + persist · INR / GST / Indian business context

This folder contains **self-contained copy-paste prompts**. Each phase file embeds the Global Rules so you paste **one file** into a **new chat**.

---

## How to use

1. Open a **new chat** for each phase (recommended — keeps context focused).
2. Open the phase file for the step you need.
3. Copy **everything inside the ` ```text ` block** (below the “Copy everything below this line…” heading).
4. Paste into the new chat and let the agent finish until **EXIT CRITERIA** pass.
5. Confirm the agent updated root `DEVELOPMENT_STATUS.md` before starting the next phase.
6. Always start from the first **incomplete** phase listed in `DEVELOPMENT_STATUS.md`.

**Reminder:** Prompt Global Rules are **already embedded** in every phase file. You do **not** need to paste `00-GLOBAL-RULES.md` separately unless you want a rules-only refresher.

---

## Important: where to start

| Situation | Start at |
|-----------|----------|
| Docs already exist in `/docs` (current workspace) | **Phase C** (skip A–B unless rebuilding docs) |
| Rebuilding documentation from scratch | Phase A → Phase B → Phase C … |
| App scaffold already done | First incomplete phase in `DEVELOPMENT_STATUS.md` |

---

## Full paste order (from scratch)

| Step | Phase | File |
|------|-------|------|
| 0 | Global Rules (standalone, optional) | [`00-GLOBAL-RULES.md`](./00-GLOBAL-RULES.md) |
| 1 | A — Analyze repository | [`A-analyze-repository.md`](./A-analyze-repository.md) |
| 2 | B — Documentation *(skip if `/docs` already complete)* | [`B-documentation.md`](./B-documentation.md) |
| 3 | C — Scaffold & dependencies | [`C-scaffold-dependencies.md`](./C-scaffold-dependencies.md) |
| 4 | D — Design system | [`D-design-system.md`](./D-design-system.md) |
| 5 | E — Landing page | [`E-landing-page.md`](./E-landing-page.md) |
| 6 | F — Authentication & 2FA | [`F-authentication-2fa.md`](./F-authentication-2fa.md) |
| 7 | G — Zustand stores & seed | [`G-zustand-seed.md`](./G-zustand-seed.md) |
| 8 | H — App shell & RBAC | [`H-app-shell-rbac.md`](./H-app-shell-rbac.md) |
| 9 | I1 — Settings, users, audit, notifications | [`I1-settings-users-audit-notifications.md`](./I1-settings-users-audit-notifications.md) |
| 10 | I2 — Products & SKU | [`I2-products-sku.md`](./I2-products-sku.md) |
| 11 | I3 — Warehouses & locations | [`I3-warehouses-locations.md`](./I3-warehouses-locations.md) |
| 12 | I4 — Inventory | [`I4-inventory.md`](./I4-inventory.md) |
| 13 | I5 — Suppliers & procurement | [`I5-suppliers-procurement.md`](./I5-suppliers-procurement.md) |
| 14 | I6 — Customers & sales | [`I6-customers-sales.md`](./I6-customers-sales.md) |
| 15 | I7 — Stock transfers | [`I7-stock-transfers.md`](./I7-stock-transfers.md) |
| 16 | I8 — Batch, serial & returns | [`I8-batch-serial-returns.md`](./I8-batch-serial-returns.md) |
| 17 | I9 — Barcode & finance | [`I9-barcode-finance.md`](./I9-barcode-finance.md) |
| 18 | I10 — Executive dashboard | [`I10-executive-dashboard.md`](./I10-executive-dashboard.md) |
| 19 | J — Cross-module domain services | [`J-cross-module-services.md`](./J-cross-module-services.md) |
| 20 | K — Reports & exports | [`K-reports-exports.md`](./K-reports-exports.md) |
| 21 | L — Motion, responsive & a11y | [`L-motion-responsive-a11y.md`](./L-motion-responsive-a11y.md) |
| 22 | M — Full QA & acceptance | [`M-full-qa-acceptance.md`](./M-full-qa-acceptance.md) |
| 23 | N — Portfolio polish *(optional)* | [`N-portfolio-polish-optional.md`](./N-portfolio-polish-optional.md) |

**Typical current-workspace order:** C → D → E → F → G → H → I1…I10 → J → K → L → M → (optional N).

---

## All prompt filenames

### Foundation
- `00-GLOBAL-RULES.md`
- `A-analyze-repository.md`
- `B-documentation.md`
- `C-scaffold-dependencies.md`
- `D-design-system.md`
- `E-landing-page.md`
- `F-authentication-2fa.md`
- `G-zustand-seed.md`
- `H-app-shell-rbac.md`

### Module waves (Phase I)
- `I1-settings-users-audit-notifications.md`
- `I2-products-sku.md`
- `I3-warehouses-locations.md`
- `I4-inventory.md`
- `I5-suppliers-procurement.md`
- `I6-customers-sales.md`
- `I7-stock-transfers.md`
- `I8-batch-serial-returns.md`
- `I9-barcode-finance.md`
- `I10-executive-dashboard.md`

### Hardening → ship
- `J-cross-module-services.md`
- `K-reports-exports.md`
- `L-motion-responsive-a11y.md`
- `M-full-qa-acceptance.md`
- `N-portfolio-polish-optional.md`

### Index
- `README.md` (this file)

---

## Related docs

- Root status: `DEVELOPMENT_STATUS.md`
- Doc map: [`../00-documentation-index.md`](../00-documentation-index.md)
- Combined alternate source: [`../23-phase-wise-prompts-full.md`](../23-phase-wise-prompts-full.md)
- Master implementation prompt: [`../22-master-implementation-prompt.md`](../22-master-implementation-prompt.md)

---

## One-line resume helper

```text
Continue STOCKFLOW ERP. Read DEVELOPMENT_STATUS.md and docs/prompts/README.md.
Paste the next incomplete phase file from docs/prompts/ into a new chat.
Frontend-only. Update DEVELOPMENT_STATUS.md when exit criteria pass.
```
