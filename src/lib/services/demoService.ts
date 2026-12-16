import { buildSeed } from '@/seed'
import { clearSeedCache, useDomainStore } from '@/stores/domainStore'

/**
 * Restores deterministic seed into the persisted domain store.
 * Clears dirty demo edits; does not wipe auth session (sign-out separately if needed).
 */
export function resetDemoData() {
  clearSeedCache()
  useDomainStore.getState().replaceAll(buildSeed())
  return useDomainStore.getState().data
}

export const demoService = {
  resetDemoData,
  buildSeed,
}
