import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

type ModuleMap = Record<string, unknown>

/**
 * Vite HMR / stale chunk URLs often surface as "Failed to fetch dynamically imported module".
 * Retry once, then force a full reload so the next navigation gets fresh module graphs.
 */
export function lazyRetry<T extends ComponentType<unknown>>(
  factory: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory()
    } catch (first) {
      await new Promise((r) => setTimeout(r, 120))
      try {
        return await factory()
      } catch {
        if (typeof window !== 'undefined' && !sessionStorage.getItem('sf-lazy-reload')) {
          sessionStorage.setItem('sf-lazy-reload', '1')
          window.location.reload()
        }
        throw first
      }
    }
  })
}

export function lazyNamed<T extends ModuleMap, K extends keyof T>(
  loader: () => Promise<T>,
  name: K,
): LazyExoticComponent<ComponentType<unknown>> {
  return lazyRetry(() =>
    loader().then((mod) => {
      const Comp = mod[name]
      if (!Comp) throw new Error(`Export "${String(name)}" missing from module`)
      return { default: Comp as ComponentType<unknown> }
    }),
  )
}
