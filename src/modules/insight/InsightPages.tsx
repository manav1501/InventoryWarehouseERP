import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import QRCode from 'react-qr-code'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { BackLink, EmptyState, Kpi, Money, PageHeader, Panel, SectionHeading, StatusBadge } from '@/components/common/chrome'
import { PageSkeleton } from '@/components/common/skeletons'
import { ScanWorkstation } from '@/components/barcode/ScanWorkstation'
import { ChartCard } from '@/components/charts/ChartCard'
import { SfTooltip } from '@/components/charts/ChartTooltip'
import { FinanceNav } from '@/components/finance/FinanceNav'
import { SimulationBanner } from '@/components/finance/SimulationBanner'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/primitives'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { REPORTS } from '@/config/navigation'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { cn } from '@/lib/cn'
import { formatDate, formatDateTime } from '@/lib/dates'
import { exportPdf, exportTable } from '@/lib/export/exportData'
import { formatInr } from '@/lib/money'
import { buildReport } from '@/lib/reports/reportService'
import { stockValue } from '@/lib/selectors'
import {
  adjustmentValueImpact,
  cogsSimulation,
  openPayables,
  openReceivables,
  writeOffValue,
} from '@/lib/valuation/summaries'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'
import type { Invoice, Payment, ScanEvent } from '@/types'

const DAY_MS = 86400000

const barcodeNav = [
  { id: 'scan', label: 'Scan', to: '/app/barcode' },
  { id: 'labels', label: 'Labels', to: '/app/barcode/labels' },
  { id: 'history', label: 'History', to: '/app/barcode/history' },
] as const

function BarcodeNav({ active }: { active: (typeof barcodeNav)[number]['id'] }) {
  return (
    <nav aria-label="Barcode sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {barcodeNav.map((item) => {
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

function scanModeOf(result: string) {
  const m = result.match(/· mode (\w+)/)
  return m?.[1] ?? 'lookup'
}

function scanMatched(s: ScanEvent) {
  return Boolean(s.productId || s.locationId)
}

export {
  SettingsPage,
  UsersPage,
  InvitePage,
  UserDetailPage,
  RolesPage,
  AuditPage,
  NotificationsPage,
} from '@/modules/foundation/FoundationPages'

export function BarcodePage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const scans = data.scans
  const recentScans = scans.slice(0, 10)

  const kpis = useMemo(() => {
    const start = Date.now() - DAY_MS
    const today = scans.filter((s) => new Date(s.at).getTime() >= start)
    const matched = scans.filter(scanMatched).length
    const miss = scans.length - matched
    const coded = data.products.filter((p) => !p.deletedAt && p.barcode).length
    const modes = new Set(scans.map((s) => scanModeOf(s.result))).size
    return { today: today.length, matched, miss, coded, total: scans.length, modes }
  }, [scans, data.products])

  if (!hydrated) return <PageSkeleton variant="list" rows={6} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Floor ops"
        title="Scan workstation"
        description="Enter or scan a barcode. Camera opens when the browser supports detection and permission is granted."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/app/barcode/labels">Labels</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/app/barcode/history">History</Link>
            </Button>
          </div>
        }
      />
      <BarcodeNav active="scan" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Scans today" value={String(kpis.today)} hint={`${kpis.total} all-time`} />
        <Kpi label="Matched" value={String(kpis.matched)} tone="good" hint="SKU or location hit" />
        <Kpi label="No match" value={String(kpis.miss)} tone={kpis.miss ? 'warn' : 'good'} />
        <Kpi label="Coded SKUs" value={String(kpis.coded)} hint="Products with barcode" />
        <Kpi label="Modes used" value={String(kpis.modes)} hint="Lookup · receive · pick…" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Panel large>
          <SectionHeading title="Workstation" hint="Modes route matched codes into receive, pick, transfer, or adjust." />
          {user && can(user.roleKey, 'barcode', 'create') ? (
            <ScanWorkstation />
          ) : (
            <EmptyState title="Scan not permitted" body="Your role can view barcode tools but cannot record scans." />
          )}
        </Panel>
        <Panel padded={false} className="overflow-hidden">
          <div className="sf-surface-pad border-b border-border/80">
            <SectionHeading title="Recent scans" hint="Latest workstation activity." />
          </div>
          {recentScans.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">No scans yet — run a lookup to start the trail.</p>
          ) : (
            <ul className="max-h-[28rem] divide-y divide-border/80 overflow-auto text-sm">
              {recentScans.map((s) => (
                <li key={s.id} className="px-4 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="mono text-xs font-medium">{s.code}</p>
                    <span className="shrink-0 text-[11px] capitalize text-muted-foreground">{scanModeOf(s.result)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-secondary-text">{s.result.replace(/ · mode \w+$/, '')}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(s.at)}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-border/80 p-3">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link to="/app/barcode/history">Full history</Link>
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  )
}

export function LabelsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const products = useMemo(() => data.products.filter((p) => !p.deletedAt), [data.products])
  const [query, setQuery] = useState('')
  const [trackingFilter, setTrackingFilter] = useState('all')
  const [selected, setSelected] = useState<string[]>([])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      if (trackingFilter !== 'all' && p.tracking !== trackingFilter) return false
      if (!q) return true
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      )
    })
  }, [products, query, trackingFilter])

  const sheet = useMemo(() => {
    if (selected.length) return filtered.filter((p) => selected.includes(p.id))
    return filtered.slice(0, 24)
  }, [filtered, selected])

  const kpis = useMemo(() => {
    const coded = products.filter((p) => p.barcode).length
    const missing = products.length - coded
    const qr = products.filter((p) => p.qrPayload).length
    return { total: products.length, coded, missing, qr, showing: filtered.length }
  }, [products, filtered.length])

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const selectVisible = () => setSelected(filtered.map((p) => p.id))

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Floor ops"
        title="Labels"
        description="QR generation plus barcode string display. Print a client-side PDF sheet for selected SKUs."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={selectVisible} disabled={!filtered.length}>
              Select visible
            </Button>
            <Button variant="outline" onClick={() => setSelected([])} disabled={!selected.length}>
              Clear
            </Button>
            <Button
              onClick={() =>
                exportPdf(
                  'STOCKFLOW labels',
                  selected.length ? `Label sheet · ${selected.length} selected` : 'Label sheet',
                  ['SKU', 'Name', 'Barcode', 'QR'],
                  sheet.map((p) => [p.sku, p.name, p.barcode, p.qrPayload]),
                )
              }
              disabled={!sheet.length || !(user && can(user.roleKey, 'barcode', 'export'))}
            >
              Download PDF
            </Button>
          </div>
        }
      />
      <BarcodeNav active="labels" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Catalog SKUs" value={String(kpis.total)} hint={`${kpis.showing} in view`} />
        <Kpi label="With barcode" value={String(kpis.coded)} tone="good" />
        <Kpi label="Missing barcode" value={String(kpis.missing)} tone={kpis.missing ? 'warn' : 'good'} />
        <Kpi label="QR payloads" value={String(kpis.qr)} />
        <Kpi label="Sheet size" value={String(sheet.length)} hint={selected.length ? 'Selection' : 'First 24 in view'} />
      </div>
      <Panel large>
        <SectionHeading title="Sheet filters" hint="Narrow the catalog before selecting labels to print." />
        <div className="flex flex-wrap gap-2">
          <TextInput
            className="min-w-[14rem] flex-1"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SKU, name, barcode"
            aria-label="Search labels"
          />
          <SelectInput
            className="w-auto min-w-[9rem]"
            value={trackingFilter}
            onChange={(e) => setTrackingFilter(e.target.value)}
            aria-label="Filter tracking"
          >
            <option value="all">All tracking</option>
            <option value="none">None</option>
            <option value="batch">Batch</option>
            <option value="serial">Serial</option>
            <option value="batch_serial">Batch + serial</option>
          </SelectInput>
        </div>
      </Panel>
      {!products.length ? (
        <Panel large>
          <EmptyState
            title="No products to label"
            body="Add catalog SKUs with barcodes before printing label sheets."
            action={
              <Button asChild variant="outline">
                <Link to="/app/products">Open catalog</Link>
              </Button>
            }
          />
        </Panel>
      ) : !filtered.length ? (
        <Panel large>
          <EmptyState title="No SKUs match" body="Try another search or tracking filter." />
        </Panel>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.slice(0, 48).map((p) => {
            const checked = selected.includes(p.id)
            return (
              <article
                key={p.id}
                className={cn(
                  'sf-surface relative flex flex-col p-4 transition',
                  checked ? 'ring-2 ring-secondary/40' : '',
                )}
              >
                <label className="absolute right-3 top-3 flex items-center gap-2 text-xs text-muted-foreground">
                  <Checkbox checked={checked} onCheckedChange={() => toggle(p.id)} aria-label={`Select ${p.sku}`} />
                  Print
                </label>
                <div className="flex justify-center rounded-[12px] bg-card/70 p-3">
                  <QRCode value={p.qrPayload || p.barcode || p.sku} size={96} />
                </div>
                <p className="mono mt-3 text-xs font-medium">{p.sku}</p>
                <p className="truncate text-sm font-medium">{p.name}</p>
                <p
                  className="mono mt-2 text-[10px] tracking-[0.2em] text-muted-foreground"
                  aria-label={`Barcode ${p.barcode}`}
                >
                  |{p.barcode || '—'}|
                </p>
                <p className="mono text-xs">{p.barcode || 'No barcode'}</p>
                <p className="mt-2 text-[11px] capitalize text-muted-foreground">{p.tracking.replaceAll('_', ' ')}</p>
              </article>
            )
          })}
        </div>
      )}
      {filtered.length > 48 ? (
        <p className="text-center text-xs text-muted-foreground">Showing first 48 of {filtered.length}. Narrow filters or select then export PDF.</p>
      ) : null}
    </div>
  )
}

