import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { RoutePageSkeleton } from '@/components/common/skeletons'
import { buildSeed } from '@/seed'
import { useAuthStore } from '@/stores/authStore'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

const DashboardPage = lazy(() => import('@/modules/dashboard/DashboardPage'))
const ProductsPage = lazy(() => import('@/modules/products/CatalogPages').then((m) => ({ default: m.ProductsPage })))
const CategoriesPage = lazy(() => import('@/modules/products/CatalogPages').then((m) => ({ default: m.CategoriesPage })))
const BrandsPage = lazy(() => import('@/modules/products/CatalogPages').then((m) => ({ default: m.BrandsPage })))
const UomPage = lazy(() => import('@/modules/products/CatalogPages').then((m) => ({ default: m.UomPage })))
const InventoryPage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.InventoryPage })))
const AdjustmentListPage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.AdjustmentListPage })))
const CycleCountListPage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.CycleCountListPage })))
const ReconcilePage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.ReconcilePage })))
const InventoryAgingPage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.InventoryAgingPage })))
const LedgerPage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.LedgerPage })))
const ValuationPage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.ValuationPage })))
const CostHistoryPage = lazy(() => import('@/modules/inventory/StockPages').then((m) => ({ default: m.CostHistoryPage })))
const WarehousesPage = lazy(() => import('@/modules/warehouses/WarehousePages').then((m) => ({ default: m.WarehousesPage })))
const LocationsPage = lazy(() => import('@/modules/warehouses/WarehousePages').then((m) => ({ default: m.LocationsPage })))
const TransfersPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.TransfersPage })))
const RequisitionPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.RequisitionPage })))
const PurchaseOrdersPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.PurchaseOrdersPage })))
const ReceiptsPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.ReceiptsPage })))
const SuppliersPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.SuppliersPage })))
const SalesOrdersPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.SalesOrdersPage })))
const ShipmentsPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.ShipmentsPage })))
const CustomersPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.CustomersPage })))
const ReturnsPage = lazy(() => import('@/modules/trade/TradePages').then((m) => ({ default: m.ReturnsPage })))
const BatchesPage = lazy(() => import('@/modules/batch-serial/BatchSerialPages').then((m) => ({ default: m.BatchesPage })))
const SerialsPage = lazy(() => import('@/modules/batch-serial/BatchSerialPages').then((m) => ({ default: m.SerialsPage })))
const BarcodePage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.BarcodePage })))
const LabelsPage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.LabelsPage })))
const ScanHistoryPage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.ScanHistoryPage })))
const FinanceHomePage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.FinanceHomePage })))
const InvoicesPage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.InvoicesPage })))
const PaymentsPage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.PaymentsPage })))
const TaxPage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.TaxPage })))
const AgingPage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.AgingPage })))
const ReportsPage = lazy(() => import('@/modules/insight/InsightPages').then((m) => ({ default: m.ReportsPage })))
const NotificationsPage = lazy(() => import('@/modules/foundation/FoundationPages').then((m) => ({ default: m.NotificationsPage })))
const UsersPage = lazy(() => import('@/modules/foundation/FoundationPages').then((m) => ({ default: m.UsersPage })))
const RolesPage = lazy(() => import('@/modules/foundation/FoundationPages').then((m) => ({ default: m.RolesPage })))
const AuditPage = lazy(() => import('@/modules/foundation/FoundationPages').then((m) => ({ default: m.AuditPage })))
const SettingsPage = lazy(() => import('@/modules/foundation/FoundationPages').then((m) => ({ default: m.SettingsPage })))

const ROUTES: Array<[string, React.ReactNode]> = [
  ['/app', <DashboardPage />],
  ['/app/products', <ProductsPage />],
  ['/app/categories', <CategoriesPage />],
  ['/app/brands', <BrandsPage />],
  ['/app/uom', <UomPage />],
  ['/app/inventory', <InventoryPage />],
  ['/app/inventory/adjustments', <AdjustmentListPage />],
  ['/app/inventory/cycle-counts', <CycleCountListPage />],
  ['/app/inventory/reconcile', <ReconcilePage />],
  ['/app/inventory/aging', <InventoryAgingPage />],
  ['/app/inventory/ledger', <LedgerPage />],
  ['/app/inventory/valuation', <ValuationPage />],
  ['/app/warehouses', <WarehousesPage />],
  ['/app/locations', <LocationsPage />],
  ['/app/transfers', <TransfersPage />],
  ['/app/procurement/requisitions', <RequisitionPage />],
  ['/app/procurement/orders', <PurchaseOrdersPage />],
  ['/app/procurement/receipts', <ReceiptsPage />],
  ['/app/suppliers', <SuppliersPage />],
  ['/app/sales/orders', <SalesOrdersPage />],
  ['/app/sales/shipments', <ShipmentsPage />],
  ['/app/customers', <CustomersPage />],
  ['/app/returns', <ReturnsPage />],
  ['/app/batches', <BatchesPage />],
  ['/app/serials', <SerialsPage />],
  ['/app/barcode', <BarcodePage />],
  ['/app/barcode/labels', <LabelsPage />],
  ['/app/barcode/history', <ScanHistoryPage />],
  ['/app/finance', <FinanceHomePage />],
  ['/app/finance/invoices', <InvoicesPage />],
  ['/app/finance/payments', <PaymentsPage />],
  ['/app/finance/tax', <TaxPage />],
  ['/app/finance/aging', <AgingPage />],
  ['/app/finance/cost-history', <CostHistoryPage />],
  ['/app/finance/valuation', <ValuationPage />],
  ['/app/reports', <ReportsPage />],
  ['/app/notifications', <NotificationsPage />],
  ['/app/users', <UsersPage />],
  ['/app/roles', <RolesPage />],
  ['/app/audit', <AuditPage />],
  ['/app/settings', <SettingsPage />],
]

beforeEach(() => {
  useDomainStore.getState().replaceAll(buildSeed())
  useDomainStore.getState().setHasHydrated(true)
  const admin = useDomainStore.getState().data.users.find((u) => u.email === 'admin@stockflow.demo')!
  useAuthStore.setState({
    session: {
      userId: admin.id,
      token: 'test-session',
      mfaVerified: true,
      rememberedDevice: true,
      profileComplete: true,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
    },
    otpAttempts: 0,
    otpIssuedAt: null,
    otpExpiresAt: null,
    rememberedDevices: [],
  })
  useSettingsStore.setState({ theme: 'light', sidebarCollapsed: false, warehouseId: 'all' })
})

describe('App page smoke', () => {
  it.each(ROUTES)('renders %s without crashing', async (path) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/app" element={<AppShell />}>
            {ROUTES.map(([routePath, element]) => (
              <Route
                key={routePath}
                index={routePath === '/app'}
                path={routePath === '/app' ? undefined : routePath.replace(/^\/app\/?/, '')}
                element={<Suspense fallback={<RoutePageSkeleton />}>{element}</Suspense>}
              />
            ))}
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(
      () => {
        expect(screen.getByLabelText(/modules/i)).toBeInTheDocument()
        expect(screen.queryByText(/unexpected application error/i)).not.toBeInTheDocument()
        expect(screen.queryByText(/failed to fetch dynamically imported module/i)).not.toBeInTheDocument()
      },
      { timeout: 10000 },
    )
  })
})
