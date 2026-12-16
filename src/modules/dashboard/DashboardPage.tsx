import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Bell, Check, Package, Sparkles, Warehouse, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { Kpi, Money, PageHeader, StatusBadge } from '@/components/common/chrome'
import { ChartCard } from '@/components/charts/ChartCard'
import { SfTooltip } from '@/components/charts/ChartTooltip'
import { Button } from '@/components/ui/button'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { ROLE_FOCUS, ROLE_LABEL, can, quickActionsFor } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import {
  attentionQueue,
  dashboardKpis,
  inventoryByCategory,
  lowStockOverview,
  movementTrend,
  poStatusBreakdown,
  salesVsPurchases,
  soStatusBreakdown,
  topSellingProducts,
  valueTrend,
  warehouseUtilization,
  type DashboardFilters,
  type DashboardRange,
} from '@/lib/dashboard/metrics'
import { formatDateTime } from '@/lib/dates'
import { cn } from '@/lib/cn'
import { formatQty } from '@/lib/money'
import { fadeUp, staggerChildren } from '@/lib/motion'
import { run } from '@/lib/run'
import {
  approvePurchaseOrder,
  approveReturn,
  approveTransfer,
  confirmSalesOrder,
  createRequisition,
  dismissNotification,
  markAllNotificationsRead,
  markNotificationRead,
  rejectPurchaseOrder,
  rejectReturn,
  rejectTransfer,
} from '@/lib/services/operations'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

const PIE = ['#2F6BFF', '#0F9F6E', '#E11D48', '#F59E0B', '#8B5CF6', '#06B6D4', '#64748B', '#EC4899']

