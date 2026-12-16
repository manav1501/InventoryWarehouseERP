import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Skeleton } from '@/components/ui/primitives'
import { cn } from '@/lib/cn'

function Bone({ className }: { className?: string }) {
  return <Skeleton className={cn('sf-skeleton rounded-md bg-muted', className)} />
}

function Frame({ children, className, label = 'Loading' }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div className={cn('sf-stack sf-skeleton-page', className)} role="status" aria-live="polite" aria-busy aria-label={label}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

/** Matches elevated PageHeader surface */
export function HeaderSkeleton({ withActions = true }: { withActions?: boolean }) {
  return (
    <header className="sf-surface sf-surface--lg relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/35 to-transparent" aria-hidden />
      <div className="sf-surface-pad relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2.5">
          <Bone className="h-3 w-24" />
          <Bone className="h-8 w-56 max-w-full" />
          <Bone className="h-4 w-full max-w-lg" />
        </div>
        {withActions ? (
          <div className="flex gap-2">
            <Bone className="h-9 w-24 rounded-[10px]" />
            <Bone className="h-9 w-28 rounded-[10px]" />
          </div>
        ) : null}
      </div>
    </header>
  )
}

/** Section tab strip (CatalogNav / StockNav style) */
export function NavStripSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="sf-surface flex flex-wrap gap-1.5 p-1.5 sm:p-2">
      {Array.from({ length: count }).map((_, i) => (
        <Bone key={i} className="h-9 w-[5.5rem] rounded-[10px]" />
      ))}
    </div>
  )
}

/** KPI / metric card strip */
export function KpiSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className={cn(
        'sf-kpi-grid grid gap-[var(--sf-stack-tight)] sm:grid-cols-2',
        count >= 4 && 'xl:grid-cols-4',
        count >= 6 && '2xl:grid-cols-6',
      )}
    >
      {Array.from({ length: count }).map((_, i) => (
        <article key={i} className="sf-surface relative flex min-h-[7.5rem] flex-col overflow-hidden px-4 py-4">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/25 to-transparent" aria-hidden />
          <Bone className="h-3 w-20" />
          <Bone className="mt-3 h-7 w-28" />
          <Bone className="mt-auto h-3 w-24 pt-3" />
        </article>
      ))}
    </div>
  )
}

/** Card / chart panel */
export function CardSkeleton({ className, tall }: { className?: string; tall?: boolean }) {
  return (
    <div className={cn('sf-surface overflow-hidden', className)}>
      <div className="border-b border-border/80 px-4 py-3 sm:px-5">
        <Bone className="h-4 w-36" />
        <Bone className="mt-2 h-3 w-48 max-w-full" />
      </div>
      <div className="p-4 sm:p-5">
        <Bone className={cn('w-full rounded-[12px]', tall ? 'h-56' : 'h-40')} />
      </div>
    </div>
  )
}

/** Image / media placeholder */
export function ImageSkeleton({ className, ratio = 'aspect-video' }: { className?: string; ratio?: string }) {
  return <Bone className={cn('w-full rounded-[12px]', ratio, className)} />
}

/** Form field grid */
export function FormSkeleton({ fields = 6 }: { fields?: number }) {
  return (
    <div className="sf-surface sf-surface-pad">
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: fields }).map((_, i) => (
          <div key={i} className={cn('space-y-2', i === fields - 1 && fields % 2 === 1 && 'sm:col-span-2')}>
            <Bone className="h-3 w-24" />
            <Bone className="h-[var(--control)] w-full rounded-[12px]" />
          </div>
        ))}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Bone className="h-9 w-24 rounded-[10px]" />
        <Bone className="h-9 w-28 rounded-[10px]" />
      </div>
    </div>
  )
}

