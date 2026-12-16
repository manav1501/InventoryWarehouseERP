import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ScanWorkstation } from '@/components/barcode/ScanWorkstation'
import {
  BackLink,
  EmptyState,
  Kpi,
  Money,
  PageHeader,
  Panel,
  SectionHeading,
  StatusBadge,
} from '@/components/common/chrome'
import { PageSkeleton } from '@/components/common/skeletons'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Field, SelectInput, TextArea, TextInput } from '@/components/ui/field'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { cn } from '@/lib/cn'
import { formatDate, formatDateTime } from '@/lib/dates'
import { procurementAnalytics, supplierScorecard } from '@/lib/procurement/scorecard'
import { formatQty } from '@/lib/money'
import { run } from '@/lib/run'
import {
  approvePurchaseOrder,
  approveReturn,
  approveTransfer,
  cancelPurchaseOrder,
  cancelSalesOrder,
  cancelTransferRequest,
  closePurchaseOrder,
  closeReturn,
  closeSalesOrder,
  closeTransferDiscrepancy,
  confirmSalesOrder,
  convertRequisition,
  createParty,
  createPurchaseInvoiceFromPo,
  createPurchaseOrder,
  createRequisition,
  createReturn,
  createSalesOrder,
  createTransfer,
  deliverSalesOrder,
  dispatchTransfer,
  inspectReturn,
  orderPurchaseOrder,
  progressSalesOrder,
  receivePurchaseOrder,
  receiveReturn,
  receiveTransfer,
  rejectReturn,
  recordPurchasePayment,
  recordSalesPayment,
  rejectPurchaseOrder,
  rejectTransfer,
  reopenRejectedPurchaseOrder,
  reserveSalesOrder,
  setPartyStatus,
  shipSalesOrder,
  simulateReturnRefund,
  simulateReturnReplacement,
  simulateSalesRefund,
  stockNoteAvailable,
  submitPurchaseOrder,
  updateParty,
  type PartyInput,
} from '@/lib/services/operations'
import { downloadSalesInvoicePdf } from '@/lib/export/salesInvoicePdf'
import { customerScorecard, salesAnalytics } from '@/lib/sales/scorecard'
import { nameOf } from '@/lib/selectors'
import { useDomainStore } from '@/stores/domainStore'
import type { GoodsReceipt, Party, PurchaseOrder, Requisition, ReturnDisposition, ReturnDoc, SalesOrder, Shipment, Transfer } from '@/types'

function partyDefaults(): PartyInput {
  return {
    name: '',
    gstin: '27AAAAA0000A1Z5',
    email: '',
    phone: '',
    contactName: '',
    address1: '',
    address2: '',
    city: 'Mumbai',
    state: 'Maharashtra',
    stateCode: 'MH',
    pin: '400001',
    paymentTerms: 'Net 30',
    creditLimit: 500000,
    category: 'Retail',
  }
}

const procurementNav = [
  { id: 'requisitions', label: 'Requisitions', to: '/app/procurement/requisitions' },
  { id: 'orders', label: 'Purchase orders', to: '/app/procurement/orders' },
  { id: 'receipts', label: 'Receipts', to: '/app/procurement/receipts' },
] as const

function ProcurementNav({ active }: { active: (typeof procurementNav)[number]['id'] }) {
  return (
    <nav aria-label="Procurement sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {procurementNav.map((item) => {
        const isActive = item.id === active
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'rounded-[10px] px-3.5 py-2 text-sm font-medium transition',
              isActive
                ? 'bg-secondary/12 text-secondary shadow-[var(--sf-shadow-sm)]'
                : 'text-secondary-text hover:bg-muted/70 hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

function FlowSteps({ steps, current, labelFor }: { steps: readonly string[]; current: string; labelFor?: (s: string) => string }) {
  return (
    <ol className="sf-surface flex flex-wrap gap-1.5 p-1.5 sm:p-2" aria-label="Document workflow">
      {steps.map((step) => {
        const active = current === step
        return (
          <li
            key={step}
            className={cn(
              'rounded-[10px] px-3 py-1.5 text-xs font-medium capitalize',
              active ? 'bg-secondary/12 text-secondary shadow-[var(--sf-shadow-sm)]' : 'text-muted-foreground',
            )}
          >
            {labelFor ? labelFor(step) : step.replaceAll('_', ' ')}
          </li>
        )
      })}
    </ol>
  )
}

/** Shared buy-side pipeline strip across requisitions → PO → GRN */
function ProcurementPipeline({
  requisitions,
  purchaseOrders,
  goodsReceipts,
}: {
  requisitions: { status: string }[]
  purchaseOrders: { status: string; grandTotal: number }[]
  goodsReceipts: { discrepancy: string }[]
}) {
  const openReq = requisitions.filter((r) => r.status === 'draft' || r.status === 'submitted').length
  const openPo = purchaseOrders.filter((p) => ['submitted', 'approved', 'ordered', 'partially_received'].includes(p.status)).length
  const openValue = purchaseOrders
    .filter((p) => ['submitted', 'approved', 'ordered', 'partially_received'].includes(p.status))
    .reduce((s, p) => s + p.grandTotal, 0)
  const flagged = goodsReceipts.filter((g) => g.discrepancy !== 'none').length
  const steps = [
    { label: 'Requisitions', value: String(openReq), hint: 'Open demand', to: '/app/procurement/requisitions' },
    { label: 'Purchase orders', value: String(openPo), hint: <Money value={openValue} />, to: '/app/procurement/orders' },
    { label: 'Receipts', value: String(goodsReceipts.length), hint: flagged ? `${flagged} flagged` : 'All clean', to: '/app/procurement/receipts' },
  ] as const
  return (
    <Panel large className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/40 to-transparent" aria-hidden />
      <SectionHeading title="Buy-side pipeline" hint="Demand → order → goods receipt across the workspace." />
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, i) => (
          <Link
            key={step.label}
            to={step.to}
            className="sf-surface-hover group relative rounded-[14px] border border-border/80 bg-card/50 px-4 py-4 transition"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {i + 1}. {step.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight tabular group-hover:text-secondary">{step.value}</p>
            <p className="mt-1 text-xs text-secondary-text">{step.hint}</p>
          </Link>
        ))}
      </div>
    </Panel>
  )
}

const salesNav = [
  { id: 'orders', label: 'Orders', to: '/app/sales/orders' },
  { id: 'shipments', label: 'Shipments', to: '/app/sales/shipments' },
  { id: 'returns', label: 'Returns', to: '/app/returns' },
] as const

function SalesNav({ active }: { active: (typeof salesNav)[number]['id'] }) {
  return (
    <nav aria-label="Sales sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {salesNav.map((item) => {
        const isActive = item.id === active
        return (
          <Link
            key={item.id}
            to={item.to}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'rounded-[10px] px-3.5 py-2 text-sm font-medium transition',
              isActive
                ? 'bg-secondary/12 text-secondary shadow-[var(--sf-shadow-sm)]'
                : 'text-secondary-text hover:bg-muted/70 hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

function SalesPipeline({
  salesOrders,
  shipments,
}: {
  salesOrders: { status: string; grandTotal: number }[]
  shipments: { status: string }[]
}) {
  const open = salesOrders.filter((o) => ['confirmed', 'reserved', 'picking', 'packed', 'shipped'].includes(o.status))
  const openValue = open.reduce((s, o) => s + o.grandTotal, 0)
  const packing = salesOrders.filter((o) => ['reserved', 'picking', 'packed'].includes(o.status)).length
  const inFlight = shipments.filter((s) => s.status === 'shipped').length
  const steps = [
    { label: 'Open orders', value: String(open.length), hint: <Money value={openValue} />, to: '/app/sales/orders' },
    { label: 'Fulfillment', value: String(packing), hint: 'Reserve → pack', to: '/app/sales/orders' },
    { label: 'Shipments', value: String(shipments.length), hint: inFlight ? `${inFlight} in flight` : 'All delivered', to: '/app/sales/shipments' },
  ] as const
  return (
    <Panel large className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/40 to-transparent" aria-hidden />
      <SectionHeading title="Sell-side pipeline" hint="Order → fulfill → ship across the workspace." />
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map((step, i) => (
          <Link
            key={step.label}
            to={step.to}
            className="sf-surface-hover group relative rounded-[14px] border border-border/80 bg-card/50 px-4 py-4 transition"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {i + 1}. {step.label}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight tabular group-hover:text-secondary">{step.value}</p>
            <p className="mt-1 text-xs text-secondary-text">{step.hint}</p>
          </Link>
        ))}
      </div>
    </Panel>
  )
}

export function SuppliersPage() { return <PartyList kind="suppliers" /> }
export function CustomersPage() { return <PartyList kind="customers" /> }
export function SupplierCreatePage() { return <PartyForm kind="suppliers" /> }
export function CustomerCreatePage() { return <PartyForm kind="customers" /> }
export function SupplierDetailPage() { return <PartyDetail kind="suppliers" /> }
export function CustomerDetailPage() { return <PartyDetail kind="customers" /> }

function PartyList({ kind }: { kind: 'suppliers' | 'customers' }) {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const rows = data[kind].filter((r) => !r.deletedAt)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const module = kind === 'suppliers' ? 'suppliers' : 'customers'
  const base = kind === 'suppliers' ? '/app/suppliers' : '/app/customers'
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (categoryFilter === 'all' || r.category === categoryFilter) &&
          (statusFilter === 'all' || r.status === statusFilter),
      ),
    [rows, categoryFilter, statusFilter],
  )
  const categories = [...new Set(rows.map((r) => r.category).filter(Boolean))]

  const stats = useMemo(() => {
    const active = rows.filter((r) => r.status === 'active').length
    const inactive = rows.length - active
    const credit = rows.reduce((s, r) => s + (r.creditLimit ?? 0), 0)
    if (kind === 'suppliers') {
      const analytics = procurementAnalytics(data)
      const openPo = data.purchaseOrders.filter((p) =>
        ['submitted', 'approved', 'ordered', 'partially_received'].includes(p.status),
      ).length
      return {
        total: rows.length,
        active,
        inactive,
        credit,
        openValue: analytics.openValue,
        openDocs: openPo,
        topName: analytics.topSuppliers[0]?.name ?? '—',
        topValue: analytics.topSuppliers[0]?.spend ?? 0,
      }
    }
    const analytics = salesAnalytics(data)
    return {
      total: rows.length,
      active,
      inactive,
      credit,
      openValue: analytics.openValue,
      openDocs: analytics.openCount,
      topName: analytics.topCustomers[0]?.name ?? '—',
      topValue: analytics.topCustomers[0]?.revenue ?? 0,
    }
  }, [rows, kind, data])

  const columns = useMemo<ColumnDef<Party, unknown>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.code}</span> },
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{row.original.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.contactName || 'No contact'} · {row.original.city}
            </p>
          </div>
        ),
      },
      { accessorKey: 'gstin', header: 'GSTIN', cell: ({ row }) => <span className="mono text-xs">{row.original.gstin}</span> },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => (
          <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold text-secondary-text">
            {row.original.category || '—'}
          </span>
        ),
      },
      { accessorKey: 'paymentTerms', header: 'Terms' },
      { accessorKey: 'creditLimit', header: 'Credit', cell: ({ row }) => <Money value={row.original.creditLimit} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow={kind === 'suppliers' ? 'Buy side' : 'Sell side'}
        title={kind === 'suppliers' ? 'Suppliers' : 'Customers'}
        description={
          kind === 'suppliers'
            ? 'GSTIN, credit limits, on-time performance, and purchase history.'
            : 'Billing/shipping, credit, sales history, and outstanding invoices.'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {kind === 'customers' ? (
              <Button variant="outline" onClick={() => navigate('/app/sales/orders')}>
                Sales orders
              </Button>
            ) : (
              <Button variant="outline" onClick={() => navigate('/app/procurement/orders')}>
                Purchase orders
              </Button>
            )}
            {user && can(user.roleKey, module, 'create') ? (
              <Button onClick={() => navigate(`${base}/new`)}>
                {kind === 'suppliers' ? 'Add supplier' : 'Add customer'}
              </Button>
            ) : null}
          </div>
        }
      />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Total" value={String(stats.total)} hint={`${stats.active} active · ${stats.inactive} inactive`} />
        <Kpi label="Active" value={String(stats.active)} tone="good" />
        <Kpi label="Credit book" value={<Money value={stats.credit} />} hint="Sum of credit limits" />
        <Kpi
          label={kind === 'suppliers' ? 'Open PO value' : 'Open SO value'}
          value={<Money value={stats.openValue} />}
          hint={`${stats.openDocs} open`}
          tone={stats.openDocs ? 'warn' : 'good'}
        />
        <Kpi label={kind === 'suppliers' ? 'Top supplier' : 'Top customer'} value={stats.topName} hint="By volume" />
        <Kpi label={kind === 'suppliers' ? 'Top spend' : 'Top revenue'} value={<Money value={stats.topValue} />} />
      </div>
      {!rows.length ? (
        <Panel large>
          <EmptyState
            title={kind === 'suppliers' ? 'No suppliers yet' : 'No customers yet'}
            body={
              kind === 'suppliers'
                ? 'Add supplier masters before raising purchase orders.'
                : 'Add customer masters before confirming sales orders.'
            }
            action={
              user && can(user.roleKey, module, 'create') ? (
                <Button onClick={() => navigate(`${base}/new`)}>{kind === 'suppliers' ? 'Add supplier' : 'Add customer'}</Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search name, GSTIN, city"
          emptyTitle="No records match"
          emptyBody="Try another category or status filter."
          canExport={!!user && can(user.roleKey, module, 'export')}
          exportName={kind}
          toExport={(r) => ({
            Code: r.code,
            Name: r.name,
            GSTIN: r.gstin,
            City: r.city,
            Category: r.category,
            Terms: r.paymentTerms,
            Credit: r.creditLimit,
            Status: r.status,
          })}
          onRowClick={(r) => navigate(`${base}/${r.id}`)}
          selectable={!!user && can(user.roleKey, module, 'edit')}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[9rem]" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Filter category">
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectInput>
              <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </SelectInput>
            </>
          }
          bulkActions={
            user && can(user.roleKey, module, 'edit')
              ? (ids) => (
                  <>
                    <Button size="sm" variant="outline" onClick={() => run(() => setPartyStatus(kind, ids, 'active'), 'Activated')}>
                      Activate
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => run(() => setPartyStatus(kind, ids, 'inactive'), 'Deactivated')}>
                      Deactivate
                    </Button>
                  </>
                )
              : undefined
          }
        />
      )}
    </div>
  )
}