export function ScanHistoryPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const [modeFilter, setModeFilter] = useState('all')
  const [matchFilter, setMatchFilter] = useState('all')

  const rows = useMemo(
    () =>
      data.scans.filter((s) => {
        if (modeFilter !== 'all' && scanModeOf(s.result) !== modeFilter) return false
        if (matchFilter === 'matched' && !scanMatched(s)) return false
        if (matchFilter === 'miss' && scanMatched(s)) return false
        return true
      }),
    [data.scans, modeFilter, matchFilter],
  )

  const kpis = useMemo(() => {
    const start = Date.now() - DAY_MS
    const today = data.scans.filter((s) => new Date(s.at).getTime() >= start).length
    const matched = data.scans.filter(scanMatched).length
    const miss = data.scans.length - matched
    const products = data.scans.filter((s) => s.productId).length
    const locations = data.scans.filter((s) => s.locationId).length
    return { total: data.scans.length, today, matched, miss, products, locations }
  }, [data.scans])

  const columns = useMemo<ColumnDef<ScanEvent>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.code}</span>,
      },
      {
        id: 'mode',
        header: 'Mode',
        accessorFn: (s) => scanModeOf(s.result),
        cell: ({ row }) => (
          <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold capitalize text-secondary-text">
            {scanModeOf(row.original.result)}
          </span>
        ),
      },
      {
        accessorKey: 'result',
        header: 'Result',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-sm">{row.original.result.replace(/ · mode \w+$/, '')}</p>
            <p className="text-xs text-muted-foreground">
              {scanMatched(row.original) ? (row.original.productId ? 'Product' : 'Location') : 'No match'}
            </p>
          </div>
        ),
      },
      {
        id: 'user',
        header: 'User',
        accessorFn: (s) => data.users.find((u) => u.id === s.userId)?.name ?? '',
        cell: ({ row }) => {
          const u = data.users.find((x) => x.id === row.original.userId)
          return <span className="text-sm">{u?.name ?? '—'}</span>
        },
      },
      {
        accessorKey: 'at',
        header: 'When',
        cell: ({ row }) => formatDateTime(row.original.at),
      },
    ],
    [data.users],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Floor ops"
        title="Scan history"
        description="Every workstation scan is persisted — filter by mode or match outcome."
        actions={
          <Button asChild variant="outline">
            <Link to="/app/barcode">Open workstation</Link>
          </Button>
        }
      />
      <BarcodeNav active="history" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="All scans" value={String(kpis.total)} />
        <Kpi label="Today" value={String(kpis.today)} />
        <Kpi label="Matched" value={String(kpis.matched)} tone="good" />
        <Kpi label="No match" value={String(kpis.miss)} tone={kpis.miss ? 'warn' : 'good'} />
        <Kpi label="Product hits" value={String(kpis.products)} />
        <Kpi label="Location hits" value={String(kpis.locations)} />
      </div>
      {!data.scans.length ? (
        <Panel large>
          <EmptyState
            title="No scans yet"
            body="Use the workstation to look up SKUs, barcodes, or location codes."
            action={
              <Button asChild>
                <Link to="/app/barcode">Open workstation</Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search code or result"
          emptyTitle="No scans match"
          emptyBody="Try another mode or match filter."
          canExport={!!user && can(user.roleKey, 'barcode', 'export')}
          exportName="scan-history"
          toExport={(s) => ({
            Code: s.code,
            Mode: scanModeOf(s.result),
            Result: s.result,
            Matched: scanMatched(s) ? 'yes' : 'no',
            User: data.users.find((u) => u.id === s.userId)?.name ?? '',
            At: s.at,
          })}
          columns={columns}
          toolbar={
            <>
              <SelectInput
                className="w-auto min-w-[8rem]"
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                aria-label="Filter mode"
              >
                <option value="all">All modes</option>
                <option value="lookup">Lookup</option>
                <option value="receive">Receiving</option>
                <option value="pick">Picking</option>
                <option value="transfer">Transfer</option>
                <option value="adjust">Adjustment</option>
              </SelectInput>
              <SelectInput
                className="w-auto min-w-[8rem]"
                value={matchFilter}
                onChange={(e) => setMatchFilter(e.target.value)}
                aria-label="Filter match"
              >
                <option value="all">All results</option>
                <option value="matched">Matched</option>
                <option value="miss">No match</option>
              </SelectInput>
            </>
          }
        />
      )}
    </div>
  )
}

