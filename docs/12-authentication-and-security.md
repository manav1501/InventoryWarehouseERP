# 12 — Authentication and Security

| Attribute | Value |
|-----------|-------|
| **Product** | STOCKFLOW ERP |
| **Tagline** | Intelligent Inventory. Seamless Operations. |
| **Document** | 12 — Authentication and Security |
| **Version** | 1.0 |
| **Status** | Implementation-ready |
| **Scope** | Frontend-only **simulated** auth · portfolio demo |

Cross-references: [05 RBAC](./05-user-roles-and-permissions.md) · [07 Flows](./07-user-flows-and-workflows.md) · [09 Stores](./09-zustand-state-management.md) · [11 Pages](./11-page-and-component-inventory.md)

---

## CRITICAL DISCLOSURE — Read First

> **STOCKFLOW ERP is a portfolio / sales-demo product.**  
> Authentication, MFA/OTP, password reset, and “remember device” are **client-side simulations**.  
> There is **no** real server authentication, **no** real OTP SMS/email delivery, **no** password hashing suitable for production, and **no** cryptographic session tokens issued by a trusted authority.  
> Do **not** use this implementation as a security baseline for a production ERP.  
> Demo password for all roles: `Demo@123` · Demo OTP: `123456`.

This document specifies how the **demo** behaves so implementers build consistent UX while remaining honest on the landing page and security settings screens.

---

## 1. Goals of Demo Auth

| Goal | How achieved |
|------|----------------|
| Show enterprise login + MFA UX | Login → OTP → app shell |
| Nine-role walkthrough | Demo selector auto-fills credentials |
| Persist session across refresh | Zustand `persist` for session metadata only |
| Enforce RBAC in UI | Sidebar, routes, buttons, services |
| Portfolio honesty | Landing + `/settings/security` disclose simulation |

---

## 2. Credential Storage Rules (Non-Negotiable)

| Rule | Detail |
|------|--------|
| **Do NOT persist plaintext passwords** | Never write password strings to `localStorage` / session state |
| **Credentials only in demo config** | Seeded user records may hold a **demo verifier** (e.g. constant compare to `Demo@123` in code, or a non-secret flag `demoPasswordAccepted: true` pattern). Prefer: passwords live only in `src/seed/users.ts` / `src/config/demoAuth.ts` as constants used at login compare time — **not** copied into `authStore` |
| **Session state is separate** | `authStore.session` holds identity + expiry + MFA flags — never password or OTP |
| **OTP not persisted** | Challenge code is ephemeral in memory; accept only `123456` |
| **Reset tokens are fake** | Forgot/reset uses in-memory or short-lived flag; no email |

### Allowed vs forbidden

```
ALLOWED in persist:
  session.userId, roleId, email, displayName, expiresAt,
  mfaVerified, rememberDevice (boolean), status

FORBIDDEN in persist / exports:
  password, passwordPlaintext, otpCode, mfaSecret (real),
  resetToken secrets that look production-grade
```

---

## 3. Demo Accounts

| Role | Email | Password | OTP |
|------|-------|----------|-----|
| Super Admin | `admin@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Manager | `warehouse@stockflow.demo` | `Demo@123` | `123456` |
| Inventory Manager | `inventory@stockflow.demo` | `Demo@123` | `123456` |
| Procurement Manager | `procurement@stockflow.demo` | `Demo@123` | `123456` |
| Sales Manager | `sales@stockflow.demo` | `Demo@123` | `123456` |
| Finance Manager | `finance@stockflow.demo` | `Demo@123` | `123456` |
| Operations Manager | `operations@stockflow.demo` | `Demo@123` | `123456` |
| Auditor | `auditor@stockflow.demo` | `Demo@123` | `123456` |
| Warehouse Staff | `staff@stockflow.demo` | `Demo@123` | `123456` |

Config location (suggested): `src/config/demoAuth.ts` + `src/seed/users.ts`.

---

## 4. Session Shape

```ts
type SessionStatus = 'anonymous' | 'authenticated' | 'mfa' | 'expired'

interface Session {
  userId: string
  email: string
  displayName: string
  roleId: string
  roleKey: string              // e.g. 'super_admin'
  mfaVerified: boolean
  rememberDevice: boolean      // demo flag only
  issuedAt: string             // ISO
  expiresAt: string            // ISO
  lastActiveAt: string         // ISO — updated on navigation / activity
}

