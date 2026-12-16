import type { ReactNode } from 'react'
import { EmptyState } from '@/components/common/chrome'
import { Button } from '@/components/ui/button'
import {
  AuthFormSkeleton,
  CardSkeleton,
  DashboardSkeleton,
  DetailSkeleton,
  FormSkeleton,
  HeaderSkeleton,
  ImageSkeleton,
  InlineLoader,
  KpiSkeleton,
  LoadingSkeleton,
  NavStripSkeleton,
  PageReady,
  PageSkeleton,
  RoutePageSkeleton,
  TableSkeleton,
} from '@/components/common/skeletons'

export { EmptyState }
export {
  AuthFormSkeleton,
  CardSkeleton,
  DashboardSkeleton,
  DetailSkeleton,
  FormSkeleton,
  HeaderSkeleton,
  ImageSkeleton,
  InlineLoader,
  KpiSkeleton,
  LoadingSkeleton,
  NavStripSkeleton,
  PageReady,
  PageSkeleton,
  RoutePageSkeleton,
  TableSkeleton,
}

export function ErrorState({ title = 'Something went wrong', body, onRetry }: { title?: string; body: string; onRetry?: () => void }) {
  return (
    <div className="rounded-[14px] border border-danger/30 bg-card px-4 py-10 text-center sm:px-6 sm:text-left">
      <h2 className="text-lg font-semibold text-danger">{title}</h2>
      <p className="mt-1 text-sm text-secondary-text">{body}</p>
      {onRetry ? (
        <Button className="mt-4" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}

export function SectionHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-secondary-text">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}