const AGING_REF = '2026-12-15'

function agingBucket(dueOn: string, today = new Date(AGING_REF).getTime()) {
  const days = Math.round((today - new Date(dueOn).getTime()) / DAY_MS)
  if (days <= 0) return 'Current' as const
  if (days <= 30) return '1–30' as const
  if (days <= 60) return '31–60' as const
  return '61+' as const
}

export function FinanceHomePage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const receivables = openReceivables(data)
  const payables = openPayables(data)
  const stock = stockValue(data.balances)
  const writeOffs = writeOffValue(data)
  const cogs = cogsSimulation(data)
  const adj = adjustmentValueImpact(data)

  const stats = useMemo(() => {
    const salesInv = data.invoices.filter((i) => i.kind === 'sales')
    const purchaseInv = data.invoices.filter((i) => i.kind === 'purchase')
    const openSales = salesInv.filter((i) => i.status === 'open' || i.status === 'partial').length
    const openPurchase = purchaseInv.filter((i) => i.status === 'open' || i.status === 'partial').length
    const paidAmt = data.payments.reduce((s, p) => s + p.amount, 0)
    const tax = data.invoices.reduce((s, i) => s + i.cgst + i.sgst + i.igst, 0)
    return {
      invoices: data.invoices.length,
      openSales,
      openPurchase,
      payments: data.payments.length,
      paidAmt,
      tax,
    }
  }, [data.invoices, data.payments])

  if (!hydrated) return <PageSkeleton variant="dashboard" kpis={6} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Ledger & GST"
        title="Finance"
        description="Receivables, payables, GST, and inventory valuation from invoices, payments, and the stock ledger."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/app/finance/invoices">Invoices</Link>
            </Button>
            <Button asChild>
              <Link to="/app/finance/valuation">Valuation</Link>
            </Button>
          </div>
        }
      />
      <FinanceNav active="overview" />
      <SimulationBanner />
      <Panel large className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/40 to-transparent" aria-hidden />
        <SectionHeading title="Cash & stock pipeline" hint="Open AR/AP → payments → inventory cost." />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Receivables', value: <Money value={receivables} />, hint: `${stats.openSales} open sales`, to: '/app/finance/aging' },
            { label: 'Payables', value: <Money value={payables} />, hint: `${stats.openPurchase} open purchase`, to: '/app/finance/invoices' },
            { label: 'Payments booked', value: <Money value={stats.paidAmt} />, hint: `${stats.payments} receipts`, to: '/app/finance/payments' },
            { label: 'Stock value', value: <Money value={stock} />, hint: 'Weighted average', to: '/app/finance/valuation' },
          ].map((step, i) => (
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
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Receivable" value={<Money value={receivables} />} tone={receivables ? 'warn' : 'good'} />
        <Kpi label="Payable" value={<Money value={payables} />} tone={payables ? 'warn' : 'good'} />
        <Kpi label="Stock value (WAC)" value={<Money value={stock} />} tone="good" />
        <Kpi label="COGS" value={<Money value={cogs} />} hint="Sales issues × unit cost" />
        <Kpi label="Write-offs" value={<Money value={writeOffs} />} hint="SCRAP + DAMAGE" tone={writeOffs ? 'warn' : 'good'} />
        <Kpi label="GST on invoices" value={<Money value={stats.tax} />} hint="CGST + SGST + IGST" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <SectionHeading title="Documents" hint="Invoices and settlements." />
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Invoices</dt>
              <dd className="tabular font-medium">{stats.invoices}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Payments</dt>
              <dd className="tabular font-medium">{stats.payments}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">Adj. value Δ</dt>
              <dd className="tabular font-medium">
                <Money value={adj} />
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/app/finance/invoices">View invoices</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/app/finance/payments">View payments</Link>
            </Button>
          </div>
        </Panel>
        <Panel>
          <SectionHeading title="Tax & aging" hint="GST rollup and AR buckets." />
          <p className="text-sm text-secondary-text">CGST / SGST / IGST totals and receivables aging use invoice due dates.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/app/finance/tax">GST summary</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/app/finance/aging">AR aging</Link>
            </Button>
          </div>
        </Panel>
        <Panel>
          <SectionHeading title="Costing" hint="Ledger-backed inventory cost." />
          <p className="text-sm text-secondary-text">Compare WAC vs FIFO and review purchase / opening cost history.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/app/finance/valuation">Valuation</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/app/finance/cost-history">Cost history</Link>
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  )
}