/** Dense data table matching DataTable chrome */
export function TableSkeleton({ rows = 8, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="sf-surface sf-surface--lg overflow-hidden">
      <div className="flex items-center gap-2.5 overflow-x-auto border-b border-border/80 px-4 py-3.5 sm:px-5">
        <Bone className="h-9 w-[min(100%,18rem)] min-w-[12rem] shrink-0 rounded-[12px]" />
        <Bone className="h-9 w-28 shrink-0 rounded-[12px]" />
        <Bone className="h-9 w-24 shrink-0 rounded-[12px]" />
        <div className="ml-auto flex shrink-0 gap-2">
          <Bone className="h-8 w-20 rounded-[10px]" />
          <Bone className="h-8 w-14 rounded-[10px]" />
          <Bone className="h-8 w-16 rounded-[10px]" />
        </div>
      </div>
      <div className="overflow-auto">
        <div className="min-w-[320px] lg:min-w-[720px]">
          <div
            className="grid gap-0 border-b border-border bg-muted/40 px-4 py-3"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, i) => (
              <Bone key={i} className="h-3 w-16" />
            ))}
          </div>
          {Array.from({ length: rows }).map((_, r) => (
            <div
              key={r}
              className="grid items-center gap-2 border-b border-border/80 px-4 last:border-0"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, height: 'var(--row)' }}
            >
              {Array.from({ length: cols }).map((_, c) => (
                <Bone key={c} className={cn('h-3', c === 0 ? 'w-24' : 'w-16')} />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-border/80 bg-muted/25 px-4 py-3 sm:px-5">
        <Bone className="h-3 w-32" />
        <div className="flex gap-2">
          <Bone className="h-8 w-20 rounded-[10px]" />
          <Bone className="h-8 w-16 rounded-[10px]" />
        </div>
      </div>
    </div>
  )
}

/** Detail page: header + side meta + body */
export function DetailSkeleton() {
  return (
    <Frame label="Loading record">
      <Bone className="h-4 w-28" />
      <HeaderSkeleton />
      <KpiSkeleton count={4} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="sf-stack">
          <CardSkeleton />
          <TableSkeleton rows={5} cols={4} />
        </div>
        <div className="sf-stack-tight">
          <div className="sf-surface sf-surface-pad space-y-3">
            <Bone className="h-4 w-28" />
            <Bone className="mx-auto h-32 w-32 rounded-[12px]" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-[83%]" />
          </div>
          <div className="sf-surface sf-surface-pad space-y-3">
            <Bone className="h-4 w-24" />
            <Bone className="h-3 w-full" />
            <Bone className="h-3 w-[66%]" />
            <Bone className="h-9 w-full rounded-[10px]" />
          </div>
        </div>
      </div>
    </Frame>
  )
}

/** Dashboard-style module load */
export function DashboardSkeleton() {
  return (
    <Frame label="Loading dashboard">
      <HeaderSkeleton />
      <div className="sf-surface sf-surface--lg overflow-hidden">
        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-4">
            <Bone className="h-6 w-40 rounded-full" />
            <Bone className="h-10 w-48" />
            <Bone className="h-4 w-full max-w-md" />
            <div className="flex gap-2 pt-2">
              <Bone className="h-9 w-24 rounded-[10px]" />
              <Bone className="h-9 w-28 rounded-[10px]" />
            </div>
          </div>
          <Bone className="h-40 w-full rounded-[14px] lg:h-full" />
        </div>
      </div>
      <KpiSkeleton count={6} />
      <div className="grid gap-4 lg:grid-cols-2">
        <CardSkeleton tall />
        <CardSkeleton tall />
      </div>
    </Frame>
  )
}

export type PageSkeletonVariant = 'list' | 'dashboard' | 'form' | 'detail' | 'table' | 'catalog'

/** Default list/module page (header + nav + KPIs + table) */
export function PageSkeleton({
  variant = 'list',
  kpis = 4,
  rows = 8,
  withNav = true,
}: {
  variant?: PageSkeletonVariant
  kpis?: number
  rows?: number
  withNav?: boolean
}) {
  if (variant === 'dashboard') return <DashboardSkeleton />
  if (variant === 'form') {
    return (
      <Frame label="Loading form">
        <Bone className="h-4 w-28" />
        <HeaderSkeleton withActions={false} />
        <FormSkeleton />
      </Frame>
    )
  }
  if (variant === 'detail') return <DetailSkeleton />
  if (variant === 'table') {
    return (
      <Frame label="Loading table">
        <HeaderSkeleton />
        <TableSkeleton rows={rows} />
      </Frame>
    )
  }
  if (variant === 'catalog') {
    return (
      <Frame label="Loading catalog">
        <HeaderSkeleton />
        {withNav ? <NavStripSkeleton count={4} /> : null}
        <KpiSkeleton count={kpis} />
        <TableSkeleton rows={rows} cols={6} />
      </Frame>
    )
  }
  return (
    <Frame label="Loading module">
      <HeaderSkeleton />
      {withNav ? <NavStripSkeleton /> : null}
      <KpiSkeleton count={kpis} />
      <TableSkeleton rows={rows} />
    </Frame>
  )
}

/** Infer skeleton layout from the current app route */
export function skeletonVariantForPath(pathname: string): PageSkeletonVariant {
  if (pathname === '/app' || pathname.endsWith('/app/')) return 'dashboard'
  if (/\/(new|invite|edit)(\/|$)/.test(pathname) || pathname.includes('/adjustments/new')) return 'form'
  if (/\/app\/(products|categories|brands|uom)(\/|$)/.test(pathname) && !/\/(new|edit)/.test(pathname)) {
    if (/\/products\/[^/]+$/.test(pathname)) return 'detail'
    return 'catalog'
  }
  if (/\/app\/inventory(\/|$)/.test(pathname)) {
    if (/\/cycle-counts\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/(warehouses|locations)(\/|$)/.test(pathname)) {
    if (/\/warehouses\/new(\/|$)/.test(pathname) || /\/warehouses\/[^/]+\/edit$/.test(pathname)) return 'form'
    if (/\/warehouses\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/transfers(\/|$)/.test(pathname)) {
    if (/\/transfers\/new(\/|$)/.test(pathname)) return 'form'
    if (/\/transfers\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/procurement(\/|$)/.test(pathname)) {
    if (/\/orders\/new(\/|$)/.test(pathname)) return 'form'
    if (/\/orders\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/(suppliers|customers)(\/|$)/.test(pathname)) {
    if (/\/(new|edit)(\/|$)/.test(pathname)) return 'form'
    if (/\/(suppliers|customers)\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/sales(\/|$)/.test(pathname)) {
    if (/\/orders\/new(\/|$)/.test(pathname)) return 'form'
    if (/\/orders\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/returns(\/|$)/.test(pathname)) {
    if (/\/returns\/new(\/|$)/.test(pathname)) return 'form'
    if (/\/returns\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/(batches|serials)(\/|$)/.test(pathname)) return 'list'
  if (/\/app\/barcode(\/|$)/.test(pathname)) return 'list'
  if (/\/app\/finance(\/|$)/.test(pathname)) {
    if (/\/finance\/invoices\/[^/]+$/.test(pathname)) return 'detail'
    if (pathname.replace(/\/$/, '') === '/app/finance') return 'dashboard'
    return 'list'
  }
  if (/\/app\/reports(\/|$)/.test(pathname)) {
    if (/\/reports\/[^/]+$/.test(pathname)) return 'list'
    return 'catalog'
  }
  if (/\/app\/users(\/|$)/.test(pathname)) {
    if (/\/users\/invite(\/|$)/.test(pathname)) return 'form'
    if (/\/users\/[^/]+$/.test(pathname)) return 'detail'
    return 'list'
  }
  if (/\/app\/roles(\/|$)/.test(pathname)) return 'list'
  if (/\/app\/audit(\/|$)/.test(pathname)) return 'list'
  if (/\/app\/(settings|profile)/.test(pathname)) return 'form'
  if (/\/app\/notifications(\/|$)/.test(pathname)) return 'list'
  return 'list'
}

/** Suspense fallback that matches the destination page layout */
export function RoutePageSkeleton() {
  const { pathname } = useLocation()
  const variant = skeletonVariantForPath(pathname)
  const kpis = variant === 'dashboard' ? 6 : variant === 'catalog' || pathname.includes('/inventory') ? 4 : 4
  return <PageSkeleton variant={variant} kpis={kpis} rows={variant === 'detail' ? 5 : 8} />
}

/** Gate content until a ready flag is true (hydration / local async). */
export function PageReady({
  ready,
  variant = 'list',
  children,
}: {
  ready: boolean
  variant?: PageSkeletonVariant
  children: ReactNode
}) {
  if (!ready) return <PageSkeleton variant={variant} />
  return <>{children}</>
}

/** Backward-compatible simple row skeleton */
export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return <TableSkeleton rows={rows} cols={4} />
}

/** Compact inline spinner for buttons / overlays */
export function InlineLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-secondary-text" role="status" aria-live="polite">
      <span className="sf-spinner" aria-hidden />
      <span>{label}</span>
    </span>
  )
}

/** Public auth / marketing form placeholder */
export function AuthFormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <Frame label="Loading sign-in">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="space-y-2 text-center">
          <Bone className="mx-auto h-10 w-36" />
          <Bone className="mx-auto h-4 w-48" />
        </div>
        <div className="sf-surface sf-surface-pad space-y-4">
          {Array.from({ length: fields }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Bone className="h-3 w-20" />
              <Bone className="h-[var(--control)] w-full rounded-[12px]" />
            </div>
          ))}
          <Bone className="h-11 w-full rounded-[12px]" />
        </div>
      </div>
    </Frame>
  )
}
