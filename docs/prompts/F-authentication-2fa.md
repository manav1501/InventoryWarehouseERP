# PHASE F — Authentication & 2FA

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

PHASE F — AUTHENTICATION AND DEMO 2FA (FRONTEND-ONLY)

BEFORE CODING
1. Read DEVELOPMENT_STATUS.md
2. Read docs/12-authentication-and-security.md (primary)
3. Read docs/05-user-roles-and-permissions.md
4. Read docs/07-user-flows-and-workflows.md (auth flows)
5. Reuse Phase D form primitives + Phase E brand polish on auth chrome

GOAL
Implement complete simulated authentication UX so all 9 demo roles can login → OTP → enter /app.
Honest portfolio disclosure on every auth screen.

PAGES / SCREENS (all functional simulations)
1. /login — email + password, validation (Zod + RHF), link to demo picker, forgot password, disclosure banner
2. /demo — Demo account selection with attractive role cards that auto-fill email + password (or call demoLogin)
3. /forgot-password — request reset simulation (toast + fake “email sent”)
4. /reset-password?token=… — set new password simulation (demo-only; does not claim real email delivery)
5. /2fa — Six-digit OTP challenge
6. Profile setup (lightweight post-login optional/completable screen or modal — name/avatar preference ok)
7. /session-expired — idle/expiry experience with CTA to login
8. /access-denied — insufficient permission experience (wire now; RBAC enforcement deepens in Phase H)

ALL 9 DEMO ACCOUNTS (password for ALL: Demo@123 | OTP for ALL: 123456)

| Role                 | Email                         |
|----------------------|-------------------------------|
| Super Admin          | admin@stockflow.demo          |
| Warehouse Manager    | warehouse@stockflow.demo      |
| Inventory Manager    | inventory@stockflow.demo      |
| Procurement Manager  | procurement@stockflow.demo    |
| Sales Manager        | sales@stockflow.demo          |
| Finance Manager      | finance@stockflow.demo        |
| Operations Manager   | operations@stockflow.demo     |
| Auditor              | auditor@stockflow.demo        |
| Warehouse Staff      | staff@stockflow.demo          |

Config location suggestion: src/config/demoAuth.ts (+ seed users later in Phase G). Credentials must NOT be written to persist storage as plaintext passwords.

2FA SIMULATION DETAILS (implement ALL)
- After successful password check, navigate to /2fa (do NOT enter /app yet)
- All nine demo accounts require MFA for consistent UX
- Demo OTP: 123456 only
- OTP input: 6 digit, paste-friendly, accessible
- Resend OTP simulation (cooldown timer, toast “OTP resent (demo)”)
- OTP expiration simulation (e.g. 5-minute window; show expired state + resend)
- Verification loading state
- Invalid OTP state (increment attempts; clear messaging)
- Lockout soft-limit optional (e.g. after N failures require resend) — still demo-only
- Successful verification → status authenticated + mfaVerified → enter /app (honor ?redirect=)
- Remember-device simulation:
  - Checkbox “Remember this device”
  - Persist boolean flag + device key in localStorage
  - If rememberDevice for same browser key, skip OTP next login (still disclose simulation)
- Never persist the OTP code itself

AUTH ARCHITECTURE
- authService in lib/services/authService.ts orchestrates login / demoLogin / verifyMfa / logout
- authStore (Zustand + persist) with partialize excluding secrets
- Suggested session fields: userId, email, displayName, roleId/roleKey, mfaVerified, rememberDevice, issuedAt, expiresAt, lastActiveAt
- Status: anonymous | authenticated | mfa | expired
- Default session TTL: 8 hours (or longer if rememberDevice — still demo)
- On boot: if expiresAt past → session-expired / clear session
- Append audit-friendly login/logout events if auditStore stub exists; otherwise queue for Phase G/I1

SECURITY RULES (NON-NEGOTIABLE)
- Credentials only in demo/config (not persisted as plaintext passwords)
- Persist session/token-like demo state only
- Show clear portfolio security disclosure on login + 2FA + demo picker
- Password compare is client-side demo only against Demo@123
- Do not claim production security anywhere in UI copy

ROUTING
- Protected /app/* requires authenticated + 2FA-verified session (unless remember-device skip applies after password)
- Unauthenticated users hitting /app → /login?redirect=…
- Authenticated+verified users hitting /login → /app
- Landing CTAs already pointing to /login must keep working
- Wire /demo from landing or login (“Choose demo role”)

UX QUALITY
- Match brand (navy/indigo, electric blue accents)
- Role cards show role name, email, short capability blurb
- Helper text: “Demo password: Demo@123 · Demo OTP: 123456”
- Sonner toasts for errors/success
- No dead buttons

OUT OF SCOPE
- Full sidebar RBAC matrix UI (Phase H) — Access Denied page can exist
- Domain seed users table fullness (Phase G) — minimal demo user map in config is enough now
- Module pages

EXIT CRITERIA
- All 9 roles: login → OTP 123456 → land in /app shell placeholder
- Demo picker auto-fills / demoLogin works
- Forgot + reset flows work as simulations
- Remember-device skip works and is labeled as demo
- Passwords/OTP never in persist storage
- npm run build clean
- DEVELOPMENT_STATUS.md: Phase F = complete; next = Phase G

AFTER PHASE
Stop. Instruct user to open a NEW chat and paste docs/prompts/G-zustand-seed.md
```