export function InvoicesPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const navigate = useNavigate()
  const user = useCurrentUser()
  const [kindFilter, setKindFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const rows = useMemo(
    () =>
      data.invoices.filter((i) => {
        if (kindFilter !== 'all' && i.kind !== kindFilter) return false
        if (statusFilter !== 'all' && i.status !== statusFilter) return false
        return true
      }),
    [data.invoices, kindFilter, statusFilter],
  )

  const kpis = useMemo(() => {
    const openBal = data.invoices
      .filter((i) => i.status === 'open' || i.status === 'partial')
      .reduce((s, i) => s + (i.total - i.paid), 0)
    const sales = data.invoices.filter((i) => i.kind === 'sales').length
    const purchase = data.invoices.filter((i) => i.kind === 'purchase').length
    const paid = data.invoices.filter((i) => i.status === 'paid').length
    const partial = data.invoices.filter((i) => i.status === 'partial').length
    return { total: data.invoices.length, openBal, sales, purchase, paid, partial }
  }, [data.invoices])

  const columns = useMemo<ColumnDef<Invoice>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'Number',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span>,
      },
      {
        accessorKey: 'kind',
        header: 'Kind',
        cell: ({ row }) => (
          <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold capitalize text-secondary-text">
            {row.original.kind}
          </span>
        ),
      },
      {
        id: 'party',
        header: 'Party',
        accessorFn: (r) => [...data.customers, ...data.suppliers].find((p) => p.id === r.partyId)?.name ?? '',
        cell: ({ row }) => {
          const party = [...data.customers, ...data.suppliers].find((p) => p.id === row.original.partyId)
          return (
            <div className="min-w-0">
              <p className="truncate font-medium">{party?.name ?? '—'}</p>
              <p className="mono text-[11px] text-muted-foreground">
                {row.original.referenceType} · {row.original.referenceId}
              </p>
            </div>
          )
        },
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: 'issuedOn', header: 'Issued', cell: ({ row }) => formatDate(row.original.issuedOn) },
      { accessorKey: 'dueOn', header: 'Due', cell: ({ row }) => formatDate(row.original.dueOn) },
      { accessorKey: 'total', header: 'Total', cell: ({ row }) => <Money value={row.original.total} /> },
      { accessorKey: 'paid', header: 'Paid', cell: ({ row }) => <Money value={row.original.paid} /> },
      {
        id: 'balance',
        header: 'Balance',
        accessorFn: (r) => r.total - r.paid,
        cell: ({ row }) => <Money value={row.original.total - row.original.paid} />,
      },
    ],
    [data.customers, data.suppliers],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Ledger & GST"
        title="Invoices"
        description="Sales and purchase invoices with payment tracking from order flows."
        actions={
          <Button asChild variant="outline">
            <Link to="/app/finance/payments">Payments</Link>
          </Button>
        }
      />
      <FinanceNav active="invoices" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Invoices" value={String(kpis.total)} hint={`${kpis.sales} sales · ${kpis.purchase} purchase`} />
        <Kpi label="Open balance" value={<Money value={kpis.openBal} />} tone={kpis.openBal ? 'warn' : 'good'} />
        <Kpi label="Paid" value={String(kpis.paid)} tone="good" />
        <Kpi label="Partial" value={String(kpis.partial)} tone={kpis.partial ? 'warn' : 'good'} />
        <Kpi label="Sales docs" value={String(kpis.sales)} />
        <Kpi label="Purchase docs" value={String(kpis.purchase)} />
      </div>
      {!data.invoices.length ? (
        <Panel large>
          <EmptyState
            title="No invoices yet"
            body="Invoices appear when sales or purchase orders settle into billing."
            action={
              <Button asChild variant="outline">
                <Link to="/app/sales/orders">Sales orders</Link>
              </Button>
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search invoice, party, reference"
          emptyTitle="No invoices match"
          emptyBody="Try another kind or status filter."
          canExport={!!user && can(user.roleKey, 'finance', 'export')}
          exportName="invoices"
          toExport={(r) => ({
            Number: r.number,
            Kind: r.kind,
            Status: r.status,
            Party: [...data.customers, ...data.suppliers].find((p) => p.id === r.partyId)?.name ?? '',
            Total: r.total,
            Paid: r.paid,
            Balance: r.total - r.paid,
            Due: r.dueOn,
          })}
          columns={columns}
          onRowClick={(inv) => navigate(`/app/finance/invoices/${inv.id}`)}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[8rem]" value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} aria-label="Filter kind">
                <option value="all">All kinds</option>
                <option value="sales">Sales</option>
                <option value="purchase">Purchase</option>
              </SelectInput>
              <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="partial">Partial</option>
                <option value="paid">Paid</option>
                <option value="void">Void</option>
              </SelectInput>
            </>
          }
        />
      )}
    </div>
  )
}

