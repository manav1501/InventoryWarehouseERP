# STOCKFLOW ERP — Interview Demo Walkthrough

**Audience:** hiring manager / client  
**Length:** ~6–8 minutes  
**Credentials:** any persona · password `Demo@123` · OTP `123456`  
**Recommended role:** Super Admin (`admin@stockflow.demo`)

---

## 0. Setup (30s)

- `npm run dev` → open `/`
- Prefer a clean seed: if the browser was used before, plan to reset at the end (or Settings → Demo → `RESET` first)

---

## 1. Landing (45s)

**Say:** “This is a frontend-only portfolio ERP — no API server. Brand first, Indian multi-warehouse demo company.”

**Show:**

- Hero: **STOCKFLOW** + tagline *Intelligent Inventory. Seamless Operations.*
- Illustrative preview card labeled demo / not a live customer
- “Illustrative brands · not real clients” strip
- Security FAQ or footer disclosure

**Click:** Explore Live Demo

---

## 2. Auth & RBAC (60s)

**Show:**

- Nine persona cards → pick Super Admin (or fill login)
- Password `Demo@123` → OTP `123456`
- Optional profile setup → land on `/app`

**Say:** “Auth and MFA are simulated. Nine roles filter the sidebar and gate mutations in services.”

**Optional:** open a second browser profile as Auditor — show view-only (no create on sales/procurement).

---

## 3. Executive dashboard (45s)

**Show:**

- Live KPIs from Zustand (value, low stock, open PO/SO)
- Charts respond to warehouse / date filters
- Theme toggle light ↔ dark

**Say:** “Charts and KPIs are selectors over the same seed — not hard-coded mocks.”

---

## 4. Cross-module stock truth (2–3 min)

### A. Purchase receive

1. Procurement → open an **ordered / approved** PO  
2. Partial receive one line → note GRN + on-hand increase  
3. Mention audit / notification side effects  

### B. Transfer integrity

1. Transfers → **approved** transfer → Dispatch  
2. Say: “Source on-hand drops; destination does not rise until receive — in-transit lives on the document.”  
3. Receive (or show discrepancy write-off if short)  

### C. Sales ship (or cancel)

1. Sales → **confirmed** SO → Reserve → Pick → Pack → Ship  
2. Or Reserve → Cancel → reserved qty released  

**Say:** “`available = onHand − reserved − damaged − quarantined`.”

---

## 5. Insights & polish (60s)

- Reports → pick inventory or sales → filter → **CSV** (mention XLSX/PDF)  
- Ctrl/⌘K command palette → jump to Audit or Inventory  
- Notifications center → mark read / dismiss  
- Audit log → filter by module/action  

---

## 6. Close (30s)

- Settings → Demo → type `RESET` → dashboard returns to seed baseline  
- Reminder: portfolio only — illustrative GSTIN, simulated security  

**Optional closer:** “Happy to go deeper on FIFO/WAC valuation, batch recall, or Staff vs Auditor RBAC.”

---

## Talking points cheat sheet

| Topic | Line |
|-------|------|
| Stack | React, TypeScript, Vite, Zustand persist, TanStack Table, Recharts, Framer Motion |
| Why frontend-only | Interviewable demo without infra; domain rules still enforced in services |
| Stock rule | Available buckets + transfer non-duplication |
| Testing | Vitest on seed FKs, RBAC, PO/SO/transfer/returns workflows |
| Limits | Single-line create forms; invites not sign-inable; finance mostly view/export |