export default function DashboardPage() {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const theme = useSettingsStore((s) => s.theme)
  const settingsWh = useSettingsStore((s) => s.warehouseId)
  const setWarehouseId = useSettingsStore((s) => s.setWarehouseId)
  const reduce = useReducedMotion()

  const [categoryId, setCategoryId] = useState('all')
  const [range, setRange] = useState<DashboardRange>('30d')
  const [from, setFrom] = useState('2026-11-15')
  const [to, setTo] = useState('2026-12-15')
  const [selectedLow, setSelectedLow] = useState<string[]>([])

  const filters: DashboardFilters = useMemo(
    () => ({ warehouseId: settingsWh || 'all', categoryId, range, from, to }),
    [settingsWh, categoryId, range, from, to],
  )

  const kpis = useMemo(() => dashboardKpis(data, filters), [data, filters])
  const valueSeries = useMemo(() => valueTrend(data, filters), [data, filters])
  const movementSeries = useMemo(() => movementTrend(data, filters), [data, filters])
  const tradeSeries = useMemo(() => salesVsPurchases(data, filters), [data, filters])
  const utilSeries = useMemo(() => warehouseUtilization(data, filters), [data, filters])
  const categorySeries = useMemo(() => inventoryByCategory(data, filters), [data, filters])
  const topSold = useMemo(() => topSellingProducts(data, filters), [data, filters])
  const lowRows = useMemo(() => lowStockOverview(data, filters), [data, filters])
  const poStatus = useMemo(() => poStatusBreakdown(data, filters), [data, filters])
  const soStatus = useMemo(() => soStatusBreakdown(data, filters), [data, filters])
  const attention = useMemo(() => attentionQueue(data, filters, 12), [data, filters])

  const unread = data.notifications.filter((n) => !n.read).length
  const openTransfers = data.transfers.filter((t) =>
    ['requested', 'approved', 'in_transit', 'partially_received'].includes(t.status),
  ).length
  const openRmas = data.returns.filter((r) => r.status === 'requested' || r.status === 'approved').length

  const defaultWarehouseId =
    settingsWh && settingsWh !== 'all' ? settingsWh : data.warehouses.find((w) => !w.deletedAt)?.id ?? ''

  const axis = theme === 'dark' ? '#7d8da3' : '#5b6b7c'
  const grid = theme === 'dark' ? '#243247' : '#e2e8f0'

  const role = user?.roleKey
  const roleActions = useMemo(() => quickActionsFor(role), [role])
  const canApprovePo = !!role && can(role, 'procurement', 'approve')
  const canApproveSo = !!role && can(role, 'sales', 'approve')
  const canApproveTr = !!role && can(role, 'transfers', 'approve')
  const canApproveRma = !!role && can(role, 'returns', 'approve')
  const canCreatePr = !!role && can(role, 'procurement', 'create')
  const canEditNotif = !!role && can(role, 'notifications', 'edit')
  const canDeleteNotif = !!role && can(role, 'notifications', 'delete')

  function toggleLow(id: string) {
    setSelectedLow((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  function raiseRequisition(productIds: string[]) {
    if (!defaultWarehouseId) {
      run(() => {
        throw new Error('Select a warehouse first.')
      })
      return
    }
    const lines = productIds
      .map((id) => {
        const row = lowRows.find((r) => r.id === id)
        if (!row) return null
        return { productId: id, qty: Math.max(row.suggestQty, 1) }
      })
      .filter(Boolean) as { productId: string; qty: number }[]
    if (!lines.length) return
    const ok = run(
      () =>
        createRequisition({
          warehouseId: defaultWarehouseId,
          notes: `Overview triage · ${lines.length} low-stock SKU(s)`,
          lines,
        }),
      'Requisition created',
    )
    if (ok) setSelectedLow([])
  }

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow={role ? ROLE_LABEL[role] : data.company.fyLabel}
        title={role === 'auditor' ? 'Compliance overview' : role === 'finance_manager' ? 'Finance overview' : 'Operations overview'}
        description={
          role
            ? ROLE_FOCUS[role]
            : 'Inventory health, approvals, and floor signals for your warehouse network — updated as documents move.'
        }
        actions={
          roleActions.length ? (
            <div className="flex flex-wrap gap-2">
              {roleActions.map((action, index) => (
                <Button key={action.to} asChild size="sm" variant={index === roleActions.length - 1 ? 'primary' : 'outline'}>
                  <Link to={action.to}>{action.label}</Link>
                </Button>
              ))}
            </div>
          ) : null
        }
      />

      <motion.section
        initial={reduce ? undefined : { opacity: 0, y: 10 }}
        animate={reduce ? undefined : { opacity: 1, y: 0 }}
        className="sf-surface--lg relative overflow-hidden border border-border bg-[linear-gradient(135deg,color-mix(in_srgb,var(--sf-navy,#0B1F3A)_96%,transparent),color-mix(in_srgb,#132a4a_88%,transparent))] text-white shadow-[var(--sf-shadow-md)]"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,rgb(47_107_255/0.35),transparent_50%)]" aria-hidden />
        <div className="pointer-events-none absolute -left-10 bottom-0 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgb(15_159_110/0.25),transparent_70%)]" aria-hidden />
        <div className="relative grid gap-6 p-5 sm:p-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-stretch">
          <div className="flex min-w-0 flex-col">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75">
              <Sparkles size={12} className="text-[#9DB7FF]" />
              Network pulse · {data.company.legalName}
            </div>
            <p className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              <Money value={kpis.inventoryValue} className="text-white" />
            </p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">
              On-hand inventory value across {kpis.warehouseCount} sites · {formatQty(kpis.availableStock)} units free to
              promise · fulfillment {kpis.fulfillmentRate}% in range.
            </p>
            <div className="mt-auto flex flex-wrap gap-2 pt-5">
              <Link
                to="/app/inventory"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/16"
              >
                <Package size={13} /> Inventory
              </Link>
              <Link
                to="/app/warehouses"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/16"
              >
                <Warehouse size={13} /> Warehouses
              </Link>
              <Link
                to="/app/notifications"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/15 bg-white/10 px-3 py-2 text-xs font-medium text-white/90 transition hover:bg-white/16"
              >
                <Bell size={13} /> {unread} unread
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {[
              { label: 'Low stock', value: String(kpis.lowStock), tone: kpis.lowStock ? 'text-amber-300' : 'text-emerald-300' },
              { label: 'Out of stock', value: String(kpis.outOfStock), tone: kpis.outOfStock ? 'text-rose-300' : 'text-emerald-300' },
              { label: 'Pending POs', value: String(kpis.pendingPo), tone: 'text-[#9DB7FF]' },
              { label: 'Pending SOs', value: String(kpis.pendingSo), tone: 'text-[#9DB7FF]' },
              { label: 'Open transfers', value: String(openTransfers), tone: 'text-white' },
              { label: 'Open RMAs', value: String(openRmas), tone: 'text-white' },
            ].map((cell) => (
              <div key={cell.label} className="rounded-[14px] border border-white/10 bg-white/[0.06] px-3.5 py-3.5 backdrop-blur">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/45">{cell.label}</p>
                <p className={cn('mt-2 text-2xl font-semibold tabular tracking-tight', cell.tone)}>{cell.value}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      <div className="sf-surface sf-surface--lg sf-surface-pad grid items-end gap-x-4 gap-y-3 md:grid-cols-2 xl:grid-cols-4">
        <Field label="Warehouse">
          <SelectInput value={settingsWh || 'all'} onChange={(e) => setWarehouseId(e.target.value)}>
            <option value="all">All warehouses</option>
            {data.warehouses
              .filter((w) => !w.deletedAt)
              .map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} · {w.name}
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
        <Field label="Date range">
          <SelectInput value={range} onChange={(e) => setRange(e.target.value as DashboardRange)}>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="custom">Custom</option>
          </SelectInput>
        </Field>
        {range === 'custom' ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:col-span-1">
            <Field label="From">
              <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="To">
              <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
        ) : (
          <p className="pb-2 text-xs leading-relaxed text-muted-foreground xl:pb-2.5">
            Figures refresh when filters or warehouse context change.
          </p>
        )}
      </div>

      {/* Secondary KPIs */}
      <motion.div
        className="sf-kpi-grid"
        variants={staggerChildren(reduce)}
        initial={reduce ? undefined : 'hidden'}
        animate={reduce ? undefined : 'show'}
      >
        {[
          { label: 'Active SKUs', value: String(kpis.skuCount), hint: `${kpis.warehouseCount} warehouses`, href: '/app/products' },
          { label: 'Available stock', value: formatQty(kpis.availableStock), hint: 'Free to promise', href: '/app/inventory' },
          {
            label: 'Inventory turnover',
            value: String(kpis.turnover),
            hint: 'COGS ÷ stock value',
            href: '/app/inventory/valuation',
          },
          {
            label: 'Fulfillment rate',
            value: `${kpis.fulfillmentRate}%`,
            hint: 'Shipped+ in range',
            tone: (kpis.fulfillmentRate >= 80 ? 'good' : 'warn') as 'good' | 'warn',
            href: '/app/sales/orders',
          },
          {
            label: 'Stock accuracy',
            value: `${kpis.stockAccuracy}%`,
            hint: 'Posted cycle counts',
            tone: 'good' as const,
            href: '/app/inventory/cycle-counts',
          },
          {
            label: 'Warehouse utilization',
            value: `${kpis.utilization}%`,
            hint: 'On-hand ÷ capacity',
            tone: (kpis.utilization > 90 ? 'warn' : 'good') as 'good' | 'warn',
            href: '/app/warehouses',
          },
        ].map((card) => (
          <motion.div key={card.label} variants={reduce ? undefined : fadeUp} className="min-w-0">
            <Link to={card.href} className="block h-full transition hover:-translate-y-0.5">
              <Kpi label={card.label} value={card.value} hint={card.hint} tone={'tone' in card ? card.tone : undefined} />
            </Link>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid gap-[var(--sf-stack-tight)] xl:grid-cols-2">
        <section className="sf-surface sf-surface--lg overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="sf-section-title">Attention queue</h2>
              <p className="sf-section-hint">Approve, reject, or clear items that need a decision.</p>
            </div>
            {canEditNotif && unread > 0 ? (
              <Button size="sm" variant="outline" onClick={() => run(() => markAllNotificationsRead(), 'Alerts cleared')}>
                Mark all read
              </Button>
            ) : null}
          </div>
          {attention.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing waiting. Network is clear for this filter.</p>
          ) : (
            <ul className="divide-y divide-border">
              {attention.map((item) => (
                <li key={`${item.kind}-${item.id}`} className="flex flex-wrap items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={item.href} className="mono text-sm font-semibold hover:text-secondary">
                        {item.title}
                      </Link>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 text-xs text-secondary-text">{item.detail}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{formatDateTime(item.at)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.kind === 'po' && canApprovePo ? (
                      <>
                        <Button size="sm" onClick={() => run(() => approvePurchaseOrder(item.id), 'PO approved')}>
                          <Check size={13} /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => run(() => rejectPurchaseOrder(item.id, 'Rejected from overview'), 'PO rejected')}>
                          <X size={13} /> Reject
                        </Button>
                      </>
                    ) : null}
                    {item.kind === 'so' && canApproveSo ? (
                      <Button size="sm" onClick={() => run(() => confirmSalesOrder(item.id), 'SO confirmed')}>
                        <Check size={13} /> Confirm
                      </Button>
                    ) : null}
                    {item.kind === 'transfer' && canApproveTr ? (
                      <>
                        <Button size="sm" onClick={() => run(() => approveTransfer(item.id), 'Transfer approved')}>
                          <Check size={13} /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => run(() => rejectTransfer(item.id), 'Transfer rejected')}>
                          <X size={13} /> Reject
                        </Button>
                      </>
                    ) : null}
                    {item.kind === 'return' && canApproveRma ? (
                      <>
                        <Button size="sm" onClick={() => run(() => approveReturn(item.id), 'RMA approved')}>
                          <Check size={13} /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => run(() => rejectReturn(item.id), 'RMA rejected')}>
                          <X size={13} /> Reject
                        </Button>
                      </>
                    ) : null}
                    {item.kind === 'alert' ? (
                      <>
                        {canEditNotif ? (
                          <Button size="sm" variant="outline" onClick={() => run(() => markNotificationRead(item.id), 'Marked read')}>
                            Read
                          </Button>
                        ) : null}
                        {canDeleteNotif ? (
                          <Button size="sm" variant="ghost" onClick={() => run(() => dismissNotification(item.id), 'Dismissed')}>
                            Dismiss
                          </Button>
                        ) : null}
                      </>
                    ) : null}
                    <Button asChild size="sm" variant="ghost">
                      <Link to={item.href}>
                        Open <ArrowRight size={12} />
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="sf-surface sf-surface--lg overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="sf-section-title">Low-stock triage</h2>
              <p className="sf-section-hint">Select SKUs and raise a purchase requisition.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" variant="outline">
                <Link to="/app/inventory?view=low">Inventory</Link>
              </Button>
              {canCreatePr ? (
                <Button
                  size="sm"
                  disabled={!selectedLow.length}
                  onClick={() => raiseRequisition(selectedLow)}
                >
                  Raise PR ({selectedLow.length})
                </Button>
              ) : null}
            </div>
          </div>
          {lowRows.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">No SKUs at or below reorder for this filter.</p>
          ) : (
            <ul className="divide-y divide-border">
              {lowRows.map((r) => {
                const checked = selectedLow.includes(r.id)
                return (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                    {canCreatePr ? (
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-border"
                        checked={checked}
                        onChange={() => toggleLow(r.id)}
                        aria-label={`Select ${r.sku}`}
                      />
                    ) : null}
                    <Link to={`/app/products/${r.id}`} className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{r.name}</span>
                      <span className="mono text-[11px] text-muted-foreground">{r.sku}</span>
                    </Link>
                    <div className="text-right">
                      <p className={cn('tabular text-sm font-semibold', r.available <= 0 ? 'text-danger' : 'text-warning')}>
                        {formatQty(r.available)}
                      </p>
                      <p className="text-[10px] text-muted-foreground">reorder {formatQty(r.reorder)}</p>
                    </div>
                    {canCreatePr ? (
                      <Button size="sm" variant="outline" onClick={() => raiseRequisition([r.id])}>
                        PR
                      </Button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-[var(--sf-stack-tight)] xl:grid-cols-2">
        <ChartCard title="Inventory value trend" empty={valueSeries.length === 0}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={valueSeries}>
                <defs>
                  <linearGradient id="sfVal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2F6BFF" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#2F6BFF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="date" stroke={axis} fontSize={11} />
                <YAxis stroke={axis} fontSize={11} tickFormatter={(n) => `${Math.round(Number(n) / 100000)}L`} />
                <SfTooltip valueKind="currency" />
                <Area type="monotone" dataKey="value" stroke="#2F6BFF" fill="url(#sfVal)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Stock movement trend" empty={movementSeries.length === 0}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={movementSeries}>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="date" stroke={axis} fontSize={11} />
                <YAxis stroke={axis} fontSize={11} />
                <SfTooltip valueKind="qty" />
                <Legend />
                <Line type="monotone" dataKey="inbound" stroke="#0F9F6E" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="outbound" stroke="#E11D48" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Sales vs purchases" empty={tradeSeries.length === 0}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tradeSeries}>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="date" stroke={axis} fontSize={11} />
                <YAxis stroke={axis} fontSize={11} tickFormatter={(n) => `${Math.round(Number(n) / 1000)}k`} />
                <SfTooltip valueKind="currency" />
                <Legend />
                <Bar dataKey="sales" fill="#2F6BFF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="purchases" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Warehouse utilization" empty={utilSeries.length === 0}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={utilSeries}>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="name" stroke={axis} fontSize={11} />
                <YAxis stroke={axis} fontSize={11} unit="%" />
                <SfTooltip valueKind="percent" nameFormatter={() => 'Utilization'} />
                <Bar dataKey="utilization" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Inventory by category" empty={categorySeries.length === 0}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categorySeries} dataKey="value" nameKey="name" innerRadius={52} outerRadius={90} paddingAngle={2}>
                  {categorySeries.map((_, i) => (
                    <Cell key={i} fill={PIE[i % PIE.length]} />
                  ))}
                </Pie>
                <SfTooltip valueKind="currency" showCursor={false} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Top-selling products" empty={topSold.length === 0}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topSold} layout="vertical" margin={{ left: 48 }}>
                <CartesianGrid stroke={grid} horizontal={false} />
                <XAxis type="number" stroke={axis} fontSize={11} />
                <YAxis type="category" dataKey="name" stroke={axis} fontSize={11} width={72} />
                <SfTooltip valueKind="qty" nameFormatter={() => 'Sold'} />
                <Bar dataKey="sold" fill="#06B6D4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="PO status breakdown" empty={poStatus.length === 0}>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={poStatus}>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="status" stroke={axis} fontSize={10} interval={0} angle={-25} textAnchor="end" height={56} />
                <YAxis stroke={axis} fontSize={11} allowDecimals={false} />
                <SfTooltip valueKind="number" nameFormatter={() => 'Orders'} />
                <Bar dataKey="count" fill="#2F6BFF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="SO status breakdown" empty={soStatus.length === 0}>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={soStatus}>
                <CartesianGrid stroke={grid} vertical={false} />
                <XAxis dataKey="status" stroke={axis} fontSize={10} interval={0} angle={-25} textAnchor="end" height={56} />
                <YAxis stroke={axis} fontSize={11} allowDecimals={false} />
                <SfTooltip valueKind="number" nameFormatter={() => 'Orders'} />
                <Bar dataKey="count" fill="#0F9F6E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <section className="sf-surface sf-surface--lg overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-border/80 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="sf-section-title">Recent activity</h2>
            <p className="sf-section-hint">Latest changes across modules.</p>
          </div>
          <Link to="/app/audit" className="text-xs font-medium text-secondary hover:underline">
            Full audit
          </Link>
        </div>
        <ul className="divide-y divide-border/80">
          {data.audit.slice(0, 10).map((row) => (
            <li key={row.id} className="grid gap-2 px-4 py-3.5 text-sm sm:px-5 md:grid-cols-[140px_minmax(0,1fr)_auto_140px] md:items-center">
              <span className="text-muted-foreground">{row.userName}</span>
              <span className="min-w-0">{row.summary}</span>
              <StatusBadge status={row.module} />
              <span className="text-xs text-muted-foreground md:text-right">{formatDateTime(row.at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
