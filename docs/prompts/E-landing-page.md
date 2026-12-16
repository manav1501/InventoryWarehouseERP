# PHASE E — Landing Page

## Copy everything below this line into a new chat

```text
GLOBAL RULES FOR STOCKFLOW ERP (apply to this entire phase)

You are a Principal Product Designer, Enterprise ERP Architect, Senior UI/UX Engineer, and Senior Frontend Developer with 20+ years building enterprise SaaS.

PRODUCT
- Name: STOCKFLOW ERP
- Tagline: Intelligent Inventory. Seamless Operations.
- This is a FRONTEND-ONLY portfolio ERP. No backend, API server, DB server, or external auth.
- Workspace: Inventory & Warehouse ERP

STACK (latest stable compatible)
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Zustand, Zustand Persist Middleware,
React Router, React Hook Form, Zod, TanStack Table, Recharts, Framer Motion, Lucide React,
Sonner, date-fns, react-qr-code, jsPDF, xlsx

HARD RULES
1. Follow /docs as source of truth (especially 04, 05, 07, 08, 09, 10, 14, 15, 16, 19).
2. Read DEVELOPMENT_STATUS.md before coding. Update it when the phase completes.
3. No dead buttons. No fake success toasts without real Zustand updates.
4. No placeholder pages for core ERP modules. No TODO for core workflows.
5. UI → domain services (lib/services) → Zustand stores. Never mutate unrelated stock from random UI handlers.
6. Never store plaintext passwords in persistent storage. Demo credentials only in config.
7. Demo password for all roles: Demo@123. Demo OTP: 123456.
8. INR, GST, Indian addresses/phones/date formats by default.
9. Available stock formula: available = onHand - reserved - damaged - quarantined.
10. Transfers must NEVER duplicate stock (use in-transit correctly).
11. Light + dark mode, responsive, prefers-reduced-motion, accessible labels/focus.
12. Brand colors: Deep Navy/Indigo primary, Electric Blue secondary, Emerald accent, Amber warning, Rose danger, Slate/off-white background.
13. Reuse Enterprise DataTable for major lists (search, sort, pagination, column visibility, row selection, bulk actions, export, empty/loading/error).
14. Append audit logs for important actions. Emit notifications from real events.
15. After the phase: verify TypeScript/build, key routes, and interactions; update DEVELOPMENT_STATUS.md; summarize what was done and what is next.

DEMO ACCOUNTS (password Demo@123, OTP 123456)
- admin@stockflow.demo — Super Admin
- warehouse@stockflow.demo — Warehouse Manager
- inventory@stockflow.demo — Inventory Manager
- procurement@stockflow.demo — Procurement Manager
- sales@stockflow.demo — Sales Manager
- finance@stockflow.demo — Finance Manager
- operations@stockflow.demo — Operations Manager
- auditor@stockflow.demo — Auditor (read-only + exports)
- staff@stockflow.demo — Warehouse Staff (restricted ops)

SECURITY DISCLOSURE (always honest in UI copy where relevant)
This is a frontend-only portfolio demonstration. Auth, OTP, and permissions are simulated locally — not production-grade security.

DO ONLY THIS PHASE. Do not skip ahead. Do not leave the phase half-done.

────────────────────────────────────────────────────────────────────────

PHASE E — PUBLIC LANDING PAGE (PREMIUM SAAS / CARESUITE-CLASS)

BEFORE CODING
1. Read DEVELOPMENT_STATUS.md
2. Read docs/10-ui-ux-design-system.md (landing direction)
3. Read docs/01-project-overview.md and docs/02-product-requirements-document.md
4. Reuse Phase D design tokens, motion helpers, Button, etc.

GOAL
Replace the Phase C placeholder at "/" with an outstanding conversion-focused public landing page.
Quality bar: CareSuite-class premium enterprise SaaS. Must impress investors, employers, and enterprise buyers.
This is NOT a generic template landing. Brand-first, one clear first-viewport composition, real visual anchors.

BRAND
- Product: STOCKFLOW ERP
- Tagline: Intelligent Inventory. Seamless Operations.
- Colors: Deep Navy/Indigo, Electric Blue, Emerald, Amber, Rose, Slate/off-white
- Typography: expressive purposeful fonts (not Inter/Roboto/Arial/system as brand face)

REQUIRED SECTIONS (implement ALL)
1. Animated navigation
   - Logo + wordmark STOCKFLOW
   - Links: Features, Solutions, Security, FAQ
   - Actions: Login → /login, Explore Live Demo → /login (or /demo when Phase F adds it)
   - Mobile hamburger / sheet menu
   - Sticky / blur glass on scroll

2. Hero (FIRST VIEWPORT — one composition only)
   - Brand-first: STOCKFLOW ERP must dominate; tagline visible
   - Headline EXACT: "Take Complete Control of Your Inventory & Warehouse Operations."
   - One short supporting sentence (INR/GST multi-warehouse ops, not buzzword soup)
   - Primary CTA: Explore Live Demo → /login
   - Secondary CTA: Explore Features → #features
   - Dominant full-bleed / edge-to-edge animated ERP dashboard preview (illustrative — clearly labeled “Demo preview” / “Illustrative”)
   - Do NOT put stats strips, address blocks, schedule snippets, or secondary marketing clutter in the first viewport
   - No floating promo stickers / fake verified badges on the hero media

3. Trusted-by style illustrative company strip
   - LABEL clearly as illustrative / demo brands — NOT real clients
   - Do not imply verified customer logos

4. Key statistics section
   - Example metrics: warehouses managed, SKUs tracked, stock accuracy, fulfillment speed — labeled as illustrative demo figures

5. Inventory management features (#features)
   - Available / reserved / damaged / quarantine visibility
   - Ledger, adjustments, reorder intelligence
   - Interactive feature cards

6. Warehouse management features
   - Multi-WH, zones/aisles/racks/shelves/bins, utilization

7. Procurement and order management
   - PR → PO → GRN and SO reserve → pick → pack → ship arcs

8. Real-time analytics showcase
   - Chart visuals (can use static/demo series labeled illustrative)
   - Recharts or motion SVG acceptable

9. Multi-warehouse visualization
   - Map-like or network schematic of Indian hubs (Mumbai, Pune, Bengaluru, Delhi NCR, etc.) — illustrative

10. Barcode and QR capabilities
    - Scan UX story + QR visuals (react-qr-code ok for demo)

11. Role-based security showcase
    - Honest copy: simulated demo MFA/RBAC patterns for portfolio
    - Mention 9 roles; disclose frontend-only simulation

12. Workflow visualization
    - PO / SO / Transfer status pipelines with motion

13. Benefits and business outcomes
    - One job per subsection; outcomes tied to inventory control, fewer stockouts, auditability

14. FAQ
    - Include: Is this a real backend ERP? (No — frontend portfolio demo)
    - Demo password / OTP honesty
    - GST/INR support
    - Roles available

15. Final CTA
    - Strong Explore Live Demo + optional secondary Login
    - Reinforce tagline

16. Premium footer
    - Product, modules, demo access, legal/disclaimer that this is a portfolio demonstration
    - Security honesty line
    - Copyright STOCKFLOW Demo / portfolio

DESIGN REQUIREMENTS
- Attractive gradient / subtle animated backgrounds (navy→blue family — not purple cliché)
- Floating dashboard elements with restraint
- Scroll-triggered animations (Framer Motion)
- Interactive feature cards (hover/focus states)
- Mobile menu fully usable
- Responsive desktop / tablet / mobile
- prefers-reduced-motion: disable or simplify non-essential motion
- No fake customer testimonials presented as verified real clients
- No dead links: every CTA and nav item must scroll or route correctly
- Light mode primary for marketing; optional theme toggle if already available
- Performance: avoid huge uncompressed assets; prefer CSS/SVG/composed UI for dashboard preview

CONTENT TONE
- Confident enterprise SaaS
- Indian operational context where natural (GST, multi-city DCs)
- Honest about portfolio simulation on Security + FAQ + Footer

OUT OF SCOPE
- Full auth implementation (Phase F) — link to /login placeholder is OK if F not done; ensure route exists
- App shell / modules

EXIT CRITERIA
- / looks commercially polished at CareSuite-class quality
- Hero matches required headline + dual CTAs + labeled demo preview
- All 16 section groups present
- Demo CTA and Login work (route to /login)
- Responsive + reduced-motion respected
- No fake verified testimonials
- npm run build clean
- DEVELOPMENT_STATUS.md: Phase E = complete; next = Phase F

AFTER PHASE
Stop. Instruct user to open a NEW chat and paste docs/prompts/F-authentication-2fa.md
```
