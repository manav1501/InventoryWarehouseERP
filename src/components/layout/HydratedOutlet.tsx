import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { PageReady, RoutePageSkeleton, skeletonVariantForPath } from '@/components/common/skeletons'
import { PageTransition } from '@/components/layout/PageTransition'
import { useDomainStore } from '@/stores/domainStore'

/** Ensures every app route shows an advanced skeleton until domain hydration + lazy chunk ready. */
export function HydratedOutlet() {
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const { pathname } = useLocation()
  const variant = skeletonVariantForPath(pathname)

  return (
    <PageReady ready={hydrated} variant={variant}>
      <Suspense fallback={<RoutePageSkeleton />}>
        <PageTransition>
          <div className="sf-page">
            <Outlet />
          </div>
        </PageTransition>
      </Suspense>
    </PageReady>
  )
}
