import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import {
  PageSkeleton,
  TableSkeleton,
  FormSkeleton,
  KpiSkeleton,
  DashboardSkeleton,
  DetailSkeleton,
  RoutePageSkeleton,
  skeletonVariantForPath,
} from '@/components/common/skeletons'

describe('Skeleton loaders', () => {
  it('renders layout-accurate page skeleton with accessible status', () => {
    render(<PageSkeleton variant="list" />)
    expect(screen.getByRole('status', { name: /loading module/i })).toBeInTheDocument()
  })

  it('renders dashboard, form, detail, table, catalog, and kpi variants', () => {
    const { rerender } = render(<DashboardSkeleton />)
    expect(screen.getByRole('status', { name: /loading dashboard/i })).toBeInTheDocument()

    rerender(<DetailSkeleton />)
    expect(screen.getByRole('status', { name: /loading record/i })).toBeInTheDocument()

    rerender(<FormSkeleton fields={4} />)
    expect(document.querySelectorAll('.sf-skeleton').length).toBeGreaterThan(4)

    rerender(<TableSkeleton rows={3} cols={3} />)
    expect(document.querySelectorAll('.sf-skeleton').length).toBeGreaterThan(6)

    rerender(<KpiSkeleton count={4} />)
    expect(document.querySelector('.sf-kpi-grid')).toBeTruthy()

    rerender(<PageSkeleton variant="catalog" />)
    expect(screen.getByRole('status', { name: /loading catalog/i })).toBeInTheDocument()
  })

  it('maps routes to skeleton variants', () => {
    expect(skeletonVariantForPath('/app')).toBe('dashboard')
    expect(skeletonVariantForPath('/app/products')).toBe('catalog')
    expect(skeletonVariantForPath('/app/products/new')).toBe('form')
    expect(skeletonVariantForPath('/app/products/p1')).toBe('detail')
    expect(skeletonVariantForPath('/app/inventory')).toBe('list')
    expect(skeletonVariantForPath('/app/warehouses')).toBe('list')
    expect(skeletonVariantForPath('/app/locations')).toBe('list')
    expect(skeletonVariantForPath('/app/warehouses/new')).toBe('form')
    expect(skeletonVariantForPath('/app/warehouses/w1')).toBe('detail')
    expect(skeletonVariantForPath('/app/settings')).toBe('form')
  })

  it('renders route-aware suspense fallback', () => {
    render(
      <MemoryRouter initialEntries={['/app/inventory']}>
        <RoutePageSkeleton />
      </MemoryRouter>,
    )
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