export function InvoiceDetailPage() {
  const { invoiceId } = useParams()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const navigate = useNavigate()
  const inv = data.invoices.find((i) => i.id === invoiceId)
  const payments = useMemo(() => data.payments.filter((p) => p.invoiceId === invoiceId), [data.payments, invoiceId])

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!inv) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/finance/invoices">Invoices</BackLink>
        <Panel large>
          <EmptyState
            title="Invoice not found"
            body="This document may have been removed."
            action={<Button onClick={() => navigate('/app/finance/invoices')}>Back to invoices</Button>}
          />
        </Panel>
      </div>
    )
  }

  const party = [...data.customers, ...data.suppliers].find((p) => p.id === inv.partyId)
  const balance = inv.total - inv.paid
  const tax = inv.cgst + inv.sgst + inv.igst

  return (
    <div className="sf-stack">
      <BackLink to="/app/finance/invoices">Invoices</BackLink>
      <PageHeader
        eyebrow={inv.number}
        title={party?.name ?? 'Party'}
        description={`${inv.kind === 'sales' ? 'Sales' : 'Purchase'} · ${inv.referenceType} · due ${formatDate(inv.dueOn)}`}
        actions={<StatusBadge status={inv.status} />}
      />
      <FinanceNav active="invoices" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total" value={<Money value={inv.total} />} />
        <Kpi label="Paid" value={<Money value={inv.paid} />} tone="good" />
        <Kpi label="Balance" value={<Money value={balance} />} tone={balance ? 'warn' : 'good'} />
        <Kpi label="Tax" value={<Money value={tax} />} hint="CGST + SGST + IGST" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel>
          <SectionHeading title="Tax split" />
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Taxable</dt><dd><Money value={inv.taxable} /></dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">CGST</dt><dd><Money value={inv.cgst} /></dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">SGST</dt><dd><Money value={inv.sgst} /></dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">IGST</dt><dd><Money value={inv.igst} /></dd></div>
          </dl>
        </Panel>
        <Panel>
          <SectionHeading title="Dates" />
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Issued</dt><dd>{formatDate(inv.issuedOn)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Due</dt><dd>{formatDate(inv.dueOn)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Aging</dt><dd>{agingBucket(inv.dueOn)}</dd></div>
          </dl>
        </Panel>
        <Panel>
          <SectionHeading title="Reference" />
          <p className="mono text-sm">
            {inv.referenceType} · {inv.referenceId}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{party?.gstin ? `GSTIN ${party.gstin}` : 'No GSTIN on party'}</p>
        </Panel>
      </div>
      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Payments" hint="Settlements applied to this invoice." />
        </div>
        {!payments.length ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No payments linked yet.</p>
        ) : (
          <ul className="divide-y divide-border/80">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm sm:px-5">
                <div>
                  <p className="mono text-xs font-medium">{p.number}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.mode} · {formatDate(p.paidOn)} · {p.reference || 'No ref'}
                  </p>
                </div>
                <Money value={p.amount} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

export function PaymentsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [modeFilter, setModeFilter] = useState('all')

  const rows = useMemo(
    () => data.payments.filter((p) => modeFilter === 'all' || p.mode === modeFilter),
    [data.payments, modeFilter],
  )

  const kpis = useMemo(() => {
    const total = data.payments.reduce((s, p) => s + p.amount, 0)
    const byMode = (mode: Payment['mode']) => data.payments.filter((p) => p.mode === mode).length
    return {
      count: data.payments.length,
      total,
      neft: byMode('NEFT'),
      upi: byMode('UPI'),
      rtgs: byMode('RTGS'),
      cheque: byMode('Cheque'),
    }
  }, [data.payments])

  const columns = useMemo<ColumnDef<Payment>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'Number',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span>,
      },
      {
        id: 'invoice',
        header: 'Invoice',
        accessorFn: (p) => data.invoices.find((i) => i.id === p.invoiceId)?.number ?? '',
        cell: ({ row }) => {
          const inv = data.invoices.find((i) => i.id === row.original.invoiceId)
          return <span className="mono text-xs">{inv?.number ?? '—'}</span>
        },
      },
      {
        accessorKey: 'mode',
        header: 'Mode',
        cell: ({ row }) => (
          <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold text-secondary-text">
            {row.original.mode}
          </span>
        ),
      },
      { accessorKey: 'paidOn', header: 'Paid on', cell: ({ row }) => formatDate(row.original.paidOn) },
      { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <Money value={row.original.amount} /> },
      {
        accessorKey: 'reference',
        header: 'Reference',
        cell: ({ row }) => <span className="mono text-xs">{row.original.reference || '—'}</span>,
      },
    ],
    [data.invoices],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Ledger & GST"
        title="Payments"
        description="NEFT, RTGS, UPI and cheque receipts linked to purchase and sales invoices."
        actions={
          <Button asChild variant="outline">
            <Link to="/app/finance/invoices">Invoices</Link>
          </Button>
        }
      />
      <FinanceNav active="payments" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Payments" value={String(kpis.count)} />
        <Kpi label="Booked" value={<Money value={kpis.total} />} tone="good" />
        <Kpi label="NEFT" value={String(kpis.neft)} />
        <Kpi label="UPI" value={String(kpis.upi)} />
        <Kpi label="RTGS" value={String(kpis.rtgs)} />
        <Kpi label="Cheque" value={String(kpis.cheque)} />
      </div>
      {!data.payments.length ? (
        <Panel large>
          <EmptyState title="No payments yet" body="Settlements appear when invoices are partially or fully paid from order flows." />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search payment or reference"
          emptyTitle="No payments match"
          emptyBody="Try another mode filter."
          canExport={!!user && can(user.roleKey, 'finance', 'export')}
          exportName="payments"
          toExport={(r) => ({
            Number: r.number,
            Invoice: data.invoices.find((i) => i.id === r.invoiceId)?.number ?? '',
            Mode: r.mode,
            Amount: r.amount,
            PaidOn: r.paidOn,
            Reference: r.reference,
          })}
          columns={columns}
          onRowClick={(p) => navigate(`/app/finance/invoices/${p.invoiceId}`)}
          toolbar={
            <SelectInput className="w-auto min-w-[8rem]" value={modeFilter} onChange={(e) => setModeFilter(e.target.value)} aria-label="Filter mode">
              <option value="all">All modes</option>
              <option value="NEFT">NEFT</option>
              <option value="RTGS">RTGS</option>
              <option value="UPI">UPI</option>
              <option value="Cheque">Cheque</option>
            </SelectInput>
          }
        />
      )}
    </div>
  )
}