function PartyForm({ kind }: { kind: 'suppliers' | 'customers' }) {
  const navigate = useNavigate()
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const [form, setForm] = useState<PartyInput>(partyDefaults())
  const base = kind === 'suppliers' ? '/app/suppliers' : '/app/customers'
  const set = <K extends keyof PartyInput>(key: K, value: PartyInput[K]) => setForm((f) => ({ ...f, [key]: value }))

  if (!hydrated) return <PageSkeleton variant="form" />

  return (
    <div className="sf-stack w-full max-w-2xl">
      <BackLink to={base}>{kind === 'suppliers' ? 'Suppliers' : 'Customers'}</BackLink>
      <PageHeader
        eyebrow={kind === 'suppliers' ? 'Buy side' : 'Sell side'}
        title={kind === 'suppliers' ? 'New supplier' : 'New customer'}
        description="Legal identity, GSTIN, and credit terms used on orders and invoices."
      />
      <Panel large>
        <SectionHeading title="Party profile" hint="Codes are allocated automatically on save." />
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            let id = ''
            const ok = run(() => {
              id = createParty(kind, form).id
            }, 'Saved')
            if (ok) navigate(`${base}/${id}`)
          }}
        >
          <div className="sm:col-span-2">
            <Field label="Legal name"><TextInput value={form.name} onChange={(e) => set('name', e.target.value)} required /></Field>
          </div>
          <Field label="Contact"><TextInput value={form.contactName} onChange={(e) => set('contactName', e.target.value)} /></Field>
          <Field label="GSTIN"><TextInput className="mono" value={form.gstin} onChange={(e) => set('gstin', e.target.value)} /></Field>
          <Field label="Email"><TextInput value={form.email} onChange={(e) => set('email', e.target.value)} /></Field>
          <Field label="Phone"><TextInput value={form.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Billing address"><TextInput value={form.address1} onChange={(e) => set('address1', e.target.value)} /></Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Shipping / alt address"><TextInput value={form.address2 ?? ''} onChange={(e) => set('address2', e.target.value)} /></Field>
          </div>
          <Field label="City"><TextInput value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
          <Field label="State"><TextInput value={form.state} onChange={(e) => set('state', e.target.value)} /></Field>
          <Field label="State code"><TextInput value={form.stateCode} onChange={(e) => set('stateCode', e.target.value)} /></Field>
          <Field label="PIN"><TextInput value={form.pin} onChange={(e) => set('pin', e.target.value)} /></Field>
          <Field label="Payment terms"><TextInput value={form.paymentTerms} onChange={(e) => set('paymentTerms', e.target.value)} /></Field>
          <Field label="Credit limit (INR)"><TextInput type="number" value={form.creditLimit ?? 0} onChange={(e) => set('creditLimit', Number(e.target.value))} /></Field>
          <Field label="Category">
            <SelectInput value={form.category ?? 'Retail'} onChange={(e) => set('category', e.target.value)}>
              {(kind === 'customers' ? ['Retail', 'Wholesale', 'OEM', 'Distributor'] : ['OEM', 'Trader', 'Importer']).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </SelectInput>
          </Field>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit">Save</Button>
            <Button type="button" variant="outline" onClick={() => navigate(base)}>Cancel</Button>
          </div>
        </form>
      </Panel>
    </div>
  )
}

