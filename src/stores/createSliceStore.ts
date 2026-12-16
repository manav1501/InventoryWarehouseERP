import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { useDomainStore } from '@/stores/domainStore'
import type { DomainData } from '@/types'

type SliceKeys = keyof DomainData

/**
 * Named domain stores are reactive slices over the single persisted `domainStore`.
 * This keeps FK integrity and one localStorage blob while exposing Phase G store APIs.
 */
export function createSliceStore<K extends SliceKeys, A extends object>(
  keys: readonly K[],
  actions: (
    api: {
      getData: () => DomainData
      patch: (partial: Partial<DomainData>) => void
      setLocal: StoreApi<SliceState<K> & A>['setState']
      getLocal: StoreApi<SliceState<K> & A>['getState']
    },
  ) => A,
): UseBoundStore<StoreApi<SliceState<K> & A>> {
  type State = SliceState<K> & A

  const pick = (data: DomainData): SliceState<K> => {
    const out = {} as SliceState<K>
    for (const key of keys) {
      out[key] = data[key]
    }
    return out
  }

  const useStore = create<State>((set, get) => {
    const base = pick(useDomainStore.getState().data)
    const actionBag = actions({
      getData: () => useDomainStore.getState().data,
      patch: (partial) => useDomainStore.getState().merge(partial),
      setLocal: set,
      getLocal: get,
    })
    return { ...base, ...actionBag }
  })

  useDomainStore.subscribe((state) => {
    useStore.setState(pick(state.data) as Partial<State>)
  })

  return useStore
}

type SliceState<K extends SliceKeys> = { [P in K]: DomainData[P] }