interface AuthState {
  session: Session | null
  userId: string | null
  mfaPending: boolean
  status: SessionStatus
  otpExpiresAt: string | null  // ephemeral challenge window
  otpAttempts: number          // ephemeral
  lastError: string | null
  hasHydrated: boolean
  // NEVER: password, otpCode
}
```

**Default session TTL:** 8 hours from `issuedAt` (or 30 days if `rememberDevice` — still demo-only).  
**Idle expiry (optional):** if `now - lastActiveAt > idleLimit` (e.g. 60 min without remember), mark expired.

---

## 5. Auth Flows

### 5.1 Standard login

```
/login
  1. User enters email + password
  2. Client validates non-empty (Zod)
  3. authService.login(email, password)
     - Lookup user in userStore / demo config
     - Compare password to Demo@123 (demo only)
     - On fail → lastError = "Invalid email or password"
     - On success → create Session with mfaVerified=false
       → status = 'mfa', mfaPending = true
       → start OTP window (e.g. 5 minutes)
       → navigate /2fa?redirect=…
  4. Do not navigate to /app until MFA success (all demo users require MFA for consistent UX)
```

**Policy:** All nine demo accounts require 2FA so the MFA UX is always demonstrated. Landing copy must say OTP is simulated.

### 5.2 Demo role picker (auto-fill)

```
/demo
  1. Show 9 DemoRoleCards (name, role, email, short capability blurb)
  2. On select → optional: prefill /login fields OR call authService.demoLogin(personaKey)
  3. demoLogin:
     - Resolves user by persona
     - Skips typing password in UI (password never stored in session)
     - Same MFA branch as login → /2fa
  4. UI may show “Credentials will use Demo@123” as helper text
```

### 5.3 Forgot password (simulation)

```
/forgot-password
  1. Enter email
  2. If email matches a demo user → toast:
     “Demo mode: use Reset with token DEMO-RESET (no email sent).”
  3. If unknown → same generic toast (do not enumerate in a production-like harsh way;
     for demo, slightly helpful message OK: “If this were production, a reset link would be emailed.”)
  4. Navigate CTA → /reset-password?token=DEMO-RESET
```

### 5.4 Reset password (simulation)

```
/reset-password?token=…
  1. Accept token === 'DEMO-RESET' (or issued fake token in sessionStorage for 15 min)
  2. Form: newPassword + confirm (Zod: min length, match)
  3. On submit → toast success:
     “Demo mode: password unchanged. Continue using Demo@123.”
  4. Do NOT write a new password into persisted user records
  5. Navigate → /login
```

### 5.5 2FA OTP

```
/2fa
  Preconditions: mfaPending === true and session partially established

  Display:
  - 6-digit OtpInput
  - Demo hint: “Portfolio demo OTP: 123456” (always visible or behind “Need help?”)
  - Resend OTP button
  - Expiry countdown from otpExpiresAt

  Verify:
  - authService.verifyMfa(code)
  - code === '123456' → mfaVerified=true, mfaPending=false, status='authenticated'
    → navigate redirect || /app
  - else → otpAttempts++, error “Invalid OTP”
  - if otpAttempts >= 5 → soft lock 30s + toast (demo lockout)
  - if now > otpExpiresAt → error “OTP expired — resend”

  Resend:
  - Reset otpExpiresAt (+5 min), otpAttempts optional reset
  - Toast: “Demo OTP resent (still 123456). No SMS/email sent.”
```

### 5.6 Remember device (simulation)

| Behavior | Detail |
|----------|--------|
| Checkbox on `/2fa` or `/login` | “Remember this device (demo)” |
| Effect | `session.rememberDevice = true`; longer `expiresAt` |
| Storage | Boolean on session only — **no** device fingerprinting crypto |
| Honesty | Helper: “Demo only — does not register a trusted device server-side.” |

### 5.7 Session expired

```
Triggers:
  - expiresAt < now on boot or activity check
  - Idle timeout
  - Manual authStore.markExpired()

Behavior:
  - Clear mutable session fields; status = 'expired'
  - Navigate /session-expired
  - CTA → /login (preserve redirect)
  - Do not leave user inside /app with stale permissions
```

### 5.8 Access denied

```
Triggers:
  - Authenticated user hits route without View permission
  - Action forced without verb (deep link)

Behavior:
  - Navigate /access-denied?from=…
  - Show role name + “You don’t have access to this module”
  - CTA → /app (safe home) or previous allowed route
```

### 5.9 Logout

```
authService.logout():
  1. auditStore.append({ action: 'AUTH_LOGOUT', … })  // optional
  2. authStore.clearSession()
  3. Clear ephemeral MFA state
  4. Navigate /login or /
  5. Domain data REMAINS in persist (demo continuity)
     — only Settings → Demo Reset wipes business data
```

### 5.10 Profile setup (optional first-run)

```
/profile-setup
  - Shown once if user.profileComplete === false (seed can set true for all)
  - Fields: displayName, phone (optional), preferredWarehouseId
  - Saves to userStore; never collects real password change that persists differently from Demo@123
