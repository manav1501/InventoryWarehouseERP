import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createId } from '@/lib/id'
import type { PasswordResetToken, Session } from '@/types'

/** Demo sessions stay signed in until explicit logout (no overnight expiry). */
const SESSION_TTL_MS = 100 * 365.25 * 24 * 60 * 60 * 1000
const OTP_TTL_MS = 5 * 60 * 1000
const REMEMBER_DAYS = 14
const RESET_TTL_MS = 30 * 60 * 1000

export interface RememberedDevice {
  userId: string
  expiresAt: string
}

interface AuthStore {
  session: Session | null
  otpAttempts: number
  otpIssuedAt: string | null
  otpExpiresAt: string | null
  rememberedDevices: RememberedDevice[]
  resetTokens: PasswordResetToken[]
  beginSession: (userId: string, opts?: { skipMfa?: boolean }) => void
  issueOtp: () => void
  verifyMfa: (opts?: { rememberDevice?: boolean }) => void
  failOtp: () => void
  resetOtpAttempts: () => void
  completeProfile: () => void
  logout: () => void
  touchLogin: () => void
  clearRememberedDevice: (userId: string) => void
  issuePasswordReset: (input: { userId: string; email: string }) => PasswordResetToken
  consumePasswordReset: (token: string) => PasswordResetToken | null
  peekPasswordReset: (token: string) => PasswordResetToken | null
}

function pruneDevices(devices: RememberedDevice[]) {
  const now = Date.now()
  return devices.filter((d) => new Date(d.expiresAt).getTime() > now)
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      session: null,
      otpAttempts: 0,
      otpIssuedAt: null,
      otpExpiresAt: null,
      rememberedDevices: [],
      resetTokens: [],
      beginSession: (userId, opts) => {
        const remembered = pruneDevices(get().rememberedDevices).some((d) => d.userId === userId)
        const skipMfa = Boolean(opts?.skipMfa || remembered)
        const now = Date.now()
        set({
          otpAttempts: 0,
          otpIssuedAt: skipMfa ? null : new Date(now).toISOString(),
          otpExpiresAt: skipMfa ? null : new Date(now + OTP_TTL_MS).toISOString(),
          rememberedDevices: pruneDevices(get().rememberedDevices),
          session: {
            userId,
            token: createId('ses'),
            mfaVerified: skipMfa,
            rememberedDevice: skipMfa,
            profileComplete: false,
            createdAt: new Date(now).toISOString(),
            expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
          },
        })
      },
      issueOtp: () => {
        const now = Date.now()
        set({
          otpAttempts: 0,
          otpIssuedAt: new Date(now).toISOString(),
          otpExpiresAt: new Date(now + OTP_TTL_MS).toISOString(),
        })
      },
      verifyMfa: (opts) => {
        const session = get().session
        if (!session) return
        let rememberedDevices = pruneDevices(get().rememberedDevices)
        if (opts?.rememberDevice) {
          rememberedDevices = [
            ...rememberedDevices.filter((d) => d.userId !== session.userId),
            {
              userId: session.userId,
              expiresAt: new Date(Date.now() + REMEMBER_DAYS * 24 * 60 * 60 * 1000).toISOString(),
            },
          ]
        }
        set({
          rememberedDevices,
          otpAttempts: 0,
          otpIssuedAt: null,
          otpExpiresAt: null,
          session: {
            ...session,
            mfaVerified: true,
            rememberedDevice: Boolean(opts?.rememberDevice || session.rememberedDevice),
          },
        })
      },
      failOtp: () => set((state) => ({ otpAttempts: state.otpAttempts + 1 })),
      resetOtpAttempts: () => set({ otpAttempts: 0 }),
      completeProfile: () =>
        set((state) =>
          state.session ? { session: { ...state.session, profileComplete: true } } : state,
        ),
      logout: () =>
        set({
          session: null,
          otpAttempts: 0,
          otpIssuedAt: null,
          otpExpiresAt: null,
        }),
      touchLogin: () =>
        set((state) =>
          state.session
            ? { session: { ...state.session, expiresAt: new Date(Date.now() + SESSION_TTL_MS).toISOString() } }
            : state,
        ),
      clearRememberedDevice: (userId) =>
        set((state) => ({
          rememberedDevices: state.rememberedDevices.filter((d) => d.userId !== userId),
        })),
      issuePasswordReset: ({ userId, email }) => {
        const now = Date.now()
        const row: PasswordResetToken = {
          token: createId('rst'),
          userId,
          email: email.trim().toLowerCase(),
          expiresAt: new Date(now + RESET_TTL_MS).toISOString(),
          usedAt: null,
          createdAt: new Date(now).toISOString(),
        }
        set((state) => ({
          resetTokens: [
            row,
            ...state.resetTokens.filter((t) => t.userId !== userId && !t.usedAt && new Date(t.expiresAt).getTime() > now),
          ].slice(0, 20),
        }))
        return row
      },
      peekPasswordReset: (token) => {
        const now = Date.now()
        const row = get().resetTokens.find((t) => t.token === token)
        if (!row || row.usedAt || new Date(row.expiresAt).getTime() <= now) return null
        return row
      },
      consumePasswordReset: (token) => {
        const row = get().peekPasswordReset(token)
        if (!row) return null
        const usedAt = new Date().toISOString()
        set((state) => ({
          resetTokens: state.resetTokens.map((t) => (t.token === token ? { ...t, usedAt } : t)),
        }))
        return { ...row, usedAt }
      },
    }),
    {
      name: 'sf-auth',
      partialize: (state) => ({
        session: state.session
          ? {
              userId: state.session.userId,
              token: state.session.token,
              mfaVerified: state.session.mfaVerified,
              expiresAt: state.session.expiresAt,
              createdAt: state.session.createdAt,
              rememberedDevice: state.session.rememberedDevice,
              profileComplete: state.session.profileComplete,
            }
          : null,
        rememberedDevices: state.rememberedDevices,
        resetTokens: state.resetTokens,
        // Never persist OTP codes or attempt counters as secrets.
      }),
      // Revive sessions that were saved under the old 12-hour TTL.
      onRehydrateStorage: () => (state) => {
        if (!state?.session) return
        const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString()
        state.session = { ...state.session, expiresAt }
        // Persist the bump so a later boot does not re-hit the old expiry.
        queue Promise.resolve().then(() => {
          const current = useAuthStore.getState().session
          if (!current) return
          useAuthStore.setState({ session: { ...current, expiresAt } })
        })
      },
    },
  ),
)

export function sessionExpired(session: Session | null) {
  if (!session) return false
  return new Date(session.expiresAt).getTime() <= Date.now()
}

export function otpExpired() {
  const expiresAt = useAuthStore.getState().otpExpiresAt
  if (!expiresAt) return true
  return new Date(expiresAt).getTime() <= Date.now()
}

export function hasRememberedDevice(userId: string) {
  return pruneDevices(useAuthStore.getState().rememberedDevices).some((d) => d.userId === userId)
}
