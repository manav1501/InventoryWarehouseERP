import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { buildSeed } from '@/seed'
import { SEED_VERSION, type DomainData } from '@/types'

const AUDIT_CAP = 5000
const NOTIFICATION_CAP = 500

let seedCache: DomainData | null = null

function getSeed() {
  if (!seedCache) seedCache = buildSeed()
  return seedCache
}

/** Call after demo reset so the next cold start can rebuild deterministically. */
export function clearSeedCache() {
  seedCache = null
}

function capDomain(data: DomainData): DomainData {
  return {
    ...data,
    audit: data.audit.slice(0, AUDIT_CAP),
    notifications: data.notifications.slice(0, NOTIFICATION_CAP),
  }
}

interface DomainStore {
  data: DomainData
  hasHydrated: boolean
  setHasHydrated: (value: boolean) => void
  merge: (partial: Partial<DomainData>) => void
  replaceAll: (data: DomainData) => void
}

export const useDomainStore = create<DomainStore>()(
  persist(
    (set) => ({
      data: getSeed(),
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      merge: (partial) =>
        set((state) => ({
          data: capDomain({ ...state.data, ...partial }),
        })),
      replaceAll: (data) => set({ data: capDomain(data) }),
    }),
    {
      name: 'stockflow:domain',
      version: SEED_VERSION,
      partialize: (state) => ({ data: state.data }),
      migrate: (persisted) => {
        try {
          const bag = persisted as { data?: DomainData } | null
          if (!bag?.data?.meta) return { data: getSeed() }
          if (bag.data.meta.seedVersion !== SEED_VERSION) return { data: getSeed() }
          return { data: capDomain(bag.data) }
        } catch {
          return { data: getSeed() }
        }
      },
      onRehydrateStorage: () => (state, error) => {
        try {
          if (error || !state?.data?.meta) {
            useDomainStore.getState().replaceAll(getSeed())
          } else if (state.data.meta.seedVersion !== SEED_VERSION) {
            useDomainStore.getState().replaceAll(getSeed())
          } else {
            useDomainStore.setState({ data: capDomain(state.data) })
          }
        } catch {
          try {
            localStorage.removeItem('stockflow:domain')
          } catch {
            /* ignore quota / private mode */
          }
          try {
            useDomainStore.setState({ data: getSeed() })
          } catch {
            /* ignore */
          }
        } finally {
          useDomainStore.getState().setHasHydrated(true)
        }
      },
    },
  ),
)