export function TaxPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const [kindFilter, setKindFilter] = useState('all')

  const invoices = useMemo(
    () => data.invoices.filter((i) => kindFilter === 'all' || i.kind === kindFilter),
    [data.invoices, kindFilter],
  )

  const totals = useMemo(() => {
    const cgst = invoices.reduce((s, i) => s + i.cgst, 0)
    const sgst = invoices.reduce((s, i) => s + i.sgst, 0)
    const igst = invoices.reduce((s, i) => s + i.igst, 0)
    const taxable = invoices.reduce((s, i) => s + i.taxable, 0)
    return { cgst, sgst, igst, taxable, gst: cgst + sgst + igst }
  }, [invoices])

  const columns = useMemo<ColumnDef<Invoice>[]>(
    () => [
      { accessorKey: 'number', header: 'Invoice', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span> },
      {
        accessorKey: 'kind',
        header: 'Kind',
        cell: ({ row }) => <span className="capitalize">{row.original.kind}</span>,
      },
      { accessorKey: 'issuedOn', header: 'Issued', cell: ({ row }) => formatDate(row.original.issuedOn) },
      { accessorKey: 'taxable', header: 'Taxable', cell: ({ row }) => <Money value={row.original.taxable} /> },
      { accessorKey: 'cgst', header: 'CGST', cell: ({ row }) => <Money value={row.original.cgst} /> },
      { accessorKey: 'sgst', header: 'SGST', cell: ({ row }) => <Money value={row.original.sgst} /> },
      { accessorKey: 'igst', header: 'IGST', cell: ({ row }) => <Money value={row.original.igst} /> },
      {
        id: 'gst',
        header: 'GST total',
        accessorFn: (r) => r.cgst + r.sgst + r.igst,
        cell: ({ row }) => <Money value={row.original.cgst + row.original.sgst + row.original.igst} />,
      },
    ],
    [],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Ledger & GST"
        title="GST summary"
        description="Tax collected and charged on invoices — filter sales vs purchase for liability vs input credit views."
      />
      <FinanceNav active="tax" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Taxable" value={<Money value={totals.taxable} />} />
        <Kpi label="CGST" value={<Money value={totals.cgst} />} />
        <Kpi label="SGST" value={<Money value={totals.sgst} />} />
        <Kpi label="IGST" value={<Money value={totals.igst} />} />
        <Kpi label="GST total" value={<Money value={totals.gst} />} tone="good" hint={`${invoices.length} invoices`} />
      </div>
      {!data.invoices.length ? (
        <Panel large>
          <EmptyState title="No tax lines yet" body="GST rolls up from sales and purchase invoices as they are posted." />
        </Panel>
      ) : (
        <DataTable
          data={invoices}
          getRowId={(r) => r.id}
          searchPlaceholder="Search invoice number"
          emptyTitle="No invoices match"
          emptyBody="Try the other kind filter."
          canExport={!!user && can(user.roleKey, 'finance', 'export')}
          exportName="gst-summary"
          toExport={(r) => ({
            Number: r.number,
            Kind: r.kind,
            Taxable: r.taxable,
            CGST: r.cgst,
            SGST: r.sgst,
            IGST: r.igst,
            GST: r.cgst + r.sgst + r.igst,
          })}
          columns={columns}
          toolbar={
            <SelectInput className="w-auto min-w-[8rem]" value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} aria-label="Filter kind">
              <option value="all">All kinds</option>
              <option value="sales">Sales (output)</option>
              <option value="purchase">Purchase (input)</option>
            </SelectInput>
          }
        />
      )}
    </div>
  )
}

