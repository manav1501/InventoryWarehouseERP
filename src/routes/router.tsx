import { Navigate, Outlet, createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { BootSplash } from '@/components/layout/BootSplash'
import { can } from '@/config/permissions'
import { useCurrentUser, useHydrated } from '@/hooks/useSession'
import { lazyNamed, lazyRetry } from '@/lib/lazyRetry'
import { AccessDeniedPage, DemoPage, ForgotPage, LoginPage, ProfileSetupPage, RegisterPage, ResetPage, SessionExpiredPage, TwoFactorPage } from '@/modules/public/AuthPages'
import { LandingPage } from '@/modules/public/LandingPage'
import { RouteError } from '@/routes/RouteError'
import { sessionExpired, useAuthStore } from '@/stores/authStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useEffect, type ReactNode } from 'react'
import type { ModuleKey, PermissionVerb } from '@/types'

const page = lazyNamed

const DashboardPage = lazyRetry(() => import('@/modules/dashboard/DashboardPage'))
const ProductsPage = page(() => import('@/modules/products/CatalogPages'), 'ProductsPage')
const ProductCreatePage = page(() => import('@/modules/products/CatalogPages'), 'ProductCreatePage')
const ProductDetailPage = page(() => import('@/modules/products/CatalogPages'), 'ProductDetailPage')
const ProductEditPage = page(() => import('@/modules/products/CatalogPages'), 'ProductEditPage')
const CategoriesPage = page(() => import('@/modules/products/CatalogPages'), 'CategoriesPage')
const BrandsPage = page(() => import('@/modules/products/CatalogPages'), 'BrandsPage')
const UomPage = page(() => import('@/modules/products/CatalogPages'), 'UomPage')
const InventoryPage = page(() => import('@/modules/inventory/StockPages'), 'InventoryPage')
const AdjustmentListPage = page(() => import('@/modules/inventory/StockPages'), 'AdjustmentListPage')
const AdjustmentCreatePage = page(() => import('@/modules/inventory/StockPages'), 'AdjustmentCreatePage')
const CycleCountListPage = page(() => import('@/modules/inventory/StockPages'), 'CycleCountListPage')
const CycleCountDetailPage = page(() => import('@/modules/inventory/StockPages'), 'CycleCountDetailPage')
const LedgerPage = page(() => import('@/modules/inventory/StockPages'), 'LedgerPage')
const ValuationPage = page(() => import('@/modules/inventory/StockPages'), 'ValuationPage')
const CostHistoryPage = page(() => import('@/modules/inventory/StockPages'), 'CostHistoryPage')
const ReconcilePage = page(() => import('@/modules/inventory/StockPages'), 'ReconcilePage')
const InventoryAgingPage = page(() => import('@/modules/inventory/StockPages'), 'InventoryAgingPage')
const WarehousesPage = page(() => import('@/modules/warehouses/WarehousePages'), 'WarehousesPage')
const WarehouseCreatePage = page(() => import('@/modules/warehouses/WarehousePages'), 'WarehouseCreatePage')
const WarehouseEditPage = page(() => import('@/modules/warehouses/WarehousePages'), 'WarehouseEditPage')
const WarehouseDetailPage = page(() => import('@/modules/warehouses/WarehousePages'), 'WarehouseDetailPage')
const LocationsPage = page(() => import('@/modules/warehouses/WarehousePages'), 'LocationsPage')
const SuppliersPage = page(() => import('@/modules/trade/TradePages'), 'SuppliersPage')
const SupplierCreatePage = page(() => import('@/modules/trade/TradePages'), 'SupplierCreatePage')
const SupplierDetailPage = page(() => import('@/modules/trade/TradePages'), 'SupplierDetailPage')
const CustomersPage = page(() => import('@/modules/trade/TradePages'), 'CustomersPage')
const CustomerCreatePage = page(() => import('@/modules/trade/TradePages'), 'CustomerCreatePage')
const CustomerDetailPage = page(() => import('@/modules/trade/TradePages'), 'CustomerDetailPage')
const RequisitionPage = page(() => import('@/modules/trade/TradePages'), 'RequisitionPage')
const PurchaseOrdersPage = page(() => import('@/modules/trade/TradePages'), 'PurchaseOrdersPage')
const PurchaseOrderCreatePage = page(() => import('@/modules/trade/TradePages'), 'PurchaseOrderCreatePage')
const PurchaseOrderDetailPage = page(() => import('@/modules/trade/TradePages'), 'PurchaseOrderDetailPage')
const ReceiptsPage = page(() => import('@/modules/trade/TradePages'), 'ReceiptsPage')
const SalesOrdersPage = page(() => import('@/modules/trade/TradePages'), 'SalesOrdersPage')
const SalesOrderCreatePage = page(() => import('@/modules/trade/TradePages'), 'SalesOrderCreatePage')
const SalesOrderDetailPage = page(() => import('@/modules/trade/TradePages'), 'SalesOrderDetailPage')
const ShipmentsPage = page(() => import('@/modules/trade/TradePages'), 'ShipmentsPage')
const TransfersPage = page(() => import('@/modules/trade/TradePages'), 'TransfersPage')
const TransferCreatePage = page(() => import('@/modules/trade/TradePages'), 'TransferCreatePage')
const TransferDetailPage = page(() => import('@/modules/trade/TradePages'), 'TransferDetailPage')
const ReturnsPage = page(() => import('@/modules/trade/TradePages'), 'ReturnsPage')
const ReturnCreatePage = page(() => import('@/modules/trade/TradePages'), 'ReturnCreatePage')
const ReturnDetailPage = page(() => import('@/modules/trade/TradePages'), 'ReturnDetailPage')
const BatchesPage = page(() => import('@/modules/batch-serial/BatchSerialPages'), 'BatchesPage')
const SerialsPage = page(() => import('@/modules/batch-serial/BatchSerialPages'), 'SerialsPage')
const BarcodePage = page(() => import('@/modules/insight/InsightPages'), 'BarcodePage')
const LabelsPage = page(() => import('@/modules/insight/InsightPages'), 'LabelsPage')
const ScanHistoryPage = page(() => import('@/modules/insight/InsightPages'), 'ScanHistoryPage')
const FinanceHomePage = page(() => import('@/modules/insight/InsightPages'), 'FinanceHomePage')
const InvoicesPage = page(() => import('@/modules/insight/InsightPages'), 'InvoicesPage')
const InvoiceDetailPage = page(() => import('@/modules/insight/InsightPages'), 'InvoiceDetailPage')
const PaymentsPage = page(() => import('@/modules/insight/InsightPages'), 'PaymentsPage')
const TaxPage = page(() => import('@/modules/insight/InsightPages'), 'TaxPage')
const AgingPage = page(() => import('@/modules/insight/InsightPages'), 'AgingPage')
const ReportsPage = page(() => import('@/modules/insight/InsightPages'), 'ReportsPage')
const ReportRunnerPage = page(() => import('@/modules/insight/InsightPages'), 'ReportRunnerPage')
const NotificationsPage = page(() => import('@/modules/foundation/FoundationPages'), 'NotificationsPage')
const UsersPage = page(() => import('@/modules/foundation/FoundationPages'), 'UsersPage')
const InvitePage = page(() => import('@/modules/foundation/FoundationPages'), 'InvitePage')
const UserDetailPage = page(() => import('@/modules/foundation/FoundationPages'), 'UserDetailPage')
const RolesPage = page(() => import('@/modules/foundation/FoundationPages'), 'RolesPage')
const AuditPage = page(() => import('@/modules/foundation/FoundationPages'), 'AuditPage')
const SettingsPage = page(() => import('@/modules/foundation/FoundationPages'), 'SettingsPage')

function Boot() {
  const ready = useHydrated()
  const theme = useSettingsStore((s) => s.theme)
  const density = useSettingsStore((s) => s.density)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.density = density
  }, [theme, density])
  if (!ready) return <BootSplash />
  return <Outlet />
}