function PartyDetail({ kind }: { kind: 'suppliers' | 'customers' }) {
  const params = useParams()
  const id = kind === 'suppliers' ? params.supplierId : params.customerId
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const navigate = useNavigate()
  const row = data[kind].find((p) => p.id === id)
  const user = useCurrentUser()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<PartyInput | null>(null)
  const [tab, setTab] = useState<'overview' | 'history' | 'products' | 'docs'>('overview')
  const base = kind === 'suppliers' ? '/app/suppliers' : '/app/customers'

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!row) {
    return (
      <div className="sf-stack">
        <BackLink to={base}>{kind === 'suppliers' ? 'Suppliers' : 'Customers'}</BackLink>
        <Panel large>
          <EmptyState title="Not found" body="This party is missing from the domain store." action={<Button onClick={() => navigate(base)}>Back</Button>} />
        </Panel>
      </div>
    )
  }
  const module = kind === 'suppliers' ? 'suppliers' : 'customers'
  const supplierScore = kind === 'suppliers' ? supplierScorecard(data, row.id) : null
  const custScore = kind === 'customers' ? customerScorecard(data, row.id) : null
  const tabClass = (key: typeof tab) =>
    cn(
      'rounded-[10px] px-3.5 py-2 text-sm font-medium transition',
      tab === key ? 'bg-secondary/12 text-secondary shadow-[var(--sf-shadow-sm)]' : 'text-secondary-text hover:bg-muted/70 hover:text-foreground',
    )

  return (
    <div className="sf-stack">
      <BackLink to={base}>{kind === 'suppliers' ? 'Suppliers' : 'Customers'}</BackLink>
      <PageHeader
        eyebrow={row.code}
        title={row.name}
        description={`${row.address1}${row.address2 ? ` · ${row.address2}` : ''}, ${row.city} ${row.pin}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={row.status} />
            {user && can(user.roleKey, module, 'edit') ? (
              <Button
                variant="outline"
                onClick={() => {
                  setForm({
                    name: row.name,
                    gstin: row.gstin,
                    email: row.email,
                    phone: row.phone,
                    contactName: row.contactName,
                    address1: row.address1,
                    address2: row.address2,
                    city: row.city,
                    state: row.state,
                    stateCode: row.stateCode,
                    pin: row.pin,
                    paymentTerms: row.paymentTerms,
                    creditLimit: row.creditLimit,
                    category: row.category,
                  })
                  setEditing(true)
                }}
              >
                Edit
              </Button>
            ) : null}
          </div>
        }
      />
      <nav aria-label="Party sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
        {(['overview', 'history', 'products', 'docs'] as const).map((key) => (
          <button key={key} type="button" className={tabClass(key)} onClick={() => setTab(key)} aria-current={tab === key ? 'page' : undefined}>
            {key === 'docs' ? 'Documents' : key[0]!.toUpperCase() + key.slice(1)}
          </button>
        ))}
      </nav>

      {supplierScore && tab === 'overview' ? (
        <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Spend (received)" value={<Money value={supplierScore.spend} />} />
          <Kpi label="On-time %" value={`${supplierScore.onTimePct}%`} tone={supplierScore.onTimePct < 80 ? 'warn' : 'good'} />
          <Kpi label="Quality reject %" value={`${supplierScore.qualityRejectPct}%`} tone={supplierScore.qualityRejectPct > 5 ? 'warn' : 'good'} />
          <Kpi label="Open PO value" value={<Money value={supplierScore.openValue} />} />
        </div>
      ) : null}
      {custScore && tab === 'overview' ? (
        <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Revenue" value={<Money value={custScore.revenue} />} hint={`${custScore.orderCount} orders`} />
          <Kpi label="Avg order value" value={<Money value={custScore.aov} />} />
          <Kpi label="Outstanding" value={<Money value={custScore.outstanding} />} tone={custScore.outstanding ? 'warn' : 'good'} />
          <Kpi label="Open SO value" value={<Money value={custScore.openValue} />} hint={`${custScore.openCount} open`} />
        </div>
      ) : null}

      {tab === 'overview' ? (
        <Panel large>
          <SectionHeading title="Profile" hint="Identity used on tax and commercial documents." />
          <dl className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">GSTIN / PAN</dt>
              <dd className="mono mt-1 text-xs">{row.gstin} · {row.pan}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Contact</dt>
              <dd className="mt-1">{row.contactName} · {row.email} · {row.phone}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Terms</dt>
              <dd className="mt-1">
                {row.category} · {row.paymentTerms} · credit <Money value={row.creditLimit} />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Billing</dt>
              <dd className="mt-1">{row.address1}, {row.city} {row.pin}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Shipping</dt>
              <dd className="mt-1">{row.address2 || row.address1}, {row.city}</dd>
            </div>
          </dl>
        </Panel>
      ) : null}

      {editing && form ? (
        <Panel large className="max-w-xl">
          <SectionHeading title="Edit party" />
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              const ok = run(() => updateParty(kind, row.id, form), 'Updated')
              if (ok) setEditing(false)
            }}
          >
            <Field label="Name"><TextInput value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="Payment terms"><TextInput value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} /></Field>
            <Field label="Credit limit"><TextInput type="number" value={form.creditLimit ?? 0} onChange={(e) => setForm({ ...form, creditLimit: Number(e.target.value) })} /></Field>
            <Field label="Category"><TextInput value={form.category ?? ''} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label="Shipping address"><TextInput value={form.address2 ?? ''} onChange={(e) => setForm({ ...form, address2: e.target.value })} /></Field>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </form>
        </Panel>
      ) : null}

      {tab === 'history' ? (
        <Panel padded={false} large className="overflow-hidden">
          <div className="sf-surface-pad border-b border-border/80">
            <SectionHeading title={kind === 'suppliers' ? 'Purchase orders' : 'Sales orders'} hint="Recent commercial documents for this party." />
          </div>
          <ul className="divide-y divide-border/80">
            {kind === 'suppliers' && supplierScore ? (
              supplierScore.orders.length === 0 ? (
                <li className="px-5 py-10 text-center text-sm text-muted-foreground">No purchase orders yet.</li>
              ) : (
                supplierScore.orders.slice(0, 20).map((po) => (
                  <li key={po.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm sm:px-5">
                    <Link className="mono font-medium text-secondary" to={`/app/procurement/orders/${po.id}`}>{po.number}</Link>
                    <StatusBadge status={po.status} />
                    <Money value={po.grandTotal} />
                  </li>
                ))
              )
            ) : null}
            {kind === 'customers' && custScore ? (
              custScore.orders.length === 0 ? (
                <li className="px-5 py-10 text-center text-sm text-muted-foreground">No sales orders yet.</li>
              ) : (
                custScore.orders.slice(0, 20).map((so) => (
                  <li key={so.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm sm:px-5">
                    <Link className="mono font-medium text-secondary" to={`/app/sales/orders/${so.id}`}>{so.number}</Link>
                    <StatusBadge status={so.status} />
                    <Money value={so.grandTotal} />
                  </li>
                ))
              )
            ) : null}
          </ul>
        </Panel>
      ) : null}

      {tab === 'products' ? (
        <Panel padded={false} large className="overflow-hidden">
          <div className="sf-surface-pad border-b border-border/80">
            <SectionHeading title="Catalog links" hint={kind === 'suppliers' ? 'SKUs linked to this supplier.' : 'Associations appear on sales order lines.'} />
          </div>
          <ul className="divide-y divide-border/80">
            {kind === 'suppliers' && supplierScore ? (
              supplierScore.products.length === 0 ? (
                <li className="px-5 py-10 text-center text-sm text-muted-foreground">No catalog associations.</li>
              ) : (
                supplierScore.products.slice(0, 40).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm sm:px-5">
                    <Link className="text-secondary" to={`/app/products/${p.id}`}>{p.sku} · {p.name}</Link>
                    <Money value={p.purchasePrice} />
                  </li>
                ))
              )
            ) : (
              <li className="px-5 py-10 text-center text-sm text-muted-foreground">Customer product associations appear on sales order lines in History.</li>
            )}
          </ul>
        </Panel>
      ) : null}

      {tab === 'docs' ? (
        <Panel padded={false} large className="overflow-hidden">
          <div className="sf-surface-pad border-b border-border/80">
            <SectionHeading title="Documents" hint="Metadata only in this workspace." />
          </div>
          <ul className="divide-y divide-border/80">
            {(row.documents ?? []).length === 0 ? (
              <li className="px-5 py-10 text-center text-sm text-muted-foreground">No document metadata on file.</li>
            ) : (
              row.documents.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3.5 text-sm sm:px-5">
                  <span>{doc.name}</span>
                  <span className="text-xs text-muted-foreground">{doc.type} · {formatDate(doc.uploadedAt)}</span>
                </li>
              ))
            )}
          </ul>
        </Panel>
      ) : null}
    </div>
  )
}

export function RequisitionPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [warehouseFilter, setWarehouseFilter] = useState('all')
  const [warehouseId, setWarehouseId] = useState(data.warehouses[0]?.id ?? '')
  const [lines, setLines] = useState([{ productId: data.products.find((p) => !p.deletedAt)?.id ?? '', qty: 10 }])
  const [notes, setNotes] = useState('')

  const rows = useMemo(
    () =>
      data.requisitions.filter(
        (r) =>
          (statusFilter === 'all' || r.status === statusFilter) &&
          (warehouseFilter === 'all' || r.warehouseId === warehouseFilter),
      ),
    [data.requisitions, statusFilter, warehouseFilter],
  )

  const stats = useMemo(() => {
    const openReq = data.requisitions.filter((r) => r.status === 'draft' || r.status === 'submitted')
    const converted = data.requisitions.filter((r) => r.status === 'converted').length
    const draft = data.requisitions.filter((r) => r.status === 'draft').length
    const submitted = data.requisitions.filter((r) => r.status === 'submitted').length
    const linesQty = openReq.reduce((s, r) => s + r.lines.reduce((a, l) => a + l.qty, 0), 0)
    return { total: data.requisitions.length, open: openReq.length, converted, draft, submitted, linesQty }
  }, [data.requisitions])

  const columns = useMemo<ColumnDef<Requisition, unknown>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'PR',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span>,
      },
      {
        id: 'site',
        header: 'Site',
        accessorFn: (r) => nameOf(data.warehouses, r.warehouseId),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{nameOf(data.warehouses, row.original.warehouseId)}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.notes || 'No notes'}</p>
          </div>
        ),
      },
      {
        id: 'lines',
        header: 'Lines',
        accessorFn: (r) => r.lines.length,
        cell: ({ row }) => (
          <span className="tabular">
            {row.original.lines.length} · {formatQty(row.original.lines.reduce((s, l) => s + l.qty, 0))}
          </span>
        ),
      },
      {
        accessorKey: 'neededBy',
        header: 'Needed by',
        cell: ({ row }) => formatDate(row.original.neededBy),
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ row }) => formatDate(row.original.createdAt),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original
          return (
            <div className="flex flex-wrap justify-end gap-2" onClick={(e) => e.stopPropagation()}>
              {(r.status === 'draft' || r.status === 'submitted') && user && can(user.roleKey, 'procurement', 'create') ? (
                <Button
                  size="sm"
                  onClick={() => {
                    let id = ''
                    const ok = run(() => {
                      id = convertRequisition(r.id)
                    }, 'Draft PO created')
                    if (ok) navigate(`/app/procurement/orders/${id}`)
                  }}
                >
                  Convert
                </Button>
              ) : null}
              {r.purchaseOrderId ? (
                <Button size="sm" variant="outline" asChild>
                  <Link to={`/app/procurement/orders/${r.purchaseOrderId}`}>Open PO</Link>
                </Button>
              ) : null}
            </div>
          )
        },
      },
    ],
    [data.warehouses, navigate, user],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Procurement"
        title="Requisitions"
        description="Capture site demand, then convert open requests into draft purchase orders."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/app/procurement/orders')}>
              Purchase orders
            </Button>
            {user && can(user.roleKey, 'procurement', 'create') ? <Button onClick={() => setOpen(true)}>New requisition</Button> : null}
          </div>
        }
      />
      <ProcurementNav active="requisitions" />
      <ProcurementPipeline requisitions={data.requisitions} purchaseOrders={data.purchaseOrders} goodsReceipts={data.goodsReceipts} />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Total" value={String(stats.total)} hint="All requisitions" />
        <Kpi label="Draft" value={String(stats.draft)} hint="Not submitted" />
        <Kpi label="Submitted" value={String(stats.submitted)} hint="Ready to convert" tone={stats.submitted ? 'warn' : 'good'} />
        <Kpi label="Open" value={String(stats.open)} hint="Draft + submitted" tone={stats.open ? 'warn' : 'good'} />
        <Kpi label="Converted" value={String(stats.converted)} hint="Linked to a PO" tone="good" />
        <Kpi label="Open line qty" value={formatQty(stats.linesQty)} hint="Units still requested" />
      </div>

      {!data.requisitions.length && !open ? (
        <Panel large>
          <EmptyState
            title="No requisitions yet"
            body="Raise a site request when stock needs replenishment. Convert it to a draft PO when ready."
            action={user && can(user.roleKey, 'procurement', 'create') ? <Button onClick={() => setOpen(true)}>New requisition</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search PR number, site, or notes"
          emptyTitle="No requisitions match"
          emptyBody="Try another status or site filter."
          canExport={!!user && can(user.roleKey, 'procurement', 'export')}
          exportName="requisitions"
          toExport={(r) => ({
            Number: r.number,
            Warehouse: nameOf(data.warehouses, r.warehouseId),
            Status: r.status,
            Lines: r.lines.length,
            Qty: r.lines.reduce((s, l) => s + l.qty, 0),
            NeededBy: r.neededBy,
            PO: r.purchaseOrderId ? data.purchaseOrders.find((p) => p.id === r.purchaseOrderId)?.number ?? '' : '',
          })}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="draft">Draft</option>
                <option value="submitted">Submitted</option>
                <option value="converted">Converted</option>
                <option value="cancelled">Cancelled</option>
              </SelectInput>
              <SelectInput className="w-auto min-w-[10rem]" value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)} aria-label="Filter site">
                <option value="all">All sites</option>
                {data.warehouses.filter((w) => !w.deletedAt).map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </SelectInput>
            </>
          }
        />
      )}

      {open ? (
        <Panel large className="max-w-2xl">
          <SectionHeading title="New requisition" hint="Add one or more product lines, then convert to a draft PO when ready." />
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              const ok = run(
                () =>
                  createRequisition({
                    warehouseId,
                    notes,
                    lines: lines.map((l) => ({ productId: l.productId, qty: Number(l.qty) })),
                  }),
                'Requisition created',
              )
              if (ok) {
                setOpen(false)
                setNotes('')
                setLines([{ productId: data.products.find((p) => !p.deletedAt)?.id ?? '', qty: 10 }])
              }
            }}
          >
            <Field label="Warehouse">
              <SelectInput value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
                {data.warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_100px]">
                <Field label={index === 0 ? 'Product' : ' '}>
                  <SelectInput
                    value={line.productId}
                    onChange={(e) => setLines((rows) => rows.map((r, i) => (i === index ? { ...r, productId: e.target.value } : r)))}
                  >
                    {data.products
                      .filter((p) => !p.deletedAt)
                      .slice(0, 80)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} · {p.name}
                        </option>
                      ))}
                  </SelectInput>
                </Field>
                <Field label={index === 0 ? 'Qty' : ' '}>
                  <TextInput
                    type="number"
                    min={1}
                    value={line.qty}
                    onChange={(e) => setLines((rows) => rows.map((r, i) => (i === index ? { ...r, qty: Number(e.target.value) } : r)))}
                  />
                </Field>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLines((rows) => [...rows, { productId: data.products.find((p) => !p.deletedAt)?.id ?? '', qty: 5 }])}
            >
              Add line
            </Button>
            <Field label="Notes">
              <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button type="submit">Submit</Button>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}
    </div>
  )
}

function ScanSkuBanner({ label }: { label: string }) {
  const [params] = useSearchParams()
  const scanSku = params.get('scanSku')
  if (!scanSku) return null
  return (
    <aside className="mb-4 rounded-[12px] border border-border bg-muted/60 px-4 py-3 text-sm">
      <p className="font-medium">Barcode scan · {label}</p>
      <p className="mt-1 text-secondary-text">
        Prefill from SKU <span className="mono font-semibold">{scanSku}</span>. Open a document that includes this product to continue receive / pick / transfer.
      </p>
    </aside>
  )
}

export function PurchaseOrdersPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const scanSku = params.get('scanSku')?.toLowerCase()
  const analytics = useMemo(() => procurementAnalytics(data), [data])
  const [statusFilter, setStatusFilter] = useState('all')
  const rows = useMemo(() => {
    const productId = scanSku
      ? data.products.find((p) => p.sku.toLowerCase() === scanSku || p.barcode === scanSku)?.id
      : null
    return data.purchaseOrders.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (productId && !p.lines.some((l) => l.productId === productId)) return false
      return true
    })
  }, [data.purchaseOrders, data.products, statusFilter, scanSku])
  const awaitingReceive = useMemo(
    () => data.purchaseOrders.filter((p) => ['ordered', 'approved', 'partially_received'].includes(p.status)).length,
    [data.purchaseOrders],
  )
  const columns = useMemo<ColumnDef<PurchaseOrder, unknown>[]>(
    () => [
      { accessorKey: 'number', header: 'PO', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span> },
      {
        id: 'supplier',
        header: 'Supplier',
        accessorFn: (p) => nameOf(data.suppliers, p.supplierId),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{nameOf(data.suppliers, row.original.supplierId)}</p>
            <p className="truncate text-xs text-muted-foreground">{nameOf(data.warehouses, row.original.warehouseId)}</p>
          </div>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'orderDate', header: 'Ordered', cell: ({ row }) => formatDate(row.original.orderDate) },
      {
        accessorKey: 'expectedDate',
        header: 'Expected',
        cell: ({ row }) => formatDate(row.original.expectedDate),
      },
      {
        id: 'progress',
        header: 'Receive',
        accessorFn: (p) => {
          const ordered = p.lines.reduce((s, l) => s + l.qty, 0)
          const received = p.lines.reduce((s, l) => s + l.receivedQty, 0)
          return ordered ? received / ordered : 0
        },
        cell: ({ row }) => {
          const ordered = row.original.lines.reduce((s, l) => s + l.qty, 0)
          const received = row.original.lines.reduce((s, l) => s + l.receivedQty, 0)
          const pct = ordered ? Math.round((received / ordered) * 100) : 0
          return (
            <div className="min-w-[5.5rem]">
              <p className="text-xs tabular">
                {formatQty(received)} / {formatQty(ordered)}
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-secondary" style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
            </div>
          )
        },
      },
      { accessorKey: 'grandTotal', header: 'Total', cell: ({ row }) => <Money value={row.original.grandTotal} /> },
    ],
    [data.suppliers, data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Procurement"
        title="Purchase orders"
        description="Draft → Submitted → Approved → Ordered → Received → Closed."
        actions={user && can(user.roleKey, 'procurement', 'create') ? <Button onClick={() => navigate('/app/procurement/orders/new')}>New PO</Button> : null}
      />
      <ProcurementNav active="orders" />
      <ProcurementPipeline requisitions={data.requisitions} purchaseOrders={data.purchaseOrders} goodsReceipts={data.goodsReceipts} />
      <ScanSkuBanner label="Receiving scan" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <Panel>
          <SectionHeading title="Receiving scan" hint="Scan a SKU to filter POs that still need goods receipt." />
          <ScanWorkstation compact initialMode="receive" />
        </Panel>
        <Panel>
          <SectionHeading title="Top suppliers" hint="Spend on received / closed POs." />
          <ul className="space-y-2.5">
            {analytics.topSuppliers.length ? (
              analytics.topSuppliers.map((s, i) => (
                <li key={s.supplierId} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="mr-2 text-[11px] font-semibold text-muted-foreground">{i + 1}.</span>
                    {s.name}
                  </span>
                  <Money value={s.spend} />
                </li>
              ))
            ) : (
              <li className="text-sm text-muted-foreground">No spend yet.</li>
            )}
          </ul>
        </Panel>
      </div>
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
        <Kpi label="Open PO value" value={<Money value={analytics.openValue} />} hint={`${analytics.openPoCount} open`} />
        <Kpi label="Awaiting receive" value={String(awaitingReceive)} hint="Ordered / partial" tone={awaitingReceive ? 'warn' : 'good'} />
        <Kpi label="Receipts (30d)" value={formatQty(analytics.receiptQty)} hint={`${analytics.receiptCount} GRNs`} />
        <Kpi label="Top supplier" value={analytics.topSuppliers[0]?.name ?? '—'} hint={analytics.topSuppliers[0] ? 'By spend' : 'No spend yet'} />
        <Kpi label="Top spend" value={<Money value={analytics.topSuppliers[0]?.spend ?? 0} />} hint="Received / closed POs" />
      </div>
      {!data.purchaseOrders.length ? (
        <Panel large>
          <EmptyState
            title="No purchase orders"
            body="Create a draft PO or convert a requisition to start buying."
            action={user && can(user.roleKey, 'procurement', 'create') ? <Button onClick={() => navigate('/app/procurement/orders/new')}>New PO</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search PO or supplier"
          emptyTitle="No purchase orders match"
          emptyBody="Try another status filter or clear the barcode scan."
          canExport={!!user && can(user.roleKey, 'procurement', 'export')}
          exportName="purchase-orders"
          toExport={(p) => ({
            Number: p.number,
            Supplier: nameOf(data.suppliers, p.supplierId),
            Warehouse: nameOf(data.warehouses, p.warehouseId),
            Status: p.status,
            Total: p.grandTotal,
            Date: p.orderDate,
          })}
          onRowClick={(p) => navigate(`/app/procurement/orders/${p.id}`)}
          toolbar={
            <SelectInput className="w-auto min-w-[9rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
              <option value="all">All statuses</option>
              {['draft', 'submitted', 'approved', 'ordered', 'partially_received', 'received', 'closed', 'rejected', 'cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </SelectInput>
          }
        />
      )}
    </div>
  )
}

export function PurchaseOrderCreatePage() { return <OrderCreate kind="po" /> }
export function SalesOrderCreatePage() { return <OrderCreate kind="so" /> }

function OrderCreate({ kind }: { kind: 'po' | 'so' }) {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const navigate = useNavigate()
  const parties = kind === 'po' ? data.suppliers : data.customers
  const [partyId, setPartyId] = useState(parties.filter((p) => !p.deletedAt)[0]?.id ?? '')
  const [warehouseId, setWarehouseId] = useState(data.warehouses[0]?.id ?? '')
  const [lines, setLines] = useState([{ productId: data.products.find((p) => !p.deletedAt)?.id ?? '', qty: 10 }])
  const [notes, setNotes] = useState('')
  const backTo = kind === 'po' ? '/app/procurement/orders' : '/app/sales/orders'

  if (!hydrated) return <PageSkeleton variant="form" />

  return (
    <div className="sf-stack w-full max-w-2xl">
      <BackLink to={backTo}>{kind === 'po' ? 'Purchase orders' : 'Sales orders'}</BackLink>
      <PageHeader
        eyebrow={kind === 'po' ? 'Procurement' : 'Sales'}
        title={kind === 'po' ? 'New purchase order' : 'New sales order'}
        description="Tax splits CGST/SGST inside Maharashtra and IGST for every other state."
      />
      {kind === 'po' ? <ProcurementNav active="orders" /> : <SalesNav active="orders" />}
      <Panel large>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const payload = {
            partyId,
            warehouseId,
            notes,
            lines: lines.map((line) => {
              const product = data.products.find((p) => p.id === line.productId)
              return {
                productId: line.productId,
                qty: Number(line.qty),
                unitPrice: kind === 'po' ? product?.purchasePrice ?? 0 : product?.salePrice ?? 0,
              }
            }),
          }
          let id = ''
          const ok = run(() => {
            id = kind === 'po' ? createPurchaseOrder(payload) : createSalesOrder(payload)
          }, 'Draft saved')
          if (ok) navigate(kind === 'po' ? `/app/procurement/orders/${id}` : `/app/sales/orders/${id}`)
        }}
      >
        <Field label={kind === 'po' ? 'Supplier' : 'Customer'}>
          <SelectInput value={partyId} onChange={(e) => setPartyId(e.target.value)}>
            {parties.filter((p) => !p.deletedAt).map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Warehouse">
          <SelectInput value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {data.warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </SelectInput>
        </Field>
        {lines.map((line, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_100px]">
            <Field label={index === 0 ? 'Product' : ' '}>
              <SelectInput
                value={line.productId}
                onChange={(e) => setLines((rows) => rows.map((r, i) => (i === index ? { ...r, productId: e.target.value } : r)))}
              >
                {data.products.filter((p) => !p.deletedAt).slice(0, 80).map((p) => (
                  <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label={index === 0 ? 'Qty' : ' '}>
              <TextInput
                type="number"
                min={1}
                value={line.qty}
                onChange={(e) => setLines((rows) => rows.map((r, i) => (i === index ? { ...r, qty: Number(e.target.value) } : r)))}
              />
            </Field>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setLines((rows) => [...rows, { productId: data.products.find((p) => !p.deletedAt)?.id ?? '', qty: 5 }])}>
          Add line
        </Button>
        <Field label="Notes"><TextArea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save draft</Button>
          <Button type="button" variant="outline" onClick={() => navigate(backTo)}>Cancel</Button>
        </div>
      </form>
      </Panel>
    </div>
  )
}

const PO_FLOW = ['draft', 'submitted', 'approved', 'ordered', 'partially_received', 'received', 'closed'] as const

export function PurchaseOrderDetailPage() {
  const { poId } = useParams()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const po = data.purchaseOrders.find((p) => p.id === poId)
  const [qtys, setQtys] = useState<Record<string, number>>({})
  const [locationId, setLocationId] = useState('')
  const [grnNotes, setGrnNotes] = useState('')
  const [discrepancy, setDiscrepancy] = useState<'none' | 'short' | 'over' | 'damage'>('none')
  const [confirm, setConfirm] = useState<null | { title: string; description: string; action: () => void; destructive?: boolean }>(null)

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!po) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/procurement/orders">Purchase orders</BackLink>
        <Panel large>
          <EmptyState title="Purchase order not found" body="It may have been removed from the sample dataset." action={<Button onClick={() => navigate('/app/procurement/orders')}>Back to POs</Button>} />
        </Panel>
      </div>
    )
  }
  const supplier = data.suppliers.find((s) => s.id === po.supplierId)
  const recvLocations = data.locations.filter((l) => l.warehouseId === po.warehouseId && l.status === 'active')
  const invoice = data.invoices.find((i) => i.referenceType === 'PO' && i.referenceId === po.id)
  const canReceive = ['ordered', 'approved', 'partially_received'].includes(po.status)
  const receivedUnits = po.lines.reduce((s, l) => s + l.receivedQty, 0)
  const orderedUnits = po.lines.reduce((s, l) => s + l.qty, 0)
  return (
    <div className="sf-stack">
      <BackLink to="/app/procurement/orders">Purchase orders</BackLink>
      <PageHeader
        eyebrow={po.number}
        title={supplier?.name ?? 'Supplier'}
        description={`${formatDate(po.orderDate)} · ${nameOf(data.warehouses, po.warehouseId)}`}
        actions={<StatusBadge status={po.status} />}
      />
      <ProcurementNav active="orders" />
      <FlowSteps steps={PO_FLOW} current={po.status} />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Order total" value={<Money value={po.grandTotal} />} hint={`Tax ${po.taxTotal.toLocaleString('en-IN')}`} />
        <Kpi label="Lines" value={String(po.lines.length)} />
        <Kpi label="Ordered qty" value={formatQty(orderedUnits)} />
        <Kpi label="Received qty" value={formatQty(receivedUnits)} tone={receivedUnits < orderedUnits && canReceive ? 'warn' : 'good'} />
      </div>
      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Lines" hint="Receive quantities unlock when the PO is ordered." />
        </div>
        <div className="p-4 sm:p-5">
          <Lines lines={po.lines} products={data.products} receive={canReceive ? { qtys, setQtys } : undefined} />
        </div>
      </Panel>
      {canReceive ? (
        <Panel>
          <SectionHeading title="Goods receipt" hint="Over-receive is blocked unless enabled in Settings." />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Receive location">
              <SelectInput value={locationId} onChange={(e) => setLocationId(e.target.value)}>
                <option value="">Default receiving bin</option>
                {recvLocations.map((l) => (
                  <option key={l.id} value={l.id}>{l.code}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Discrepancy">
              <SelectInput value={discrepancy} onChange={(e) => setDiscrepancy(e.target.value as typeof discrepancy)}>
                <option value="none">None</option>
                <option value="short">Short</option>
                <option value="over">Over</option>
                <option value="damage">Damage</option>
              </SelectInput>
            </Field>
            <Field label="GRN notes"><TextInput value={grnNotes} onChange={(e) => setGrnNotes(e.target.value)} /></Field>
          </div>
        </Panel>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {po.status === 'draft' && user && can(user.roleKey, 'procurement', 'edit') ? (
          <Button onClick={() => setConfirm({ title: 'Submit purchase order?', description: 'Sends this draft for approval.', action: () => run(() => submitPurchaseOrder(po.id), 'Submitted') })}>Submit</Button>
        ) : null}
        {po.status === 'submitted' && user && can(user.roleKey, 'procurement', 'approve') ? (
          <Button onClick={() => setConfirm({ title: 'Approve purchase order?', description: `${po.number} will move to Approved.`, action: () => run(() => approvePurchaseOrder(po.id), 'Approved') })}>Approve</Button>
        ) : null}
        {po.status === 'submitted' && user && can(user.roleKey, 'procurement', 'approve') ? (
          <Button variant="outline" onClick={() => setConfirm({ title: 'Reject purchase order?', description: 'You can reopen the PO as draft later.', destructive: true, action: () => run(() => rejectPurchaseOrder(po.id, 'Rejected in approval'), 'Rejected') })}>Reject</Button>
        ) : null}
        {po.status === 'approved' && user && can(user.roleKey, 'procurement', 'edit') ? (
          <Button onClick={() => setConfirm({ title: 'Mark as ordered?', description: 'Confirms the order is placed with the supplier. Receiving unlocks next.', action: () => run(() => orderPurchaseOrder(po.id), 'Ordered') })}>Mark ordered</Button>
        ) : null}
        {po.status === 'rejected' && user && can(user.roleKey, 'procurement', 'edit') ? (
          <Button variant="outline" onClick={() => run(() => reopenRejectedPurchaseOrder(po.id), 'Reopened as draft')}>Reopen draft</Button>
        ) : null}
        {['draft', 'submitted', 'approved', 'ordered', 'partially_received'].includes(po.status) && user && can(user.roleKey, 'procurement', 'delete') ? (
          <Button variant="danger" onClick={() => setConfirm({ title: 'Cancel purchase order?', description: 'Cancelled POs cannot receive stock.', destructive: true, action: () => run(() => cancelPurchaseOrder(po.id, 'Cancelled by user'), 'Cancelled') })}>Cancel</Button>
        ) : null}
        {canReceive && user && can(user.roleKey, 'procurement', 'edit') ? (
          <Button
            onClick={() =>
              setConfirm({
                title: 'Post goods receipt?',
                description: 'On-hand will increase at the receiving location. Over-receive is blocked unless enabled in Settings.',
                action: () =>
                  run(
                    () =>
                      receivePurchaseOrder(
                        po.id,
                        Object.fromEntries(po.lines.map((l) => [l.id, qtys[l.id] ?? Math.max(0, l.qty - l.receivedQty)])),
                        { locationId: locationId || undefined, notes: grnNotes, discrepancy },
                      ),
                    'Receipt posted',
                  ),
              })
            }
          >
            Post receipt
          </Button>
        ) : null}
        {po.status === 'received' && user && can(user.roleKey, 'procurement', 'edit') ? (
          <Button onClick={() => run(() => closePurchaseOrder(po.id), 'Closed')}>Close PO</Button>
        ) : null}
        {['received', 'closed', 'partially_received'].includes(po.status) && !invoice && user && can(user.roleKey, 'procurement', 'edit') ? (
          <Button variant="outline" onClick={() => run(() => createPurchaseInvoiceFromPo(po.id), 'Invoice raised')}>Raise supplier invoice</Button>
        ) : null}
        {invoice &&
        invoice.status !== 'paid' &&
        user &&
        (can(user.roleKey, 'finance', 'edit') || can(user.roleKey, 'procurement', 'edit')) ? (
          <Button variant="outline" onClick={() => run(() => recordPurchasePayment(invoice.id, roundPay(invoice.total - invoice.paid)), 'Payment recorded')}>
            Record payment
          </Button>
        ) : null}
        {invoice ? <span className="text-xs text-muted-foreground">Invoice {invoice.number} · {invoice.status} · paid <Money value={invoice.paid} /></span> : null}
        <Button variant="outline" onClick={() => navigate('/app/returns/new')}>Purchase return</Button>
      </div>
      {confirm ? (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={confirm.title}
          description={confirm.description}
          destructive={confirm.destructive}
          onConfirm={confirm.action}
        />
      ) : null}
    </div>
  )
}

function roundPay(n: number) {
  return Math.round(n * 100) / 100
}

export function ReceiptsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [discFilter, setDiscFilter] = useState('all')
  const analytics = useMemo(() => procurementAnalytics(data), [data])

  const rows = useMemo(
    () => data.goodsReceipts.filter((g) => discFilter === 'all' || g.discrepancy === discFilter),
    [data.goodsReceipts, discFilter],
  )

  const stats = useMemo(() => {
    const flagged = data.goodsReceipts.filter((g) => g.discrepancy !== 'none').length
    const qty = data.goodsReceipts.reduce((s, g) => s + g.lines.reduce((a, l) => a + l.qty, 0), 0)
    return {
      total: data.goodsReceipts.length,
      flagged,
      qty,
      recent: analytics.receiptCount,
      recentQty: analytics.receiptQty,
    }
  }, [data.goodsReceipts, analytics])

  const columns = useMemo<ColumnDef<GoodsReceipt, unknown>[]>(
    () => [
      { accessorKey: 'number', header: 'GRN', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span> },
      {
        id: 'po',
        header: 'PO / Supplier',
        accessorFn: (g) => data.purchaseOrders.find((p) => p.id === g.purchaseOrderId)?.number ?? '',
        cell: ({ row }) => {
          const po = data.purchaseOrders.find((p) => p.id === row.original.purchaseOrderId)
          return (
            <div className="min-w-0">
              <Link className="font-medium text-secondary" to={`/app/procurement/orders/${row.original.purchaseOrderId}`}>
                {po?.number}
              </Link>
              <p className="truncate text-xs text-muted-foreground">{po ? nameOf(data.suppliers, po.supplierId) : '—'}</p>
            </div>
          )
        },
      },
      {
        id: 'site',
        header: 'Site',
        accessorFn: (g) => nameOf(data.warehouses, g.warehouseId),
      },
      {
        id: 'qty',
        header: 'Qty',
        accessorFn: (g) => g.lines.reduce((s, l) => s + l.qty, 0),
        cell: ({ row }) => formatQty(row.original.lines.reduce((s, l) => s + l.qty, 0)),
      },
      {
        id: 'value',
        header: 'Value',
        accessorFn: (g) => g.lines.reduce((s, l) => s + l.qty * l.unitCost, 0),
        cell: ({ row }) => <Money value={row.original.lines.reduce((s, l) => s + l.qty * l.unitCost, 0)} />,
      },
      {
        accessorKey: 'discrepancy',
        header: 'Discrepancy',
        cell: ({ row }) => <StatusBadge status={row.original.discrepancy === 'none' ? 'posted' : row.original.discrepancy} />,
      },
      { accessorKey: 'receivedAt', header: 'When', cell: ({ row }) => formatDateTime(row.original.receivedAt) },
    ],
    [data.purchaseOrders, data.suppliers, data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Procurement"
        title="Goods receipts"
        description="Posted GRNs already increased on-hand at the receiving location. Flagged rows need follow-up."
        actions={
          <Button variant="outline" onClick={() => navigate('/app/procurement/orders')}>
            Open POs
          </Button>
        }
      />
      <ProcurementNav active="receipts" />
      <ProcurementPipeline requisitions={data.requisitions} purchaseOrders={data.purchaseOrders} goodsReceipts={data.goodsReceipts} />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
        <Kpi label="All GRNs" value={String(stats.total)} hint="Lifetime receipts" />
        <Kpi label="Receipts (30d)" value={String(stats.recent)} hint={`${formatQty(stats.recentQty)} units`} tone="good" />
        <Kpi label="Units received" value={formatQty(stats.qty)} hint="All time" />
        <Kpi label="Flagged" value={String(stats.flagged)} hint="Short / over / damage" tone={stats.flagged ? 'warn' : 'good'} />
        <Kpi label="Clean GRNs" value={String(Math.max(0, stats.total - stats.flagged))} hint="No discrepancy" />
      </div>
      {!data.goodsReceipts.length ? (
        <Panel large>
          <EmptyState
            title="No goods receipts yet"
            body="Post a receipt from an ordered purchase order to land stock into a bin."
            action={<Button onClick={() => navigate('/app/procurement/orders')}>Browse purchase orders</Button>}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search GRN, PO, or site"
          emptyTitle="No receipts match"
          emptyBody="Try another discrepancy filter."
          canExport={!!user && can(user.roleKey, 'procurement', 'export')}
          exportName="goods-receipts"
          toExport={(g) => {
            const po = data.purchaseOrders.find((p) => p.id === g.purchaseOrderId)
            return {
              GRN: g.number,
              PO: po?.number ?? '',
              Supplier: po ? nameOf(data.suppliers, po.supplierId) : '',
              Warehouse: nameOf(data.warehouses, g.warehouseId),
              Qty: g.lines.reduce((s, l) => s + l.qty, 0),
              Value: Math.round(g.lines.reduce((s, l) => s + l.qty * l.unitCost, 0)),
              Discrepancy: g.discrepancy,
              When: g.receivedAt,
            }
          }}
          onRowClick={(g) => navigate(`/app/procurement/orders/${g.purchaseOrderId}`)}
          toolbar={
            <SelectInput className="w-auto min-w-[9rem]" value={discFilter} onChange={(e) => setDiscFilter(e.target.value)} aria-label="Filter discrepancy">
              <option value="all">All discrepancies</option>
              <option value="none">Clean</option>
              <option value="short">Short</option>
              <option value="over">Over</option>
              <option value="damage">Damage</option>
            </SelectInput>
          }
        />
      )}
    </div>
  )
}

const SO_FLOW = ['draft', 'confirmed', 'reserved', 'picking', 'packed', 'shipped', 'delivered', 'closed'] as const

export function SalesOrdersPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const scanSku = params.get('scanSku')?.toLowerCase()
  const analytics = useMemo(() => salesAnalytics(data), [data])
  const [statusFilter, setStatusFilter] = useState('all')
  const rows = useMemo(() => {
    const productId = scanSku
      ? data.products.find((p) => p.sku.toLowerCase() === scanSku || p.barcode === scanSku)?.id
      : null
    return data.salesOrders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (productId && !o.lines.some((l) => l.productId === productId)) return false
      return true
    })
  }, [data.salesOrders, data.products, statusFilter, scanSku])
  const fulfillment = useMemo(
    () => data.salesOrders.filter((o) => ['reserved', 'picking', 'packed'].includes(o.status)).length,
    [data.salesOrders],
  )
  const columns = useMemo<ColumnDef<SalesOrder, unknown>[]>(
    () => [
      { accessorKey: 'number', header: 'SO', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span> },
      {
        id: 'customer',
        header: 'Customer',
        accessorFn: (o) => nameOf(data.customers, o.customerId),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{nameOf(data.customers, row.original.customerId)}</p>
            <p className="truncate text-xs text-muted-foreground">{nameOf(data.warehouses, row.original.warehouseId)}</p>
          </div>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'orderDate', header: 'Ordered', cell: ({ row }) => formatDate(row.original.orderDate) },
      {
        id: 'lines',
        header: 'Lines',
        accessorFn: (o) => o.lines.length,
        cell: ({ row }) => (
          <span className="tabular">
            {row.original.lines.length} · {formatQty(row.original.lines.reduce((s, l) => s + l.qty, 0))}
          </span>
        ),
      },
      { accessorKey: 'grandTotal', header: 'Total', cell: ({ row }) => <Money value={row.original.grandTotal} /> },
    ],
    [data.customers, data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Sales"
        title="Sales orders"
        description="Draft → Confirmed → Reserved → Picking → Packed → Shipped → Delivered → Closed."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/app/sales/shipments')}>
              Shipments
            </Button>
            {user && can(user.roleKey, 'sales', 'create') ? <Button onClick={() => navigate('/app/sales/orders/new')}>New SO</Button> : null}
          </div>
        }
      />
      <SalesNav active="orders" />
      <SalesPipeline salesOrders={data.salesOrders} shipments={data.shipments} />
      <ScanSkuBanner label="Picking scan" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
        <Panel>
          <SectionHeading title="Picking scan" hint="Scan a SKU to filter orders still in fulfillment." />
          <ScanWorkstation compact initialMode="pick" />
        </Panel>
        <Panel>
          <SectionHeading title="Top customers" hint="Revenue on shipped / delivered orders." />
          <ul className="space-y-2.5">
            {analytics.topCustomers.length ? (
              analytics.topCustomers.map((c, i) => (
                <li key={c.customerId} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="mr-2 text-[11px] font-semibold text-muted-foreground">{i + 1}.</span>
                    {c.name}
                  </span>
                  <Money value={c.revenue} />
                </li>
              ))
            ) : (
              <li className="text-sm text-muted-foreground">No revenue yet.</li>
            )}
          </ul>
        </Panel>
      </div>
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
        <Kpi label="Open SO value" value={<Money value={analytics.openValue} />} hint={`${analytics.openCount} open`} />
        <Kpi label="In fulfillment" value={String(fulfillment)} hint="Reserved / pick / pack" tone={fulfillment ? 'warn' : 'good'} />
        <Kpi label="Revenue (30d)" value={<Money value={analytics.revenue30} />} hint={`${analytics.delivered30} delivered`} tone="good" />
        <Kpi label="Top customer" value={analytics.topCustomers[0]?.name ?? '—'} />
        <Kpi label="Top revenue" value={<Money value={analytics.topCustomers[0]?.revenue ?? 0} />} />
      </div>
      {!data.salesOrders.length ? (
        <Panel large>
          <EmptyState
            title="No sales orders"
            body="Create a draft SO to start fulfillment and shipping."
            action={user && can(user.roleKey, 'sales', 'create') ? <Button onClick={() => navigate('/app/sales/orders/new')}>New SO</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search SO or customer"
          emptyTitle="No sales orders match"
          emptyBody="Try another status filter or clear the barcode scan."
          canExport={!!user && can(user.roleKey, 'sales', 'export')}
          exportName="sales-orders"
          toExport={(o) => ({
            Number: o.number,
            Customer: nameOf(data.customers, o.customerId),
            Warehouse: nameOf(data.warehouses, o.warehouseId),
            Status: o.status,
            Total: o.grandTotal,
            Date: o.orderDate,
          })}
          onRowClick={(o) => navigate(`/app/sales/orders/${o.id}`)}
          toolbar={
            <SelectInput className="w-auto min-w-[9rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
              <option value="all">All statuses</option>
              {[...SO_FLOW, 'cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </SelectInput>
          }
        />
      )}
    </div>
  )
}

export function SalesOrderDetailPage() {
  const { soId } = useParams()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const so = data.salesOrders.find((s) => s.id === soId)
  const [carrier, setCarrier] = useState('Delhivery')
  const [awb, setAwb] = useState('')
  const [confirm, setConfirm] = useState<null | { title: string; description: string; action: () => void; destructive?: boolean }>(null)

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!so) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/sales/orders">Sales orders</BackLink>
        <Panel large>
          <EmptyState title="Sales order not found" body="It may have been removed from the sample dataset." action={<Button onClick={() => navigate('/app/sales/orders')}>Back to orders</Button>} />
        </Panel>
      </div>
    )
  }
  const edit = !!user && can(user.roleKey, 'sales', 'edit')
  const approve = !!user && can(user.roleKey, 'sales', 'approve')
  const shipment = data.shipments.find((s) => s.salesOrderId === so.id)
  const invoice = data.invoices.find((i) => i.referenceType === 'SO' && i.referenceId === so.id)
  const pickLocCode = data.locations.find((l) => l.warehouseId === so.warehouseId && l.code.includes('-PCK-A01'))?.code ?? 'Pick bin'
  const orderedQty = so.lines.reduce((s, l) => s + l.qty, 0)
  return (
    <div className="sf-stack">
      <BackLink to="/app/sales/orders">Sales orders</BackLink>
      <PageHeader
        eyebrow={so.number}
        title={nameOf(data.customers, so.customerId)}
        description={`${formatDate(so.orderDate)} · ${nameOf(data.warehouses, so.warehouseId)}`}
        actions={<StatusBadge status={so.status} />}
      />
      <SalesNav active="orders" />
      <FlowSteps steps={SO_FLOW} current={so.status} />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Order total" value={<Money value={so.grandTotal} />} hint={`Tax ${so.taxTotal.toLocaleString('en-IN')}`} />
        <Kpi label="Lines" value={String(so.lines.length)} />
        <Kpi label="Ordered qty" value={formatQty(orderedQty)} />
        <Kpi label="Status" value={so.status.replaceAll('_', ' ')} hint="Workflow step" />
      </div>
      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Lines" hint="Reservation and ship deduct from available stock." />
        </div>
        <div className="p-4 sm:p-5">
          <Lines lines={so.lines} products={data.products} />
        </div>
      </Panel>

      {['reserved', 'picking', 'packed'].includes(so.status) ? (
        <Panel>
          <SectionHeading title={so.status === 'packed' ? 'Pack list' : 'Pick list'} hint={`Default pick face · ${pickLocCode}`} />
          <ul className="space-y-2 text-sm">
            {so.lines.map((line) => {
              const product = data.products.find((p) => p.id === line.productId)
              return (
                <li key={line.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2 last:border-0">
                  <span className="font-medium">{product?.sku} · {product?.name}</span>
                  <span className="mono text-xs text-muted-foreground">{pickLocCode}</span>
                  <span className="tabular">Pick {formatQty(line.qty)}</span>
                </li>
              )
            })}
          </ul>
        </Panel>
      ) : null}

      {so.status === 'packed' && edit ? (
        <Panel>
          <SectionHeading title="Ship" hint="Creates a shipment with carrier tracking." />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Carrier">
              <SelectInput value={carrier} onChange={(e) => setCarrier(e.target.value)}>
                {['Delhivery', 'Blue Dart', 'DTDC', 'Xpressbees'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="AWB / tracking"><TextInput value={awb} onChange={(e) => setAwb(e.target.value)} placeholder="Auto if blank" /></Field>
          </div>
        </Panel>
      ) : null}

      {shipment ? (
        <Panel>
          <SectionHeading title={`Shipment ${shipment.number}`} hint={`${shipment.carrier} · AWB ${shipment.awb}`} />
          <ol className="space-y-2 text-sm">
            {(shipment.events ?? []).map((ev) => (
              <li key={ev.id} className="flex justify-between gap-2 border-b border-border/80 pb-2 last:border-0">
                <span>{ev.label} · {ev.location}</span>
                <span className="text-xs text-muted-foreground">{formatDateTime(ev.at)}</span>
              </li>
            ))}
          </ol>
        </Panel>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {so.status === 'draft' && approve ? (
          <Button onClick={() => setConfirm({ title: 'Confirm sales order?', description: 'Checks credit limit before confirming.', action: () => run(() => confirmSalesOrder(so.id), 'Confirmed') })}>Confirm</Button>
        ) : null}
        {so.status === 'confirmed' && edit ? (
          <Button onClick={() => setConfirm({ title: 'Reserve stock?', description: 'Fails if available quantity is insufficient at the pick location.', action: () => run(() => reserveSalesOrder(so.id), 'Reserved') })}>Reserve stock</Button>
        ) : null}
        {so.status === 'reserved' && edit ? <Button onClick={() => run(() => progressSalesOrder(so.id, 'picking'), 'Picking')}>Start picking</Button> : null}
        {so.status === 'picking' && edit ? <Button onClick={() => run(() => progressSalesOrder(so.id, 'packed'), 'Packed')}>Mark packed</Button> : null}
        {so.status === 'packed' && edit ? (
          <Button
            onClick={() =>
              setConfirm({
                title: 'Ship order?',
                description: 'Deducts on-hand, clears reservation, and creates a shipment with tracking.',
                action: () => run(() => shipSalesOrder(so.id, { carrier, awb: awb || undefined }), 'Shipped'),
              })
            }
          >
            Ship
          </Button>
        ) : null}
        {so.status === 'shipped' && edit ? (
          <Button onClick={() => setConfirm({ title: 'Confirm delivery?', description: 'Raises a sales invoice for this order.', action: () => run(() => deliverSalesOrder(so.id), 'Delivered') })}>Deliver & invoice</Button>
        ) : null}
        {so.status === 'delivered' && edit ? <Button onClick={() => run(() => closeSalesOrder(so.id), 'Closed')}>Close order</Button> : null}
        {!['shipped', 'delivered', 'closed', 'cancelled'].includes(so.status) && user && can(user.roleKey, 'sales', 'delete') ? (
          <Button variant="danger" onClick={() => setConfirm({ title: 'Cancel sales order?', description: 'Releases any open reservations.', destructive: true, action: () => run(() => cancelSalesOrder(so.id), 'Cancelled') })}>Cancel</Button>
        ) : null}
        {invoice ? (
          <>
            <Button variant="outline" onClick={() => downloadSalesInvoicePdf(data, so, invoice)}>Download invoice PDF</Button>
            {invoice.status !== 'paid' &&
            invoice.status !== 'void' &&
            user &&
            (can(user.roleKey, 'finance', 'edit') || can(user.roleKey, 'sales', 'edit')) ? (
              <Button variant="outline" onClick={() => run(() => recordSalesPayment(invoice.id, Math.round((invoice.total - invoice.paid) * 100) / 100), 'Payment recorded')}>Record payment</Button>
            ) : null}
            {invoice.status !== 'void' && edit ? (
              <Button variant="outline" onClick={() => run(() => simulateSalesRefund(invoice.id), 'Refund recorded')}>Issue refund</Button>
            ) : null}
            <span className="text-xs text-muted-foreground">Invoice {invoice.number} · {invoice.status} · paid <Money value={invoice.paid} /></span>
          </>
        ) : null}
        <Button variant="outline" onClick={() => navigate('/app/returns/new')}>Sales return</Button>
      </div>
      {confirm ? (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={confirm.title}
          description={confirm.description}
          destructive={confirm.destructive}
          onConfirm={confirm.action}
        />
      ) : null}
    </div>
  )
}

export function ShipmentsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState('all')
  const [carrierFilter, setCarrierFilter] = useState('all')

  const carriers = useMemo(() => [...new Set(data.shipments.map((s) => s.carrier).filter(Boolean))], [data.shipments])
  const rows = useMemo(
    () =>
      data.shipments.filter(
        (s) =>
          (statusFilter === 'all' || s.status === statusFilter) &&
          (carrierFilter === 'all' || s.carrier === carrierFilter),
      ),
    [data.shipments, statusFilter, carrierFilter],
  )

  const stats = useMemo(() => {
    const shipped = data.shipments.filter((s) => s.status === 'shipped').length
    const delivered = data.shipments.filter((s) => s.status === 'delivered').length
    const qty = data.shipments.reduce((sum, s) => sum + s.lines.reduce((a, l) => a + l.qty, 0), 0)
    return { total: data.shipments.length, shipped, delivered, qty, carriers: carriers.length }
  }, [data.shipments, carriers.length])

  const columns = useMemo<ColumnDef<Shipment, unknown>[]>(
    () => [
      { accessorKey: 'number', header: 'Shipment', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span> },
      {
        id: 'so',
        header: 'SO / Customer',
        accessorFn: (s) => data.salesOrders.find((o) => o.id === s.salesOrderId)?.number ?? '',
        cell: ({ row }) => {
          const so = data.salesOrders.find((o) => o.id === row.original.salesOrderId)
          return (
            <div className="min-w-0">
              <Link className="font-medium text-secondary" to={`/app/sales/orders/${row.original.salesOrderId}`}>
                {so?.number}
              </Link>
              <p className="truncate text-xs text-muted-foreground">{so ? nameOf(data.customers, so.customerId) : '—'}</p>
            </div>
          )
        },
      },
      {
        id: 'site',
        header: 'Site',
        accessorFn: (s) => nameOf(data.warehouses, s.warehouseId),
      },
      { accessorKey: 'carrier', header: 'Carrier' },
      { accessorKey: 'awb', header: 'AWB', cell: ({ row }) => <span className="mono text-xs">{row.original.awb}</span> },
      {
        id: 'qty',
        header: 'Qty',
        accessorFn: (s) => s.lines.reduce((a, l) => a + l.qty, 0),
        cell: ({ row }) => formatQty(row.original.lines.reduce((a, l) => a + l.qty, 0)),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'shippedAt', header: 'Shipped', cell: ({ row }) => formatDateTime(row.original.shippedAt) },
    ],
    [data.salesOrders, data.customers, data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Sales"
        title="Shipments"
        description="Carrier, AWB, and tracking events from fulfilled sales orders."
        actions={
          <Button variant="outline" onClick={() => navigate('/app/sales/orders')}>
            Sales orders
          </Button>
        }
      />
      <SalesNav active="shipments" />
      <SalesPipeline salesOrders={data.salesOrders} shipments={data.shipments} />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Shipments" value={String(stats.total)} hint={`${stats.carriers} carriers`} />
        <Kpi label="In flight" value={String(stats.shipped)} hint="Not yet delivered" tone={stats.shipped ? 'warn' : 'good'} />
        <Kpi label="Delivered" value={String(stats.delivered)} tone="good" />
        <Kpi label="Units shipped" value={formatQty(stats.qty)} hint="All time" />
        <Kpi label="Open SOs" value={String(data.salesOrders.filter((o) => ['confirmed', 'reserved', 'picking', 'packed', 'shipped'].includes(o.status)).length)} hint="Still in pipeline" />
      </div>
      {!data.shipments.length ? (
        <Panel large>
          <EmptyState
            title="No shipments yet"
            body="Ship a packed sales order to create carrier tracking here."
            action={<Button onClick={() => navigate('/app/sales/orders')}>Browse sales orders</Button>}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search shipment, AWB, or customer"
          emptyTitle="No shipments match"
          emptyBody="Try another status or carrier filter."
          canExport={!!user && can(user.roleKey, 'sales', 'export')}
          exportName="shipments"
          toExport={(s) => {
            const so = data.salesOrders.find((o) => o.id === s.salesOrderId)
            return {
              Shipment: s.number,
              SO: so?.number ?? '',
              Customer: so ? nameOf(data.customers, so.customerId) : '',
              Carrier: s.carrier,
              AWB: s.awb,
              Qty: s.lines.reduce((a, l) => a + l.qty, 0),
              Status: s.status,
              Shipped: s.shippedAt,
            }
          }}
          onRowClick={(s) => navigate(`/app/sales/orders/${s.salesOrderId}`)}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
              </SelectInput>
              <SelectInput className="w-auto min-w-[9rem]" value={carrierFilter} onChange={(e) => setCarrierFilter(e.target.value)} aria-label="Filter carrier">
                <option value="all">All carriers</option>
                {carriers.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </SelectInput>
            </>
          }
        />
      )}
    </div>
  )
}

const TR_FLOW = ['requested', 'approved', 'in_transit', 'partially_received', 'received'] as const

export function TransfersPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const scanSku = params.get('scanSku')?.toLowerCase()
  const [statusFilter, setStatusFilter] = useState('all')
  const rows = useMemo(() => {
    const productId = scanSku
      ? data.products.find((p) => p.sku.toLowerCase() === scanSku || p.barcode === scanSku)?.id
      : null
    return data.transfers.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (productId && !t.lines.some((l) => l.productId === productId)) return false
      return true
    })
  }, [data.transfers, data.products, statusFilter, scanSku])
  const open = data.transfers.filter((t) => ['requested', 'approved', 'in_transit', 'partially_received'].includes(t.status))
  const inTransitUnits = open.reduce((s, t) => s + t.lines.reduce((a, l) => a + l.inTransitQty, 0), 0)
  const awaitingApproval = data.transfers.filter((t) => t.status === 'requested').length
  const discrepancies = data.transfers.filter((t) => t.status === 'discrepancy').length
  const received = data.transfers.filter((t) => t.status === 'received').length
  const columns = useMemo<ColumnDef<Transfer, unknown>[]>(
    () => [
      { accessorKey: 'number', header: 'Transfer', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span> },
      {
        id: 'route',
        header: 'Route',
        accessorFn: (t) => `${nameOf(data.warehouses, t.fromWarehouseId)} → ${nameOf(data.warehouses, t.toWarehouseId)}`,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">
              {nameOf(data.warehouses, row.original.fromWarehouseId)} → {nameOf(data.warehouses, row.original.toWarehouseId)}
            </p>
            <p className="truncate text-xs text-muted-foreground">{row.original.notes || `${row.original.lines.length} line(s)`}</p>
          </div>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'requestedAt', header: 'Requested', cell: ({ row }) => formatDate(row.original.requestedAt) },
      {
        id: 'transit',
        header: 'In transit',
        accessorFn: (t) => t.lines.reduce((s, l) => s + l.inTransitQty, 0),
        cell: ({ row }) => formatQty(row.original.lines.reduce((s, l) => s + l.inTransitQty, 0)),
      },
      {
        id: 'qty',
        header: 'Qty',
        accessorFn: (t) => t.lines.reduce((s, l) => s + l.qty, 0),
        cell: ({ row }) => formatQty(row.original.lines.reduce((s, l) => s + l.qty, 0)),
      },
    ],
    [data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Logistics"
        title="Stock transfers"
        description="Dispatch removes source on-hand into document in-transit. Destination on-hand rises only on receive — never duplicated."
        actions={user && can(user.roleKey, 'transfers', 'create') ? <Button onClick={() => navigate('/app/transfers/new')}>New transfer</Button> : null}
      />
      <ScanSkuBanner label="Transfer scan" />
      <Panel>
        <SectionHeading title="Transfer scan" hint="Scan a SKU to filter transfers that still need dispatch or receive." />
        <ScanWorkstation compact initialMode="transfer" />
      </Panel>
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Open" value={String(open.length)} hint="Active pipeline" tone={open.length ? 'warn' : 'good'} />
        <Kpi label="Awaiting approval" value={String(awaitingApproval)} hint="Requested" tone={awaitingApproval ? 'warn' : 'good'} />
        <Kpi label="In transit units" value={formatQty(inTransitUnits)} tone={inTransitUnits ? 'warn' : 'good'} />
        <Kpi label="Discrepancies" value={String(discrepancies)} tone={discrepancies ? 'bad' : 'good'} />
        <Kpi label="Received" value={String(received)} hint="Completed moves" tone="good" />
      </div>
      {!data.transfers.length ? (
        <Panel large>
          <EmptyState
            title="No transfers yet"
            body="Request an inter-site move when one warehouse needs stock from another."
            action={user && can(user.roleKey, 'transfers', 'create') ? <Button onClick={() => navigate('/app/transfers/new')}>New transfer</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search transfer or warehouse"
          emptyTitle="No transfers match"
          emptyBody="Try another status filter or clear the barcode scan."
          canExport={!!user && can(user.roleKey, 'transfers', 'export')}
          exportName="stock-transfers"
          toExport={(t) => ({
            Number: t.number,
            From: nameOf(data.warehouses, t.fromWarehouseId),
            To: nameOf(data.warehouses, t.toWarehouseId),
            Status: t.status,
            Qty: t.lines.reduce((s, l) => s + l.qty, 0),
            InTransit: t.lines.reduce((s, l) => s + l.inTransitQty, 0),
          })}
          onRowClick={(t) => navigate(`/app/transfers/${t.id}`)}
          toolbar={
            <SelectInput className="w-auto min-w-[9rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
              <option value="all">All statuses</option>
              {[...TR_FLOW, 'discrepancy', 'rejected', 'cancelled'].map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </SelectInput>
          }
        />
      )}
    </div>
  )
}

export function TransferCreatePage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [fromWarehouseId, setFrom] = useState(data.warehouses[0]?.id ?? '')
  const [toWarehouseId, setTo] = useState(data.warehouses[1]?.id ?? '')
  const [fromLocationId, setFromLoc] = useState('')
  const [toLocationId, setToLoc] = useState('')
  const [notes, setNotes] = useState('Replenishment')
  const [lines, setLines] = useState([{ productId: data.products.find((p) => !p.deletedAt)?.id ?? '', qty: 2 }])
  const fromLocs = data.locations.filter((l) => l.warehouseId === fromWarehouseId && l.status === 'active')
  const toLocs = data.locations.filter((l) => l.warehouseId === toWarehouseId && l.status === 'active')

  if (!hydrated) return <PageSkeleton variant="form" />

  return (
    <div className="sf-stack w-full max-w-2xl">
      <BackLink to="/app/transfers">Transfers</BackLink>
      <PageHeader
        eyebrow="Logistics"
        title="Request transfer"
        description={`Step ${step} of 3 · Available stock is checked at source before dispatch.`}
      />
      <FlowSteps
        steps={['route', 'lines', 'review']}
        current={step === 1 ? 'route' : step === 2 ? 'lines' : 'review'}
        labelFor={(s) => (s === 'route' ? 'Route' : s === 'lines' ? 'Lines' : 'Review')}
      />
      <Panel large>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (step < 3) {
            setStep((s) => s + 1)
            return
          }
          let id = ''
          const ok = run(
            () => {
              id = createTransfer({
                fromWarehouseId,
                toWarehouseId,
                fromLocationId: fromLocationId || undefined,
                toLocationId: toLocationId || undefined,
                notes,
                lines: lines.map((l) => ({ productId: l.productId, qty: Number(l.qty) })),
              })
            },
            'Requested',
          )
          if (ok) navigate(`/app/transfers/${id}`)
        }}
      >
        {step === 1 ? (
          <>
            <Field label="From warehouse">
              <SelectInput value={fromWarehouseId} onChange={(e) => { setFrom(e.target.value); setFromLoc('') }}>
                {data.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </SelectInput>
            </Field>
            <Field label="To warehouse">
              <SelectInput value={toWarehouseId} onChange={(e) => { setTo(e.target.value); setToLoc('') }}>
                {data.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </SelectInput>
            </Field>
            <Field label="From location (optional)">
              <SelectInput value={fromLocationId} onChange={(e) => setFromLoc(e.target.value)}>
                <option value="">Default pick bin</option>
                {fromLocs.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
              </SelectInput>
            </Field>
            <Field label="To location (optional)">
              <SelectInput value={toLocationId} onChange={(e) => setToLoc(e.target.value)}>
                <option value="">Default pick bin</option>
                {toLocs.map((l) => <option key={l.id} value={l.id}>{l.code}</option>)}
              </SelectInput>
            </Field>
          </>
        ) : null}
        {step === 2 ? (
          <>
            {lines.map((line, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_100px]">
                <Field label={index === 0 ? 'Product' : ' '}>
                  <SelectInput value={line.productId} onChange={(e) => setLines((rows) => rows.map((r, i) => (i === index ? { ...r, productId: e.target.value } : r)))}>
                    {data.products.filter((p) => !p.deletedAt).slice(0, 80).map((p) => (
                      <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>
                    ))}
                  </SelectInput>
                </Field>
                <Field label={index === 0 ? 'Qty' : ' '}>
                  <TextInput type="number" min={1} value={line.qty} onChange={(e) => setLines((rows) => rows.map((r, i) => (i === index ? { ...r, qty: Number(e.target.value) } : r)))} />
                </Field>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setLines((rows) => [...rows, { productId: data.products.find((p) => !p.deletedAt)?.id ?? '', qty: 2 }])}>
              Add line
            </Button>
            <Field label="Notes"><TextArea value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          </>
        ) : null}
        {step === 3 ? (
          <div className="space-y-2 text-sm">
            <p>{nameOf(data.warehouses, fromWarehouseId)} → {nameOf(data.warehouses, toWarehouseId)}</p>
            <ul className="divide-y divide-border rounded-[10px] border border-border">
              {lines.map((line, i) => (
                <li key={i} className="flex justify-between px-3 py-2">
                  <span>{data.products.find((p) => p.id === line.productId)?.sku}</span>
                  <span className="tabular">{formatQty(line.qty)}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">{notes}</p>
          </div>
        ) : null}
        <div className="flex gap-2 pt-2">
          {step > 1 ? <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>Back</Button> : null}
          <Button type="button" variant="outline" onClick={() => navigate('/app/transfers')}>Cancel</Button>
          <Button type="submit">{step < 3 ? 'Continue' : 'Submit request'}</Button>
        </div>
      </form>
      </Panel>
    </div>
  )
}

export function TransferDetailPage() {
  const { transferId } = useParams()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const tr = data.transfers.find((t) => t.id === transferId)
  const [qtys, setQtys] = useState<Record<string, number>>({})
  const [toLocationId, setToLocationId] = useState('')
  const [discKind, setDiscKind] = useState<'short' | 'damage'>('short')
  const [discNotes, setDiscNotes] = useState('')
  const [confirm, setConfirm] = useState<null | { title: string; description: string; action: () => void; destructive?: boolean }>(null)

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!tr) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/transfers">Transfers</BackLink>
        <Panel large>
          <EmptyState title="Transfer not found" body="This transfer is missing from the domain store." action={<Button onClick={() => navigate('/app/transfers')}>Back to transfers</Button>} />
        </Panel>
      </div>
    )
  }
  const edit = !!user && can(user.roleKey, 'transfers', 'edit')
  const approve = !!user && can(user.roleKey, 'transfers', 'approve')
  const canReceive = tr.status === 'in_transit' || tr.status === 'partially_received'
  const toLocs = data.locations.filter((l) => l.warehouseId === tr.toWarehouseId && l.status === 'active')
  const totalQty = tr.lines.reduce((s, l) => s + l.qty, 0)
  const transitQty = tr.lines.reduce((s, l) => s + l.inTransitQty, 0)
  const receivedQty = tr.lines.reduce((s, l) => s + l.receivedQty, 0)
  return (
    <div className="sf-stack">
      <BackLink to="/app/transfers">Transfers</BackLink>
      <PageHeader
        eyebrow={tr.number}
        title={`${nameOf(data.warehouses, tr.fromWarehouseId)} → ${nameOf(data.warehouses, tr.toWarehouseId)}`}
        description={tr.notes || 'Inter-warehouse stock move'}
        actions={<StatusBadge status={tr.status} />}
      />
      <FlowSteps
        steps={TR_FLOW}
        current={tr.status}
        labelFor={(step) => (step === 'in_transit' ? 'dispatched / in transit' : step.replaceAll('_', ' '))}
      />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-3">
        <Kpi label="Requested" value={formatQty(totalQty)} />
        <Kpi label="In transit" value={formatQty(transitQty)} tone={transitQty ? 'warn' : 'good'} />
        <Kpi label="Received" value={formatQty(receivedQty)} tone="good" />
      </div>
      {tr.discrepancy !== 'none' ? (
        <Panel className="border-danger/30 bg-danger/5">
          <p className="text-sm font-medium text-danger">Discrepancy ({tr.discrepancy})</p>
          <p className="mt-1 text-sm text-secondary-text">{tr.discrepancyNotes || '—'}</p>
        </Panel>
      ) : null}
      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Lines" hint="Source availability is checked at dispatch." />
        </div>
        <ul className="divide-y divide-border/80">
          {tr.lines.map((line) => {
            const product = data.products.find((p) => p.id === line.productId)
            const sourceAvail = stockNoteAvailable(line.productId, tr.fromWarehouseId, tr.fromLocationId)
            const destAvail = stockNoteAvailable(line.productId, tr.toWarehouseId, tr.toLocationId)
            return (
              <li key={line.id} className="grid gap-2 px-4 py-3.5 text-sm sm:px-5 md:grid-cols-[1fr_90px_90px_90px_140px]">
                <div>
                  <p className="font-medium">
                    {product?.sku} · {product?.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Source avail {formatQty(sourceAvail)} · Dest avail {formatQty(destAvail)}
                  </p>
                </div>
                <span className="tabular">Qty {formatQty(line.qty)}</span>
                <span className="tabular">Transit {formatQty(line.inTransitQty)}</span>
                <span className="tabular">Recv {formatQty(line.receivedQty)}</span>
                {canReceive && edit ? (
                  <TextInput
                    type="number"
                    aria-label="Receive quantity"
                    defaultValue={line.inTransitQty}
                    onChange={(e) => setQtys((q) => ({ ...q, [line.id]: Number(e.target.value) }))}
                  />
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </li>
            )
          })}
        </ul>
      </Panel>
      {canReceive && edit ? (
        <Panel>
          <SectionHeading title="Receive" hint="Partial receive leaves remainder in transit." />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Receive into location">
              <SelectInput value={toLocationId} onChange={(e) => setToLocationId(e.target.value)}>
                <option value="">Document destination bin</option>
                {toLocs.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.code}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Discrepancy notes (if closing short/damage)">
              <TextInput value={discNotes} onChange={(e) => setDiscNotes(e.target.value)} placeholder="Optional" />
            </Field>
          </div>
        </Panel>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {tr.status === 'requested' && approve ? (
          <Button onClick={() => setConfirm({ title: 'Approve transfer?', description: 'Allows dispatch from the source warehouse.', action: () => run(() => approveTransfer(tr.id), 'Approved') })}>Approve</Button>
        ) : null}
        {tr.status === 'requested' && approve ? (
          <Button variant="outline" onClick={() => setConfirm({ title: 'Reject transfer?', description: 'Request can be cancelled afterward.', destructive: true, action: () => run(() => rejectTransfer(tr.id), 'Rejected') })}>Reject</Button>
        ) : null}
        {tr.status === 'approved' && edit ? (
          <Button
            onClick={() =>
              setConfirm({
                title: 'Dispatch transfer?',
                description: 'Source on-hand decreases immediately. Destination is unchanged until receive.',
                action: () => run(() => dispatchTransfer(tr.id), 'Dispatched'),
              })
            }
          >
            Dispatch
          </Button>
        ) : null}
        {canReceive && edit ? (
          <Button
            onClick={() =>
              setConfirm({
                title: 'Post receipt?',
                description: 'Moves in-transit qty onto destination on-hand. Partial receive leaves remainder in transit.',
                action: () =>
                  run(
                    () =>
                      receiveTransfer(
                        tr.id,
                        Object.fromEntries(tr.lines.map((l) => [l.id, qtys[l.id] ?? l.inTransitQty])),
                        { toLocationId: toLocationId || undefined },
                      ),
                    'Received',
                  ),
              })
            }
          >
            Receive
          </Button>
        ) : null}
        {canReceive && edit ? (
          <>
            <SelectInput className="w-auto" value={discKind} onChange={(e) => setDiscKind(e.target.value as 'short' | 'damage')} aria-label="Discrepancy kind">
              <option value="short">Short</option>
              <option value="damage">Damage</option>
            </SelectInput>
            <Button
              variant="outline"
              onClick={() =>
                setConfirm({
                  title: 'Close discrepancy?',
                  description: 'Writes off all remaining in-transit quantity (no destination receipt). Cannot be undone.',
                  destructive: true,
                  action: () => run(() => closeTransferDiscrepancy(tr.id, { kind: discKind, notes: discNotes }), 'Discrepancy closed'),
                })
              }
            >
              Close discrepancy
            </Button>
          </>
        ) : null}
        {['requested', 'approved', 'rejected'].includes(tr.status) && user && can(user.roleKey, 'transfers', 'delete') ? (
          <Button
            variant="danger"
            onClick={() =>
              setConfirm({
                title: 'Cancel transfer?',
                description: 'Only allowed before dispatch. No stock movement occurs.',
                destructive: true,
                action: () => run(() => cancelTransferRequest(tr.id, 'Cancelled by user'), 'Cancelled'),
              })
            }
          >
            Cancel
          </Button>
        ) : null}
      </div>
      {confirm ? (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={confirm.title}
          description={confirm.description}
          destructive={confirm.destructive}
          onConfirm={confirm.action}
        />
      ) : null}
    </div>
  )
}

const RETURN_REASONS = [
  'Damaged in transit',
  'Wrong item',
  'Defective',
  'Customer changed mind',
  'Quality rejection',
  'Short shipped / overage',
] as const

const RETURN_FLOW = ['requested', 'approved', 'received', 'closed'] as const

export function ReturnsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = useState('all')
  const [kindFilter, setKindFilter] = useState('all')

  const rows = useMemo(
    () =>
      data.returns.filter(
        (r) =>
          (statusFilter === 'all' || r.status === statusFilter) &&
          (kindFilter === 'all' || r.kind === kindFilter),
      ),
    [data.returns, statusFilter, kindFilter],
  )

  const kpis = useMemo(() => {
    const open = data.returns.filter((r) => r.status === 'requested' || r.status === 'approved').length
    const received = data.returns.filter((r) => r.status === 'received').length
    const restock = data.returns.filter((r) => r.disposition === 'restock').length
    const held = data.returns.filter((r) => r.disposition === 'damaged' || r.disposition === 'quarantine').length
    const customer = data.returns.filter((r) => r.kind === 'customer').length
    const supplier = data.returns.filter((r) => r.kind === 'supplier').length
    return { open, received, restock, held, total: data.returns.length, customer, supplier }
  }, [data.returns])

  const columns = useMemo<ColumnDef<ReturnDoc>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'RMA',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span>,
      },
      {
        accessorKey: 'kind',
        header: 'Type',
        cell: ({ row }) => (
          <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold capitalize text-secondary-text">
            {row.original.kind}
          </span>
        ),
      },
      {
        id: 'party',
        header: 'Party',
        accessorFn: (r) => nameOf([...data.customers, ...data.suppliers], r.partyId),
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{nameOf([...data.customers, ...data.suppliers], row.original.partyId)}</p>
            <p className="truncate text-xs text-muted-foreground">{row.original.reason}</p>
          </div>
        ),
      },
      {
        id: 'site',
        header: 'Site',
        accessorFn: (r) => nameOf(data.warehouses, r.warehouseId),
      },
      {
        accessorKey: 'disposition',
        header: 'Disposition',
        cell: ({ row }) =>
          row.original.disposition ? <StatusBadge status={row.original.disposition} /> : <span className="text-muted-foreground">—</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'lines',
        header: 'Qty',
        accessorFn: (r) => r.lines.reduce((s, l) => s + l.qty, 0),
        cell: ({ row }) => formatQty(row.original.lines.reduce((s, l) => s + l.qty, 0)),
      },
      {
        accessorKey: 'createdAt',
        header: 'Created',
        cell: ({ row }) => formatDate(row.original.createdAt),
      },
    ],
    [data.customers, data.suppliers, data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Reverse logistics"
        title="Returns"
        description="Customer and supplier RMAs — authorize, inspect, dispose, then restock or hold."
        actions={user && can(user.roleKey, 'returns', 'create') ? <Button onClick={() => navigate('/app/returns/new')}>New return</Button> : null}
      />
      <SalesNav active="returns" />
      <Panel large className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/40 to-transparent" aria-hidden />
        <SectionHeading title="RMA pipeline" hint="Request → approve → receive → close." />
        <div className="grid gap-3 sm:grid-cols-4">
          {[
            { label: 'Requested', value: data.returns.filter((r) => r.status === 'requested').length },
            { label: 'Approved', value: data.returns.filter((r) => r.status === 'approved').length },
            { label: 'Received', value: kpis.received },
            { label: 'Closed', value: data.returns.filter((r) => r.status === 'closed').length },
          ].map((step, i) => (
            <div key={step.label} className="rounded-[14px] border border-border/80 bg-card/50 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {i + 1}. {step.label}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular">{step.value}</p>
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="RMAs" value={String(kpis.total)} hint={`${kpis.customer} customer · ${kpis.supplier} supplier`} />
        <Kpi label="Open" value={String(kpis.open)} hint="Requested / approved" tone={kpis.open ? 'warn' : 'good'} />
        <Kpi label="Received" value={String(kpis.received)} tone="good" />
        <Kpi label="Restocked" value={String(kpis.restock)} />
        <Kpi label="Held" value={String(kpis.held)} hint="Damaged / quarantine" tone={kpis.held ? 'warn' : 'good'} />
        <Kpi label="Customer RMAs" value={String(kpis.customer)} />
      </div>
      {!data.returns.length ? (
        <Panel large>
          <EmptyState
            title="No returns yet"
            body="Raise a customer or supplier RMA when goods need to reverse into stock or back to a vendor."
            action={user && can(user.roleKey, 'returns', 'create') ? <Button onClick={() => navigate('/app/returns/new')}>New return</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search RMA, reason, party"
          emptyTitle="No returns match"
          emptyBody="Try another status or type filter."
          canExport={!!user && can(user.roleKey, 'returns', 'export')}
          exportName="returns"
          toExport={(r) => ({
            Number: r.number,
            Kind: r.kind,
            Status: r.status,
            Disposition: r.disposition ?? '',
            Reason: r.reason,
            Party: nameOf([...data.customers, ...data.suppliers], r.partyId),
            Warehouse: nameOf(data.warehouses, r.warehouseId),
            Created: r.createdAt,
          })}
          columns={columns}
          onRowClick={(r) => navigate(`/app/returns/${r.id}`)}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[8rem]" value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} aria-label="Filter type">
                <option value="all">All types</option>
                <option value="customer">Customer</option>
                <option value="supplier">Supplier</option>
              </SelectInput>
              <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                {[...RETURN_FLOW, 'rejected'].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </SelectInput>
            </>
          }
        />
      )}
    </div>
  )
}

export function ReturnCreatePage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const navigate = useNavigate()
  const [kind, setKind] = useState<'customer' | 'supplier'>('customer')
  const parties = kind === 'customer' ? data.customers : data.suppliers
  const [partyId, setPartyId] = useState(parties[0]?.id ?? '')
  const [warehouseId, setWarehouseId] = useState(data.warehouses[0]?.id ?? '')
  const [productId, setProductId] = useState(data.products.filter((p) => !p.deletedAt)[0]?.id ?? '')
  const [qty, setQty] = useState(1)
  const [reason, setReason] = useState<string>(RETURN_REASONS[0])
  const refs = kind === 'customer' ? data.salesOrders : data.purchaseOrders
  const [referenceId, setReferenceId] = useState(refs[0]?.id ?? '')

  if (!hydrated) return <PageSkeleton variant="form" />

  return (
    <div className="sf-stack w-full max-w-2xl">
      <BackLink to="/app/returns">Returns</BackLink>
      <PageHeader
        eyebrow="Reverse logistics"
        title="Request a return"
        description="Authorization starts here. Stock moves only after inspection and disposition."
      />
      <SalesNav active="returns" />
      <Panel large>
        <SectionHeading title="RMA details" hint="Pick the commercial document and the SKU coming back." />
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            let id = ''
            const ok = run(() => {
              id = createReturn({
                kind,
                partyId,
                warehouseId,
                referenceId,
                reason,
                productId,
                qty: Number(qty),
              })
            }, 'Requested')
            if (ok) navigate(`/app/returns/${id}`)
          }}
        >
          <Field label="Type">
            <SelectInput
              value={kind}
              onChange={(e) => {
                const next = e.target.value as 'customer' | 'supplier'
                setKind(next)
                setPartyId((next === 'customer' ? data.customers : data.suppliers)[0]?.id ?? '')
                setReferenceId((next === 'customer' ? data.salesOrders : data.purchaseOrders)[0]?.id ?? '')
                setReason(next === 'customer' ? RETURN_REASONS[0] : 'Quality rejection')
              }}
            >
              <option value="customer">Customer return</option>
              <option value="supplier">Supplier return</option>
            </SelectInput>
          </Field>
          <Field label="Party">
            <SelectInput value={partyId} onChange={(e) => setPartyId(e.target.value)}>
              {parties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Warehouse">
            <SelectInput value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
              {data.warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} · {w.name}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={kind === 'customer' ? 'Sales order' : 'Purchase order'}>
            <SelectInput value={referenceId} onChange={(e) => setReferenceId(e.target.value)}>
              {(kind === 'customer' ? data.salesOrders : data.purchaseOrders).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.number}
                </option>
              ))}
            </SelectInput>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Product">
              <SelectInput value={productId} onChange={(e) => setProductId(e.target.value)}>
                {data.products
                  .filter((p) => !p.deletedAt)
                  .slice(0, 80)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} · {p.name}
                    </option>
                  ))}
              </SelectInput>
            </Field>
          </div>
          <Field label="Quantity">
            <TextInput type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          </Field>
          <Field label="Reason">
            <SelectInput value={reason} onChange={(e) => setReason(e.target.value)}>
              {RETURN_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </SelectInput>
          </Field>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit">Request authorization</Button>
            <Button type="button" variant="outline" onClick={() => navigate('/app/returns')}>
              Cancel
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  )
}

export function ReturnDetailPage() {
  const { returnId } = useParams()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const row = data.returns.find((r) => r.id === returnId)
  const [inspectNotes, setInspectNotes] = useState('')
  const [disposition, setDisposition] = useState<ReturnDisposition>('restock')
  const [confirm, setConfirm] = useState<{ title: string; description: string; action: () => void; destructive?: boolean } | null>(null)

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!row) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/returns">Returns</BackLink>
        <Panel large>
          <EmptyState title="Return not found" body="This RMA may have been removed." action={<Button onClick={() => navigate('/app/returns')}>Back to returns</Button>} />
        </Panel>
      </div>
    )
  }

  const party = [...data.customers, ...data.suppliers].find((p) => p.id === row.partyId)
  const canApprove = user && can(user.roleKey, 'returns', 'approve')
  const canEdit = user && can(user.roleKey, 'returns', 'edit')
  const lineQty = row.lines.reduce((s, l) => s + l.qty, 0)
  const lineValue = row.lines.reduce((s, l) => s + l.qty * l.unitPrice, 0)

  return (
    <div className="sf-stack">
      <BackLink to="/app/returns">Returns</BackLink>
      <PageHeader
        eyebrow={row.number}
        title={row.reason}
        description={`${row.kind === 'customer' ? 'Customer' : 'Supplier'} · ${party?.name ?? 'Party'}`}
        actions={<StatusBadge status={row.status} />}
      />
      <SalesNav active="returns" />
      <FlowSteps steps={RETURN_FLOW} current={row.status} />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Lines qty" value={formatQty(lineQty)} />
        <Kpi label="Line value" value={<Money value={lineValue} />} />
        <Kpi label="Site" value={nameOf(data.warehouses, row.warehouseId)} />
        <Kpi
          label="Disposition"
          value={row.disposition ? row.disposition : 'Pending'}
          hint={row.disposition ? undefined : 'Set on receive'}
          tone={row.disposition === 'restock' ? 'good' : row.disposition ? 'warn' : undefined}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <SectionHeading title="Reference" hint="Source commercial document." />
          <p className="mono text-sm">
            {row.referenceType} · {row.referenceId}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">Created {formatDateTime(row.createdAt)}</p>
        </Panel>
        <Panel>
          <SectionHeading title="Settlement" hint="Refund / replacement state." />
          <p className="text-sm">
            Refund {row.refundStatus}
            {row.replacementSimulated ? ' · replacement issued' : ''}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{party?.name}</p>
        </Panel>
        <Panel>
          <SectionHeading title="Warehouse" hint="Where goods land or leave." />
          <p className="text-sm">{nameOf(data.warehouses, row.warehouseId)}</p>
        </Panel>
      </div>

      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Lines" hint="Inspected qty posts on receive." />
        </div>
        <ul className="divide-y divide-border/80">
          {row.lines.map((line) => {
            const product = data.products.find((p) => p.id === line.productId)
            return (
              <li key={line.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 text-sm sm:px-5">
                <span className="font-medium">
                  {product?.sku} · {product?.name}
                </span>
                <span className="tabular">
                  {formatQty(line.qty)} · <Money value={line.unitPrice} />
                </span>
              </li>
            )
          })}
        </ul>
      </Panel>

      {row.inspectionNotes ? (
        <Panel>
          <SectionHeading title="Inspection" />
          <p className="whitespace-pre-wrap text-sm">{row.inspectionNotes}</p>
        </Panel>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {row.status === 'requested' && canApprove ? (
          <>
            <Button onClick={() => run(() => approveReturn(row.id), 'Approved')}>Approve</Button>
            <Button
              variant="outline"
              onClick={() =>
                setConfirm({
                  title: 'Reject return',
                  description: `Reject ${row.number}? No stock will move.`,
                  destructive: true,
                  action: () => run(() => rejectReturn(row.id), 'Rejected'),
                })
              }
            >
              Reject
            </Button>
          </>
        ) : null}

        {row.status === 'approved' && canEdit ? (
          <Panel className="w-full">
            <SectionHeading title="Inspection & receive" hint="Choose disposition before posting stock." />
            <div className="space-y-3">
              <Field label="Inspection notes">
                <TextArea
                  value={inspectNotes}
                  onChange={(e) => setInspectNotes(e.target.value)}
                  placeholder="Visual QC, packaging, serial check…"
                  rows={3}
                />
              </Field>
              <Button
                variant="outline"
                onClick={() => run(() => inspectReturn(row.id, inspectNotes || row.inspectionNotes || 'Inspected'), 'Inspection saved')}
              >
                Save inspection
              </Button>
              <Field label="Disposition">
                <SelectInput value={disposition} onChange={(e) => setDisposition(e.target.value as ReturnDisposition)}>
                  <option value="restock">Restock (available ↑)</option>
                  <option value="damaged">Damaged bucket</option>
                  <option value="quarantine">Quarantine bucket</option>
                </SelectInput>
              </Field>
              <Button
                onClick={() =>
                  setConfirm({
                    title: 'Post return to stock',
                    description:
                      row.kind === 'customer'
                        ? disposition === 'restock'
                          ? 'Customer return will increase available stock.'
                          : `Customer return will receive then move qty into ${disposition}.`
                        : 'Supplier return will issue stock out of the warehouse.',
                    action: () =>
                      run(
                        () =>
                          receiveReturn(row.id, {
                            disposition,
                            inspectionNotes: inspectNotes || row.inspectionNotes,
                          }),
                        'Posted',
                      ),
                  })
                }
              >
                Receive & dispose
              </Button>
            </div>
          </Panel>
        ) : null}

        {row.status === 'received' && canEdit ? (
          <>
            {row.kind === 'customer' && row.refundStatus === 'none' ? (
              <Button variant="outline" onClick={() => run(() => simulateReturnRefund(row.id), 'Refund recorded')}>
                Issue refund
              </Button>
            ) : null}
            {row.kind === 'customer' && !row.replacementSimulated ? (
              <Button variant="outline" onClick={() => run(() => simulateReturnReplacement(row.id), 'Replacement issued')}>
                Issue replacement
              </Button>
            ) : null}
            <Button onClick={() => run(() => closeReturn(row.id), 'Closed')}>Close RMA</Button>
          </>
        ) : null}
      </div>

      {confirm ? (
        <ConfirmDialog
          open
          onOpenChange={(o) => !o && setConfirm(null)}
          title={confirm.title}
          description={confirm.description}
          destructive={confirm.destructive}
          onConfirm={() => {
            confirm.action()
            setConfirm(null)
          }}
        />
      ) : null}
    </div>
  )
}

function Lines({ lines, products, receive }: { lines: { id: string; productId: string; qty: number; receivedQty: number; lineTotal: number }[]; products: { id: string; sku: string; name: string }[]; receive?: { qtys: Record<string, number>; setQtys: (v: Record<string, number>) => void } }) {
  return (
    <div className="sf-surface overflow-hidden">
      {lines.map((line) => {
        const product = products.find((p) => p.id === line.productId)
        return (
          <div key={line.id} className="grid items-center gap-2 border-b border-border px-4 py-3 text-sm last:border-0 md:grid-cols-[1fr_100px_120px_140px]">
            <span>{product?.sku} · {product?.name}</span>
            <span className="tabular">{formatQty(line.qty)}</span>
            <span className="tabular text-muted-foreground">Recv {formatQty(line.receivedQty)}</span>
            {receive ? <TextInput type="number" aria-label="Receive now" defaultValue={Math.max(0, line.qty - line.receivedQty)} onChange={(e) => receive.setQtys({ ...receive.qtys, [line.id]: Number(e.target.value) })} /> : <Money value={line.lineTotal} />}
          </div>
        )
      })}
    </div>
  )
}