export function AgingPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [side, setSide] = useState<'receivable' | 'payable'>('receivable')
  const [bucketFilter, setBucketFilter] = useState('all')

  const openInvoices = useMemo(() => {
    const kind = side === 'receivable' ? 'sales' : 'purchase'
    return data.invoices.filter((i) => i.kind === kind && i.status !== 'paid' && i.status !== 'void')
  }, [data.invoices, side])

  const enriched = useMemo(
    () =>
      openInvoices.map((inv) => {
        const balance = inv.total - inv.paid
        const bucket = agingBucket(inv.dueOn)
        const party = [...data.customers, ...data.suppliers].find((p) => p.id === inv.partyId)
        return { ...inv, balance, bucket, partyName: party?.name ?? '—' }
      }),
    [openInvoices, data.customers, data.suppliers],
  )

  const rows = useMemo(
    () => enriched.filter((r) => bucketFilter === 'all' || r.bucket === bucketFilter),
    [enriched, bucketFilter],
  )

  const buckets = useMemo(() => {
    const init = { Current: 0, '1–30': 0, '31–60': 0, '61+': 0 }
    for (const r of enriched) init[r.bucket] += r.balance
    return init
  }, [enriched])

  const columns = useMemo<ColumnDef<(typeof enriched)[number]>[]>(
    () => [
      { accessorKey: 'number', header: 'Invoice', cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.number}</span> },
      { accessorKey: 'partyName', header: 'Party' },
      { accessorKey: 'dueOn', header: 'Due', cell: ({ row }) => formatDate(row.original.dueOn) },
      {
        accessorKey: 'bucket',
        header: 'Bucket',
        cell: ({ row }) => (
          <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold text-secondary-text">
            {row.original.bucket}
          </span>
        ),
      },
      { accessorKey: 'balance', header: 'Balance', cell: ({ row }) => <Money value={row.original.balance} /> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Ledger & GST"
        title={side === 'receivable' ? 'Receivables aging' : 'Payables aging'}
        description={`Open balances by due-date bucket. Reference date ${formatDate(AGING_REF)}.`}
      />
      <FinanceNav active="aging" />
      <Panel large className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/40 to-transparent" aria-hidden />
        <SectionHeading title="Aging buckets" hint="Click a bucket KPI filter via the toolbar below." />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(Object.keys(buckets) as (keyof typeof buckets)[]).map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setBucketFilter((b) => (b === label ? 'all' : label))}
              className={cn(
                'rounded-[14px] border px-4 py-3 text-left transition',
                bucketFilter === label ? 'border-secondary/40 bg-secondary/8' : 'border-border/80 bg-card/50 hover:bg-muted/40',
              )}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {i + 1}. {label}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular">
                <Money value={buckets[label]} />
              </p>
            </button>
          ))}
        </div>
      </Panel>
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Open docs" value={String(enriched.length)} />
        <Kpi
          label="Total outstanding"
          value={<Money value={enriched.reduce((s, r) => s + r.balance, 0)} />}
          tone={enriched.length ? 'warn' : 'good'}
        />
        <Kpi label="61+ days" value={<Money value={buckets['61+']} />} tone={buckets['61+'] ? 'bad' : 'good'} />
        <Kpi label="Current" value={<Money value={buckets.Current} />} tone="good" />
      </div>
      {!enriched.length ? (
        <Panel large>
          <EmptyState
            title={side === 'receivable' ? 'No open receivables' : 'No open payables'}
            body="Paid and void invoices are excluded from aging."
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search invoice or party"
          emptyTitle="No rows in this bucket"
          emptyBody="Clear the bucket filter or switch AR / AP."
          canExport={!!user && can(user.roleKey, 'finance', 'export')}
          exportName={`aging-${side}`}
          toExport={(r) => ({
            Number: r.number,
            Party: r.partyName,
            Due: r.dueOn,
            Bucket: r.bucket,
            Balance: r.balance,
            Status: r.status,
          })}
          columns={columns}
          onRowClick={(r) => navigate(`/app/finance/invoices/${r.id}`)}
          toolbar={
            <>
              <SelectInput
                className="w-auto min-w-[9rem]"
                value={side}
                onChange={(e) => {
                  setSide(e.target.value as 'receivable' | 'payable')
                  setBucketFilter('all')
                }}
                aria-label="AR or AP"
              >
                <option value="receivable">Receivables</option>
                <option value="payable">Payables</option>
              </SelectInput>
              <SelectInput
                className="w-auto min-w-[8rem]"
                value={bucketFilter}
                onChange={(e) => setBucketFilter(e.target.value)}
                aria-label="Filter bucket"
              >
                <option value="all">All buckets</option>
                <option value="Current">Current</option>
                <option value="1–30">1–30</option>
                <option value="31–60">31–60</option>
                <option value="61+">61+</option>
              </SelectInput>
            </>
          }
        />
      )}
    </div>
  )
}

const REPORT_CATALOG = REPORTS.filter((r) => !r.name.includes('(alias)'))

function reportFamily(key: string) {
  if (/inventory|stock|low-stock|out-of-stock|batch|serial|aging|valuation|adjustment/.test(key)) return 'Inventory'
  if (/purchase|supplier/.test(key)) return 'Procurement'
  if (/sales|customer|order-fulfillment|returns/.test(key)) return 'Sales'
  if (/warehouse|transfer|utilization/.test(key)) return 'Warehouse'
  if (/gst|audit/.test(key)) return 'Finance & control'
  return 'Operations'
}

const REPORT_FAMILIES = ['Inventory', 'Warehouse', 'Procurement', 'Sales', 'Finance & control', 'Operations'] as const

