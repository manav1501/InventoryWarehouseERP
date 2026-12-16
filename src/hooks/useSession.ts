import { useEffect, useState } from 'react'
import { buildSeed } from '@/seed'
import { useAuthStore } from '@/stores/authStore'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

const HYDRATION_TIMEOUT_MS = 2500

function storesHydrated() {
  return [useDomainStore, useAuthStore, useSettingsStore].every((store) => store.persist.hasHydrated())
}

/** Recover if persist rehydration stalls (corrupt / huge localStorage). */
function forceDomainReady() {
  try {
    if (!useDomainStore.persist.hasHydrated() || !useDomainStore.getState().hasHydrated) {
      localStorage.removeItem('stockflow:domain')
      useDomainStore.getState().replaceAll(buildSeed())
      useDomainStore.getState().setHasHydrated(true)
    }
  } catch {
    try {
      useDomainStore.getState().setHasHydrated(true)
    } catch {
      /* ignore */
    }
  }
  try {
    useAuthStore.persist.rehydrate()
  } catch {
    /* ignore */
  }
  try {
    useSettingsStore.persist.rehydrate()
  } catch {
    /* ignore */
  }
}

export function useHydrated() {
  const [ready, setReady] = useState(() => (typeof window === 'undefined' ? false : storesHydrated()))

  useEffect(() => {
    if (ready) return

    const check = () => {
      if (storesHydrated()) setReady(true)
    }

    const unsubs = [useDomainStore, useAuthStore, useSettingsStore].map((store) => store.persist.onFinishHydration(check))
    check()

    // Never trap visitors on the boot splash — fail open after a short wait.
    const timer = window.setTimeout(() => {
      if (!storesHydrated()) forceDomainReady()
      setReady(true)
    }, HYDRATION_TIMEOUT_MS)

    return () => {
      unsubs.forEach((unsub) => unsub())
      window.clearTimeout(timer)
    }
  }, [ready])

  return ready
}

export function useCurrentUser() {
  const session = useAuthStore((s) => s.session)
  const users = useDomainStore((s) => s.data.users)
  if (!session?.mfaVerified) return null
  return users.find((u) => u.id === session.userId && !u.deletedAt) ?? null
}