function RequireSession() {
  const session = useAuthStore((s) => s.session)
  if (!session) return <Navigate to="/login" replace />
  if (sessionExpired(session)) return <Navigate to="/session-expired" replace />
  if (!session.mfaVerified) return <Navigate to="/2fa" replace />
  return <Outlet />
}

function Gate({ module, verb = 'view' }: { module: ModuleKey; verb?: PermissionVerb }) {
  const user = useCurrentUser()
  if (!user) return <Navigate to="/login" replace />
  if (!can(user.roleKey, module, verb)) return <Navigate to="/access-denied" replace />
  return <Outlet />
}

/** Block create/edit deep-links for roles that only have view on the module. */
function RequireVerb({ module, verb, children }: { module: ModuleKey; verb: PermissionVerb; children: ReactNode }) {
  const user = useCurrentUser()
  if (!user) return <Navigate to="/login" replace />
  if (!can(user.roleKey, module, verb)) return <Navigate to="/access-denied" replace />
  return <>{children}</>
}

export const router = createBrowserRouter([
  {
    element: <Boot />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/demo', element: <DemoPage /> },
      { path: '/forgot-password', element: <ForgotPage /> },
      { path: '/reset-password', element: <ResetPage /> },
      { path: '/2fa', element: <TwoFactorPage /> },
      { path: '/access-denied', element: <AccessDeniedPage /> },
      { path: '/session-expired', element: <SessionExpiredPage /> },
      {
        path: '/app',
        element: <RequireSession />,
        children: [
          { path: 'profile-setup', element: <ProfileSetupPage /> },
          {
            element: <AppShell />,
            children: [
              { element: <Gate module="dashboard" />, children: [{ index: true, element: <DashboardPage /> }] },
              { element: <Gate module="products" />, children: [
                { path: 'products', element: <ProductsPage /> },
                { path: 'products/new', element: <RequireVerb module="products" verb="create"><ProductCreatePage /></RequireVerb> },
                { path: 'products/:productId', element: <ProductDetailPage /> },
                { path: 'products/:productId/edit', element: <RequireVerb module="products" verb="edit"><ProductEditPage /></RequireVerb> },
                { path: 'categories', element: <CategoriesPage /> },
                { path: 'brands', element: <BrandsPage /> },
                { path: 'uom', element: <UomPage /> },
              ] },
              { element: <Gate module="inventory" />, children: [
                { path: 'inventory', element: <InventoryPage /> },
                { path: 'inventory/adjustments', element: <AdjustmentListPage /> },
                { path: 'inventory/adjustments/new', element: <RequireVerb module="inventory" verb="create"><AdjustmentCreatePage /></RequireVerb> },
                { path: 'inventory/cycle-counts', element: <CycleCountListPage /> },
                { path: 'inventory/cycle-counts/:countId', element: <CycleCountDetailPage /> },
                { path: 'inventory/reconcile', element: <ReconcilePage /> },
                { path: 'inventory/aging', element: <InventoryAgingPage /> },
                { path: 'inventory/ledger', element: <LedgerPage /> },
                { path: 'inventory/valuation', element: <ValuationPage /> },
              ] },
              { element: <Gate module="warehouses" />, children: [
                { path: 'warehouses', element: <WarehousesPage /> },
                { path: 'warehouses/new', element: <RequireVerb module="warehouses" verb="create"><WarehouseCreatePage /></RequireVerb> },
                { path: 'warehouses/:warehouseId', element: <WarehouseDetailPage /> },
                { path: 'warehouses/:warehouseId/edit', element: <RequireVerb module="warehouses" verb="edit"><WarehouseEditPage /></RequireVerb> },
                { path: 'locations', element: <LocationsPage /> },
              ] },
              { element: <Gate module="transfers" />, children: [
                { path: 'transfers', element: <TransfersPage /> },
                { path: 'transfers/new', element: <RequireVerb module="transfers" verb="create"><TransferCreatePage /></RequireVerb> },
                { path: 'transfers/:transferId', element: <TransferDetailPage /> },
              ] },
              { element: <Gate module="procurement" />, children: [
                { path: 'procurement/requisitions', element: <RequisitionPage /> },
                { path: 'procurement/orders', element: <PurchaseOrdersPage /> },
                { path: 'procurement/orders/new', element: <RequireVerb module="procurement" verb="create"><PurchaseOrderCreatePage /></RequireVerb> },
                { path: 'procurement/orders/:poId', element: <PurchaseOrderDetailPage /> },
                { path: 'procurement/receipts', element: <ReceiptsPage /> },
              ] },
              { element: <Gate module="suppliers" />, children: [
                { path: 'suppliers', element: <SuppliersPage /> },
                { path: 'suppliers/new', element: <RequireVerb module="suppliers" verb="create"><SupplierCreatePage /></RequireVerb> },
                { path: 'suppliers/:supplierId', element: <SupplierDetailPage /> },
              ] },
              { element: <Gate module="sales" />, children: [
                { path: 'sales/orders', element: <SalesOrdersPage /> },
                { path: 'sales/orders/new', element: <RequireVerb module="sales" verb="create"><SalesOrderCreatePage /></RequireVerb> },
                { path: 'sales/orders/:soId', element: <SalesOrderDetailPage /> },
                { path: 'sales/shipments', element: <ShipmentsPage /> },
              ] },
              { element: <Gate module="customers" />, children: [
                { path: 'customers', element: <CustomersPage /> },
                { path: 'customers/new', element: <RequireVerb module="customers" verb="create"><CustomerCreatePage /></RequireVerb> },
                { path: 'customers/:customerId', element: <CustomerDetailPage /> },
              ] },
              { element: <Gate module="returns" />, children: [
                { path: 'returns', element: <ReturnsPage /> },
                { path: 'returns/new', element: <RequireVerb module="returns" verb="create"><ReturnCreatePage /></RequireVerb> },
                { path: 'returns/:returnId', element: <ReturnDetailPage /> },
              ] },
              { element: <Gate module="batch_serial" />, children: [
                { path: 'batches', element: <BatchesPage /> },
                { path: 'serials', element: <SerialsPage /> },
              ] },
              { element: <Gate module="barcode" />, children: [
                { path: 'barcode', element: <BarcodePage /> },
                { path: 'barcode/labels', element: <LabelsPage /> },
                { path: 'barcode/history', element: <ScanHistoryPage /> },
              ] },
              { element: <Gate module="finance" />, children: [
                { path: 'finance', element: <FinanceHomePage /> },
                { path: 'finance/invoices', element: <InvoicesPage /> },
                { path: 'finance/invoices/:invoiceId', element: <InvoiceDetailPage /> },
                { path: 'finance/payments', element: <PaymentsPage /> },
                { path: 'finance/tax', element: <TaxPage /> },
                { path: 'finance/aging', element: <AgingPage /> },
                { path: 'finance/cost-history', element: <CostHistoryPage /> },
                { path: 'finance/valuation', element: <ValuationPage /> },
              ] },
              { element: <Gate module="reports" />, children: [
                { path: 'reports', element: <ReportsPage /> },
                { path: 'reports/:reportKey', element: <ReportRunnerPage /> },
              ] },
              { element: <Gate module="notifications" />, children: [{ path: 'notifications', element: <NotificationsPage /> }] },
              { element: <Gate module="users" />, children: [
                { path: 'users', element: <UsersPage /> },
                { path: 'users/invite', element: <RequireVerb module="users" verb="create"><InvitePage /></RequireVerb> },
                { path: 'users/:userId', element: <UserDetailPage /> },
                { path: 'roles', element: <RolesPage /> },
              ] },
              { element: <Gate module="audit" />, children: [{ path: 'audit', element: <AuditPage /> }] },
              { element: <Gate module="settings" />, children: [
                { path: 'settings', element: <SettingsPage /> },
              ] },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
