# PHASE I2 — Products & SKU Management

## Copy everything below this line into a new chat

```text
GLOBAL RULES FOR STOCKFLOW ERP (apply to this entire phase)

You are a Principal Product Designer, Enterprise ERP Architect, Senior UI/UX Engineer, and Senior Frontend Developer with 20+ years building enterprise SaaS.

PRODUCT
- Name: STOCKFLOW ERP
- Tagline: Intelligent Inventory. Seamless Operations.
- FRONTEND-ONLY portfolio ERP. No backend, API server, DB server, or external auth.

STACK
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Zustand + Persist, React Router,
React Hook Form, Zod, TanStack Table, Recharts, Framer Motion, Lucide React,
Sonner, date-fns, react-qr-code, jsPDF, xlsx

HARD RULES
1. Follow /docs as source of truth (especially 04, 05, 07, 08, 09, 10, 14, 15, 16, 19).
2. Read DEVELOPMENT_STATUS.md before coding. Update it when this phase completes.
3. No dead buttons. No fake success toasts without real Zustand updates.
4. No placeholder pages for core ERP modules. No TODO for core workflows.
5. UI → domain services (lib/services) → Zustand stores. Never mutate stock from random UI handlers.
6. Never store plaintext passwords in persistent storage. Demo credentials only in config.
7. Demo password for all roles: Demo@123. Demo OTP: 123456.
8. INR, GST, Indian addresses/phones/date formats by default.
9. Available stock formula: available = onHand - reserved - damaged - quarantined.
10. Transfers must NEVER duplicate stock (use in-transit correctly).
11. Light + dark mode, responsive, prefers-reduced-motion, accessible labels/focus.
12. Brand: Deep Navy/Indigo primary, Electric Blue secondary, Emerald accent, Amber warning, Rose danger, Slate/off-white background.
13. Reuse Enterprise DataTable for major lists (search, sort, pagination, column visibility, row selection, bulk actions, export, empty/loading/error).
14. Append audit logs for important actions. Emit notifications from real events.
15. Enforce RBAC on every action (sidebar, routes, buttons, row/bulk actions, approvals).
16. After the phase: verify TypeScript/build, key routes, interactions; update DEVELOPMENT_STATUS.md; summarize done + next.

SECURITY DISCLOSURE (honest in UI where relevant)
This is a frontend-only portfolio demonstration. Auth, OTP, and permissions are simulated locally — not production-grade security.

DO ONLY THIS PHASE. Do not skip ahead. Do not leave the phase half-done.

---

PHASE I2 — MODULE: PRODUCT AND SKU MANAGEMENT

Prerequisites: I1 complete (Settings, Users, Audit, Notifications available).
Read DEVELOPMENT_STATUS.md and docs/04 (Product module), 08, 09, 11, 14 before coding.
Build a full working product master — not a placeholder.

────────────────────────────────────────
FEATURES (cover ALL)
────────────────────────────────────────
- Product listing / create / edit / delete / soft-deactivate / details page
- SKU: unique case-insensitive; optional auto-generation helper
- Barcode generation + display (store barcode string; show printable preview)
- QR code generation + display via react-qr-code (encode SKU / product URL)
- Categories + subcategories (manageable list or nested select from store)
- Brands (manageable list from store)
- Units of measurement (PCS, KG, LTR, BOX, etc. — align with Settings UOM)
- Product variants (size/color/attribute options with optional child SKUs or variant rows)
- Product images (local demo upload → object URL / base64; gallery on detail)
- Rich descriptions (short + long)
- Pricing: cost price, selling price (INR); optional MRP
- Stock planning: min stock, max stock, reorder point (reorderLevel), reorder quantity
- Tax configuration: GST %, HSN/SAC code (prefill from Settings defaults)
- Supplier mapping (link one or more suppliers; preferred supplier)
- Warehouse-specific stock view on product detail (read from inventory store)
- Tracking flags: batch tracking, serial tracking, expiry tracking
- Product status: Active / Inactive / Discontinued
- Import / export CSV and XLSX (xlsx library); validate rows; report row errors
- Bulk update (status, category, brand, reorder levels on selected rows)
- Product duplication (clone with new unique SKU)

────────────────────────────────────────
FIELDS (core)
────────────────────────────────────────
id, sku, name, description, categoryId, subcategoryId?, brandId?, uom,
unitCost, unitPrice, mrp?, gstRate, hsnCode, barcode,
reorderLevel, reorderQty, minStock?, maxStock?,
trackBatch, trackSerial, trackExpiry,
status, imageUrls[], supplierIds[], preferredSupplierId?,
variantGroupId? / variants[], createdAt, updatedAt

────────────────────────────────────────
BUSINESS RULES
────────────────────────────────────────
- sku unique case-insensitive; reject duplicates with clear form error
- unitCost ≥ 0, unitPrice ≥ 0, gstRate 0–100
- Inactive/Discontinued SKUs cannot be added to new PO/SO lines
- Delete blocked (or force soft-deactivate) if open PO/SO/Transfer lines reference SKU
- Both trackBatch + trackSerial allowed when product uses batch+serial; enforce consistency in later I8 flows
- Reorder: low stock when onHand ≤ reorderLevel (used by inventory/notifications)

────────────────────────────────────────
UI
────────────────────────────────────────
Routes: /app/products, /app/products/new, /app/products/:id, /app/products/:id/edit
- Enterprise DataTable: global search (name/sku/barcode), filters (category/brand/status/track flags),
  sort, pagination, page size, column visibility, row selection, bulk actions, export,
  status badges, row actions, empty/loading/error
- Create/edit: Dialog or multi-section form/drawer with Zod + React Hook Form
- Detail page: overview, pricing/tax, tracking flags, images, suppliers, stock-by-warehouse, audit snippet
- ConfirmDialog for delete / bulk deactivate / duplicate
- Toast feedback via Sonner

────────────────────────────────────────
CROSS-CUTTING
────────────────────────────────────────
- RBAC: View/Create/Edit/Delete/Export per docs/05 (Inventory Manager + Super Admin full; others View as matrix)
- Audit on create / update / delete / bulk / import
- Notifications optional on create; low-stock alerts use reorderLevel when inventory exists
- Products must be selectable from shared productsStore for inventory, procurement, and sales selectors

EXIT CRITERIA
- Full CRUD + duplicate + bulk + import/export work and persist
- Unique SKU enforced; QR/barcode visible on detail
- Tracking flags and GST/INR fields saved correctly
- Products available to other module selectors via shared Zustand store
- Enterprise DataTable meets global list UX standard
- npm run build passes for this phase’s routes

Update DEVELOPMENT_STATUS.md: mark I2 complete; next = I3 Warehouses & Locations.
```