export function ReportsPage() {
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const [family, setFamily] = useState('all')
  const [query, setQuery] = useState('')

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    return REPORT_CATALOG.filter((r) => {
      if (family !== 'all' && reportFamily(r.key) !== family) return false
      if (!q) return true
      return r.name.toLowerCase().includes(q) || r.blurb.toLowerCase().includes(q) || r.key.includes(q)
    })
  }, [family, query])

  const familyCounts = useMemo(() => {
    const map = Object.fromEntries(REPORT_FAMILIES.map((f) => [f, 0])) as Record<string, number>
    for (const r of REPORT_CATALOG) map[reportFamily(r.key)] = (map[reportFamily(r.key)] ?? 0) + 1
    return map
  }, [])

  if (!hydrated) return <PageSkeleton variant="catalog" rows={9} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="Filter, chart, and export CSV, Excel, or PDF from current company data."
      />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Catalog" value={String(REPORT_CATALOG.length)} hint="Runnable reports" />
        {REPORT_FAMILIES.slice(0, 5).map((f) => (
          <Kpi key={f} label={f} value={String(familyCounts[f] ?? 0)} />
        ))}
      </div>
      <Panel large>
        <SectionHeading title="Browse" hint="Narrow by family or search name / blurb." />
        <div className="flex flex-wrap gap-2">
          <TextInput
            className="min-w-[14rem] flex-1"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reports"
            aria-label="Search reports"
          />
          <SelectInput
            className="w-auto min-w-[10rem]"
            value={family}
            onChange={(e) => setFamily(e.target.value)}
            aria-label="Filter family"
          >
            <option value="all">All families</option>
            {REPORT_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </SelectInput>
        </div>
      </Panel>
      {!grouped.length ? (
        <Panel large>
          <EmptyState title="No reports match" body="Try another family or clear the search." />
        </Panel>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {grouped.map((report) => (
            <Link
              key={report.key}
              to={`/app/reports/${report.key}`}
              className="sf-surface sf-surface-hover group flex flex-col gap-2 p-4 transition"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {reportFamily(report.key)}
              </p>
              <h2 className="text-base font-semibold tracking-tight group-hover:text-secondary">{report.name}</h2>
              <p className="text-sm leading-relaxed text-secondary-text">{report.blurb}</p>
              <span className="mt-auto pt-2 text-xs font-medium text-secondary">Open report →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export function ReportRunnerPage() {
  const { reportKey } = useParams()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const theme = useSettingsStore((s) => s.theme)
  const settingsWh = useSettingsStore((s) => s.warehouseId)
  const [warehouseId, setWarehouseId] = useState(settingsWh || 'all')
  const [categoryId, setCategoryId] = useState('all')
  const [from, setFrom] = useState('2026-11-01')
  const [to, setTo] = useState('2026-12-15')

  const report = REPORTS.find((r) => r.key === reportKey)
  const filters = useMemo(() => ({ warehouseId, categoryId, from, to }), [warehouseId, categoryId, from, to])
  const built = useMemo(() => (reportKey ? buildReport(reportKey, data, filters) : null), [reportKey, data, filters])
  const rows = built?.rows ?? []
  const headers = Object.keys(rows[0] ?? { Info: 'Empty' })

  const axis = theme === 'dark' ? '#7d8da3' : '#5b6b7c'
  const grid = theme === 'dark' ? '#243247' : '#e2e8f0'
  const chartData = built?.chart?.data ?? []

  const tableRows = useMemo(
    () => rows.map((r, i) => ({ id: String(i), ...r })),
    [rows],
  )

  const columns = useMemo(
    () =>
      headers.map((h) => ({
        accessorKey: h,
        header: h,
        cell: ({ row }: { row: { original: Record<string, string | number> } }) => {
          const v = row.original[h]
          if (typeof v === 'number' && /total|value|spend|revenue|cgst|sgst|igst|tax|cost|subtotal|outstanding/i.test(h)) {
            return formatInr(v)
          }
          return String(v ?? '')
        },
      })),
    [headers],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />
  if (!report || !built) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/reports">Reports</BackLink>
        <Panel large>
          <EmptyState
            title="Report not found"
            body="This report key is missing from the catalog."
            action={<Button onClick={() => navigate('/app/reports')}>Back to reports</Button>}
          />
        </Panel>
      </div>
    )
  }

  const canExport = !!user && can(user.roleKey, 'reports', 'export')
  const subtitle = `STOCKFLOW · WH ${warehouseId} · ${from} → ${to} · ${rows.length} rows`

  const doExport = (kind: 'csv' | 'xlsx') => exportTable(report.key, rows, kind)
  const doPdf = () =>
    exportPdf(
      report.name,
      subtitle,
      headers,
      rows.map((r) => headers.map((h) => String(r[h] ?? ''))),
    )
  const doPrint = () => window.print()

  return (
    <div className="sf-stack report-print">
      <BackLink to="/app/reports">Reports</BackLink>
      <PageHeader
        eyebrow={reportFamily(report.key)}
        title={report.name}
        description={report.blurb}
        actions={
          canExport ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => doExport('csv')}>
                CSV
              </Button>
              <Button variant="outline" size="sm" onClick={() => doExport('xlsx')}>
                Excel
              </Button>
              <Button variant="outline" size="sm" onClick={doPdf}>
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={doPrint}>
                Print
              </Button>
            </div>
          ) : null
        }
      />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Rows" value={String(rows.length)} />
        <Kpi label="Warehouse" value={warehouseId === 'all' ? 'All' : warehouseId} />
        <Kpi label="From" value={from} />
        <Kpi label="To" value={to} />
      </div>

      <Panel large className="print:hidden">
        <SectionHeading title="Filters" hint="Scope warehouse, category, and date range before export." />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Warehouse">
            <SelectInput value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
              <option value="all">All warehouses</option>
              {data.warehouses
                .filter((w) => !w.deletedAt)
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code}
                  </option>
                ))}
            </SelectInput>
          </Field>
          <Field label="Category">
            <SelectInput value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="all">All categories</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="From">
            <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
      </Panel>

      {built.chart && chartData.length > 0 ? (
        <div className="print:break-inside-avoid">
          <ChartCard title={built.chart.title} empty={chartData.every((d) => !d.value)}>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                {built.chart.kind === 'pie' ? (
                  <PieChart>
                    <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={40} outerRadius={80}>
                      {chartData.map((_, i) => (
                        <Cell key={i} fill={['#2F6BFF', '#0F9F6E', '#E11D48', '#F59E0B', '#8B5CF6', '#06B6D4'][i % 6]} />
                      ))}
                    </Pie>
                    <SfTooltip valueKind="auto" showCursor={false} />
                    <Legend />
                  </PieChart>
                ) : (
                  <BarChart data={chartData}>
                    <CartesianGrid stroke={grid} vertical={false} />
                    <XAxis dataKey="name" stroke={axis} fontSize={11} />
                    <YAxis stroke={axis} fontSize={11} />
                    <SfTooltip valueKind="auto" />
                    <Bar dataKey="value" fill="#2F6BFF" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      ) : null}

      {!rows.length ? (
        <Panel large>
          <EmptyState title="No rows for this filter set" body="Widen the date range or clear warehouse / category filters." />
        </Panel>
      ) : (
        <DataTable
          data={tableRows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search report rows"
          emptyTitle="No rows match"
          emptyBody="Refine the table search."
          canExport={canExport}
          exportName={report.key}
          toExport={(r) => {
            const { id: _id, ...rest } = r
            return rest
          }}
          columns={columns}
        />
      )}
    </div>
  )
}