```

---

## 6. Route Guards

| Guard | Order | Rule |
|-------|-------|------|
| Hydration gate | 1 | Wait `authStore.hasHydrated` (+ critical stores) |
| Public-only | 2 | If session authenticated + mfaVerified and path in auth pages → redirect `/app` |
| RequireAuth | 3 | No session / anonymous → `/login?redirect=` |
| RequireMfa | 4 | `mfaPending` → `/2fa` |
| Expiry | 5 | Past `expiresAt` → `/session-expired` |
| RequirePermission | 6 | Module View → else `/access-denied` |

Implement as React Router loaders/wrappers or `<RouteGuard>` layout routes (see doc 11).

---

## 7. RBAC Enforcement Layers

Align with [05 — User Roles and Permissions](./05-user-roles-and-permissions.md).

| Layer | Mechanism | Failure UX |
|-------|-----------|------------|
| **1. Sidebar** | Filter nav items lacking `view` | Item omitted |
| **2. Route** | `RequirePermission(module, 'view')` | `/access-denied` |
| **3. Page actions** | `PermissionGate` on Create/Edit/Delete/Approve/Export | Hide or disable + tooltip |
| **4. Service** | `assertPermission` inside `lib/services/*` before mutations | Toast + `Result.err` — **never** silent skip |
| **5. Reports** | Export gated by `reports:export` / report-specific rules | Disable ExportMenu items |
| **6. Settings** | `manage_settings` for demo reset & company mutate | Hide destructive panels |

**Defense in depth:** UI hiding is not enough; services must re-check role verbs because command palette and deep links can invoke actions.

---

## 8. `authService` API (Implementation Contract)

```ts
// lib/services/authService.ts

login(email: string, password: string): Result<void>
demoLogin(personaKey: DemoPersonaKey): Result<void>
verifyMfa(code: string): Result<void>
resendOtp(): Result<void>
requestPasswordReset(email: string): Result<void>   // simulated
resetPassword(token: string, newPassword: string): Result<void>  // simulated no-op persist
logout(): void
touchSession(): void                                 // update lastActiveAt
checkExpiry(): 'ok' | 'expired'
```

All password comparisons happen **inside** the service against demo config — UI never retains password after submit (clear RHF field on success).

---

## 9. Audit Events (Auth)

Append to `auditStore` (no PII secrets):

| Action | When |
|--------|------|
| `AUTH_LOGIN_SUCCESS` | Password accepted (pre-MFA) |
| `AUTH_LOGIN_FAILURE` | Bad credentials (store email only, not password) |
| `AUTH_MFA_SUCCESS` | OTP accepted |
| `AUTH_MFA_FAILURE` | Bad OTP |
| `AUTH_LOGOUT` | Logout |
| `AUTH_SESSION_EXPIRED` | Expiry path |
| `AUTH_ACCESS_DENIED` | Route/service denial |

---

## 10. Landing & In-App Honesty Copy

| Surface | Required messaging |
|---------|-------------------|
| Landing | Dual CTAs; state that live demo uses shared credentials and simulated MFA |
| Login / Demo | “Demo accounts — password `Demo@123`” |
| 2FA | “No SMS/email is sent. Use OTP `123456`.” |
| Forgot / Reset | Explicit “simulation — password remains `Demo@123`” |
| Settings → Security | Portfolio disclosure paragraph + link to this doc concept |

---

## 11. Security Limitations (Portfolio Honesty)

| Limitation | Implication |
|------------|-------------|
| No server | Anyone with DevTools can read/modify Zustand persist |
| Shared password | All roles use `Demo@123` |
| Fixed OTP | MFA is UX theater, not second factor |
| No TLS termination story | Hosting HTTPS is deploy concern only |
| No rate limiting beyond UI soft lock | Trivial to bypass in console |
| No CSRF / XSS hardening beyond React defaults | Not a security product |
| RBAC is client-enforced | Determined attacker can call store actions directly |
| Exports may contain business demo data | Warn before download in sensitive demos |
| “Remember device” | Convenience flag only |

**Recommended footer / settings blurb:**

> STOCKFLOW ERP is a frontend-only demonstration. Authentication and OTP flows are simulated for portfolio purposes and must not be mistaken for production-grade security.

---

## 12. Implementation Checklist

- [ ] `demoAuth.ts` holds credential constants; passwords never in `authStore` persist
- [ ] Login, demo picker, forgot, reset, 2FA, session expired, access denied pages wired
- [ ] MFA required for all demo personas
- [ ] OTP accept only `123456`; resend + expiry + invalid paths implemented
- [ ] Route guards ordered as §6
- [ ] Permission checks in UI **and** services
- [ ] Logout clears session only (not domain seed)
- [ ] Landing + security settings disclose demo nature
- [ ] Audit auth events without secrets

---

## 13. Related Documents

| Doc | Topic |
|-----|-------|
| 05 | Full permission matrix |
| 07 | Login → MFA sequence diagrams |
| 09 | `authStore` / `userStore` shapes |
| 11 | Auth page component inventory |
| 15 | Seeded users |
