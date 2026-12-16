import { describe, expect, it } from 'vitest'

/** Ensures every lazy route module resolves — catches broken imports before the browser does. */
const LOADERS: Array<[string, () => Promise<unknown>]> = [
  ['dashboard', () => import('@/modules/dashboard/DashboardPage')],
  ['products', () => import('@/modules/products/CatalogPages')],
  ['inventory', () => import('@/modules/inventory/StockPages')],
  ['warehouses', () => import('@/modules/warehouses/WarehousePages')],
  ['trade', () => import('@/modules/trade/TradePages')],
  ['batch-serial', () => import('@/modules/batch-serial/BatchSerialPages')],
  ['insight', () => import('@/modules/insight/InsightPages')],
  ['foundation', () => import('@/modules/foundation/FoundationPages')],
  ['landing', () => import('@/modules/public/LandingPage')],
  ['auth', () => import('@/modules/public/AuthPages')],
  ['app-shell', () => import('@/components/layout/AppShell')],
]

describe('Route module smoke', () => {
  it.each(LOADERS)(
    'loads %s',
    async (_name, load) => {
      const mod = await load()
      expect(mod).toBeTruthy()
    },
    15000,
  )
})
