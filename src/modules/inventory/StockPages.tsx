import type { ColumnDef } from '@tanstack/react-table'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BackLink, EmptyState, Kpi, Money, PageHeader, Panel, SectionHeading, StatusBadge } from '@/components/common/chrome'
import { PageSkeleton } from '@/components/common/skeletons'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { FinanceNav } from '@/components/finance/FinanceNav'
import { SimulationBanner } from '@/components/finance/SimulationBanner'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/dates'
import {
  batchHint,
  discrepancyRows,
  inTransitQty,
  inventoryAgingRows,
  inventoryKpis,
  positionHealth,
  type StockHealth,
} from '@/lib/inventory/aggregates'
import { ADJUSTMENT_REASON_CODES, reasonLabel, type AdjustmentReasonCode } from '@/lib/inventory/reasons'
import { availableOf, formatQty, round2 } from '@/lib/money'
import { run } from '@/lib/run'
import { createCycleCount, postAdjustment, postCycleCount } from '@/lib/services/operations'
import { nameOf, scopedBalances } from '@/lib/selectors'
import * as valuationService from '@/lib/services/valuationService'
import { adjustmentValueImpact, costHistoryRows, writeOffValue } from '@/lib/valuation/summaries'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'
import type { Balance, LedgerEntry } from '@/types'

type StockView = 'all' | 'low' | 'out' | 'damaged' | 'quarantine'

const stockNav = [
  { id: 'balances', label: 'Balances', to: '/app/inventory' },
  { id: 'adjustments', label: 'Adjustments', to: '/app/inventory/adjustments' },
  { id: 'cycle-counts', label: 'Cycle counts', to: '/app/inventory/cycle-counts' },
  { id: 'reconcile', label: 'Reconcile', to: '/app/inventory/reconcile' },
  { id: 'aging', label: 'Aging', to: '/app/inventory/aging' },
  { id: 'ledger', label: 'Ledger', to: '/app/inventory/ledger' },
  { id: 'valuation', label: 'Valuation', to: '/app/inventory/valuation' },
] as const

function StockNav({ active }: { active: (typeof stockNav)[number]['id'] }) {
  return (
    <nav aria-label="Inventory sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {stockNav.map((item) => {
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

function healthBadge(health: StockHealth) {
  if (health === 'out') return <StatusBadge status="out_of_stock" />
  if (health === 'low') return <StatusBadge status="low_stock" />
  return <StatusBadge status="in_stock" />
}

function AdjustStockModal({
  open,
  onOpenChange,
  preset,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  preset?: { warehouseId?: string; productId?: string; locationId?: string }
}) {
  const data = useDomainStore((s) => s.data)
  const threshold = useSettingsStore((s) => s.adjustmentConfirmThreshold)
  const [warehouseId, setWarehouseId] = useState(preset?.warehouseId ?? data.warehouses[0]?.id ?? '')
  const [productId, setProductId] = useState(preset?.productId ?? data.products.find((p) => !p.deletedAt)?.id ?? '')
  const [locationId, setLocationId] = useState(preset?.locationId ?? '')
  const [qtyDelta, setQtyDelta] = useState(1)
  const [reasonCode, setReasonCode] = useState<AdjustmentReasonCode>('Correction')
  const [notes, setNotes] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const locations = data.locations.filter((l) => l.warehouseId === warehouseId && l.status === 'active')

  useEffect(() => {
    if (!open || !preset) return
    if (preset.warehouseId) setWarehouseId(preset.warehouseId)
    if (preset.productId) setProductId(preset.productId)
    if (preset.locationId) setLocationId(preset.locationId)
  }, [open, preset])

  const submit = () => {
    const ok = run(
      () =>
        postAdjustment({
          warehouseId,
          productId,
          locationId: locationId || undefined,
          qtyDelta: Number(qtyDelta),
          reasonCode,
          notes,
        }),
      'Adjustment posted',
    )
    if (ok) {
      onOpenChange(false)
      setQtyDelta(1)
      setNotes('')
      setReasonCode('Correction')
    }
  }

  const trySubmit = () => {
    if (Math.abs(Number(qtyDelta)) >= threshold && threshold > 0) setConfirmOpen(true)
    else submit()
  }

  return (
    <>
      <Modal open={open} onOpenChange={onOpenChange} title="Post adjustment" description="Positive quantities increase on-hand. Damage reclassifies available into the damaged bucket." wide>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            trySubmit()
          }}
        >
          <Field label="Warehouse">
            <SelectInput
              value={warehouseId}
              onChange={(e) => {
                setWarehouseId(e.target.value)
                setLocationId('')
              }}
            >
              {data.warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Product">
            <SelectInput value={productId} onChange={(e) => setProductId(e.target.value)}>
              {data.products
                .filter((p) => !p.deletedAt)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name}
                  </option>
                ))}
            </SelectInput>
          </Field>
          <Field label="Location (optional)">
            <SelectInput value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              <option value="">Default pick bin</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </SelectInput>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Quantity delta">
              <TextInput type="number" value={qtyDelta} onChange={(e) => setQtyDelta(Number(e.target.value))} required />
            </Field>
            <Field label="Reason code">
              <SelectInput value={reasonCode} onChange={(e) => setReasonCode(e.target.value as AdjustmentReasonCode)}>
                {ADJUSTMENT_REASON_CODES.map((code) => (
                  <option key={code} value={code}>
                    {reasonLabel(code)}
                  </option>
                ))}
              </SelectInput>
            </Field>
          </div>
          <Field label="Notes">
            <TextInput value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional detail" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Post to ledger</Button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm large adjustment"
        description={`This change is ${Math.abs(Number(qtyDelta))} units (threshold ${threshold}). Post to the ledger?`}
        confirmLabel="Post adjustment"
        destructive={Number(qtyDelta) < 0}
        onConfirm={submit}
      />
    </>
  )
}

function LedgerDrawer({
  open,
  onOpenChange,
  balance,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  balance: Balance | null
}) {
  const data = useDomainStore((s) => s.data)
  const rows = useMemo(() => {
    if (!balance) return [] as LedgerEntry[]
    return data.ledger
      .filter((l) => l.productId === balance.productId && l.warehouseId === balance.warehouseId)
      .slice(0, 60)
  }, [balance, data.ledger])
  const product = balance ? data.products.find((p) => p.id === balance.productId) : null
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={product ? `${product.sku} · movement history` : 'Movement history'}
      description={balance ? `${nameOf(data.warehouses, balance.warehouseId)} · ${data.locations.find((l) => l.id === balance.locationId)?.code ?? ''}` : undefined}
      wide
    >
      {rows.length === 0 ? (
        <EmptyState title="No movements" body="Ledger is empty for this position." />
      ) : (
        <ul className="max-h-[480px] divide-y divide-border overflow-auto rounded-[10px] border border-border">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
              <div>
                <p className="font-medium">{row.movementType.replaceAll('_', ' ')}</p>
                <p className="text-xs text-muted-foreground">{row.note || row.referenceId}</p>
              </div>
              <div className="text-right">
                <p className="tabular">{formatQty(row.qty)}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(row.at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex justify-end">
        <Button asChild variant="outline">
          <Link to="/app/inventory/ledger">Open full ledger</Link>
        </Button>
      </div>
    </Modal>
  )
}

export function InventoryPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const warehouseId = useSettingsStore((s) => s.warehouseId)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const view = (params.get('view') as StockView | null) ?? 'all'
  const categoryId = params.get('category') ?? 'all'
  const [adjustOpen, setAdjustOpen] = useState(false)
  const [drawerBalance, setDrawerBalance] = useState<Balance | null>(null)

  const scoped = scopedBalances(data, warehouseId)
  const kpis = useMemo(() => inventoryKpis(data, scoped), [data, scoped])

  const rows = useMemo(() => {
    return scoped.filter((b) => {
      const product = data.products.find((p) => p.id === b.productId)
      if (!product || product.deletedAt) return false
      if (categoryId !== 'all' && product.categoryId !== categoryId) return false
      const transit = inTransitQty(data.transfers, b.productId, b.warehouseId)
      const health = positionHealth(product, b, transit)
      if (view === 'low') return health === 'low'
      if (view === 'out') return health === 'out' || availableOf(b) <= 0
      if (view === 'damaged') return b.damaged > 0
      if (view === 'quarantine') return b.quarantined > 0
      return true
    })
  }, [scoped, data, categoryId, view])

  const columns = useMemo<ColumnDef<Balance, unknown>[]>(
    () => [
      {
        id: 'sku',
        header: 'SKU',
        accessorFn: (b) => data.products.find((p) => p.id === b.productId)?.sku ?? '',
        cell: ({ row }) => <span className="mono text-xs">{data.products.find((p) => p.id === row.original.productId)?.sku}</span>,
      },
      { id: 'name', header: 'Product', accessorFn: (b) => nameOf(data.products, b.productId) },
      { id: 'wh', header: 'Warehouse', accessorFn: (b) => nameOf(data.warehouses, b.warehouseId) },
      { id: 'loc', header: 'Location', accessorFn: (b) => data.locations.find((l) => l.id === b.locationId)?.code ?? '' },
      { accessorKey: 'onHand', header: 'On hand', cell: ({ row }) => formatQty(row.original.onHand) },
      { accessorKey: 'reserved', header: 'Reserved', cell: ({ row }) => formatQty(row.original.reserved) },
      { accessorKey: 'damaged', header: 'Damaged', cell: ({ row }) => formatQty(row.original.damaged) },
      { accessorKey: 'quarantined', header: 'Quarantine', cell: ({ row }) => formatQty(row.original.quarantined) },
      {
        id: 'inTransit',
        header: 'In transit',
        accessorFn: (b) => inTransitQty(data.transfers, b.productId, b.warehouseId),
        cell: ({ row }) => formatQty(inTransitQty(data.transfers, row.original.productId, row.original.warehouseId)),
      },
      {
        id: 'safety',
        header: 'Safety',
        accessorFn: (b) => data.products.find((p) => p.id === b.productId)?.minStock ?? 0,
        cell: ({ row }) => formatQty(data.products.find((p) => p.id === row.original.productId)?.minStock ?? 0),
      },
      {
        id: 'available',
        header: 'Available',
        accessorFn: (b) => availableOf(b),
        cell: ({ row }) => formatQty(availableOf(row.original)),
      },
      {
        id: 'status',
        header: 'Status',
        accessorFn: (b) => {
          const product = data.products.find((p) => p.id === b.productId)
          return positionHealth(product, b, inTransitQty(data.transfers, b.productId, b.warehouseId))
        },
        cell: ({ row }) => {
          const product = data.products.find((p) => p.id === row.original.productId)
          return healthBadge(positionHealth(product, row.original, inTransitQty(data.transfers, row.original.productId, row.original.warehouseId)))
        },
      },
      {
        id: 'batch',
        header: 'Batch / expiry',
        accessorFn: (b) => {
          const product = data.products.find((p) => p.id === b.productId)
          if (!product || product.tracking === 'none') return ''
          const batch = batchHint(data.batches, b.productId, b.batchId)
          return batch?.code ?? (b.batchId ? b.batchId : '—')
        },
        cell: ({ row }) => {
          const product = data.products.find((p) => p.id === row.original.productId)
          if (!product || product.tracking === 'none') return <span className="text-muted-foreground">—</span>
          const batch = batchHint(data.batches, row.original.productId, row.original.batchId)
          if (!batch) return <span className="text-muted-foreground">Unbatched</span>
          return (
            <span className="text-xs">
              <span className="mono">{batch.code}</span>
              {product.trackExpiry ? <span className="ml-1 text-muted-foreground">exp {batch.expiresOn.slice(0, 10)}</span> : null}
            </span>
          )
        },
      },
      {
        id: 'value',
        header: 'Value',
        accessorFn: (b) => b.onHand * b.unitCost,
        cell: ({ row }) => <Money value={row.original.onHand * row.original.unitCost} />,
      },
    ],
    [data],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  const setView = (next: StockView) => {
    const p = new URLSearchParams(params)
    if (next === 'all') p.delete('view')
    else p.set('view', next)
    setParams(p)
  }

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Stock balances"
        description="Available = on hand − reserved − damaged − quarantined. Live positions across the scoped warehouse filter."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/app/inventory/ledger')}>
              Ledger
            </Button>
            {user && can(user.roleKey, 'inventory', 'create') ? <Button onClick={() => setAdjustOpen(true)}>Adjust stock</Button> : null}
          </div>
        }
      />

      <StockNav active="balances" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-8">
        <Kpi label="On-hand value" value={<Money value={kpis.onHandValue} />} hint="Scoped warehouse" />
        <Kpi label="Available units" value={formatQty(kpis.availableUnits)} />
        <Kpi label="Low stock SKUs" value={String(kpis.lowCount)} tone={kpis.lowCount ? 'warn' : 'good'} />
        <Kpi label="Out of stock" value={String(kpis.outCount)} tone={kpis.outCount ? 'bad' : 'good'} />
        <Kpi label="Reserved" value={formatQty(kpis.reservedUnits)} />
        <Kpi label="Damaged" value={formatQty(kpis.damagedUnits)} tone={kpis.damagedUnits ? 'warn' : undefined} />
        <Kpi label="Quarantine" value={formatQty(kpis.quarantinedUnits)} tone={kpis.quarantinedUnits ? 'warn' : undefined} />
        <Kpi label="In transit" value={formatQty(kpis.inTransitUnits)} tone={kpis.inTransitUnits ? 'warn' : 'good'} />
      </div>

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(r) => r.id}
        searchPlaceholder="Search SKU, warehouse, location"
        emptyTitle="No positions match"
        emptyBody="Try another warehouse, category, or stock view."
        canExport={!!user && can(user.roleKey, 'inventory', 'export')}
        exportName="stock-balances"
        toExport={(b) => ({
          SKU: data.products.find((p) => p.id === b.productId)?.sku ?? '',
          OnHand: b.onHand,
          Reserved: b.reserved,
          Damaged: b.damaged,
          Quarantined: b.quarantined,
          Available: availableOf(b),
          Value: Math.round(b.onHand * b.unitCost),
        })}
        onRowClick={(b) => setDrawerBalance(b)}
        toolbar={
          <>
            {(
              [
                ['all', 'All'],
                ['low', 'Low'],
                ['out', 'Out'],
                ['damaged', 'Damaged'],
                ['quarantine', 'Quarantine'],
              ] as const
            ).map(([key, label]) => (
              <Button key={key} size="sm" variant={view === key ? 'primary' : 'outline'} onClick={() => setView(key)}>
                {label}
              </Button>
            ))}
            <SelectInput
              className="w-auto min-w-[9rem]"
              value={categoryId}
              onChange={(e) => {
                const p = new URLSearchParams(params)
                if (e.target.value === 'all') p.delete('category')
                else p.set('category', e.target.value)
                setParams(p)
              }}
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {data.categories
                .filter((c) => !c.deletedAt)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </SelectInput>
          </>
        }
      />

      <AdjustStockModal open={adjustOpen} onOpenChange={setAdjustOpen} />
      <LedgerDrawer open={!!drawerBalance} onOpenChange={(o) => !o && setDrawerBalance(null)} balance={drawerBalance} />
    </div>
  )
}

export function AdjustmentListPage() {
  const data = useDomainStore((s) => s.data)
  const rows = data.adjustments
  const user = useCurrentUser()
  const [open, setOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')

  const filtered = useMemo(
    () => rows.filter((r) => statusFilter === 'all' || r.status === statusFilter),
    [rows, statusFilter],
  )

  const stats = useMemo(() => {
    const posted = rows.filter((r) => r.status === 'posted').length
    const draft = rows.filter((r) => r.status === 'draft').length
    const lineDelta = rows.reduce((s, r) => s + r.lines.reduce((a, l) => a + Math.abs(l.qtyDelta), 0), 0)
    return { total: rows.length, posted, draft, lineDelta, impact: adjustmentValueImpact(data) }
  }, [rows, data])

  const columns = useMemo<ColumnDef<(typeof rows)[number], unknown>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'Number',
        cell: ({ row }) => <span className="mono text-xs font-semibold">{row.original.number}</span>,
      },
      {
        id: 'warehouse',
        header: 'Warehouse',
        accessorFn: (r) => nameOf(data.warehouses, r.warehouseId),
      },
      {
        accessorKey: 'reason',
        header: 'Reason',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{row.original.reason}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {row.original.lines.length} line{row.original.lines.length === 1 ? '' : 's'}
            </p>
          </div>
        ),
      },
      {
        id: 'delta',
        header: 'Qty Δ',
        accessorFn: (r) => r.lines.reduce((s, l) => s + l.qtyDelta, 0),
        cell: ({ row }) => {
          const delta = row.original.lines.reduce((s, l) => s + l.qtyDelta, 0)
          return (
            <span className={cn('tabular font-medium', delta < 0 && 'text-warning', delta > 0 && 'text-accent')}>
              {delta > 0 ? '+' : ''}
              {formatQty(delta)}
            </span>
          )
        },
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'when',
        header: 'Posted',
        accessorFn: (r) => r.postedAt ?? r.createdAt,
        cell: ({ row }) => formatDateTime(row.original.postedAt ?? row.original.createdAt),
      },
    ],
    [data.warehouses],
  )

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Adjustments"
        description="Reason-coded stock corrections that write to the ledger, audit trail, and notifications."
        actions={
          user && can(user.roleKey, 'inventory', 'create') ? (
            <Button onClick={() => setOpen(true)}>New adjustment</Button>
          ) : null
        }
      />
      <StockNav active="adjustments" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Adjustments" value={String(stats.total)} hint={`${stats.posted} posted · ${stats.draft} draft`} />
        <Kpi label="Abs qty moved" value={formatQty(stats.lineDelta)} hint="Sum of |line deltas|" />
        <Kpi label="Value impact" value={<Money value={stats.impact} />} hint="Estimated ledger value Δ" />
        <Kpi label="Posted" value={String(stats.posted)} tone="good" hint="On the stock ledger" />
      </div>

      {!rows.length ? (
        <Panel large>
          <EmptyState
            title="No adjustments yet"
            body="Post a correction when physical stock differs from the book."
            action={
              user && can(user.roleKey, 'inventory', 'create') ? (
                <Button onClick={() => setOpen(true)}>Adjust stock</Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search number or reason"
          emptyTitle="No adjustments match"
          emptyBody="Try another status filter."
          canExport={!!user && can(user.roleKey, 'inventory', 'export')}
          exportName="stock-adjustments"
          toExport={(r) => ({
            Number: r.number,
            Warehouse: nameOf(data.warehouses, r.warehouseId),
            Reason: r.reason,
            Status: r.status,
            Lines: r.lines.length,
            Delta: r.lines.reduce((s, l) => s + l.qtyDelta, 0),
            When: r.postedAt ?? r.createdAt,
          })}
          toolbar={
            <SelectInput
              className="w-auto min-w-[8rem]"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter status"
            >
              <option value="all">All statuses</option>
              <option value="posted">Posted</option>
              <option value="draft">Draft</option>
            </SelectInput>
          }
        />
      )}
      <AdjustStockModal open={open} onOpenChange={setOpen} />
    </div>
  )
}

/** Kept for deep links / barcode scan prefill. */
export function AdjustmentCreatePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [open, setOpen] = useState(true)
  const preset = useMemo(
    () => ({
      productId: params.get('productId') ?? undefined,
      warehouseId: params.get('warehouseId') ?? undefined,
      locationId: params.get('locationId') ?? undefined,
    }),
    [params],
  )
  return (
    <div className="sf-stack w-full max-w-2xl">
      <BackLink to="/app/inventory/adjustments">Adjustments</BackLink>
      <PageHeader
        eyebrow="Inventory"
        title="Post adjustment"
        description={
          params.get('scan')
            ? 'Prefill from barcode scan. Confirm quantity and reason, then post to the ledger.'
            : 'Write a reason-coded quantity change to the stock ledger.'
        }
      />
      <StockNav active="adjustments" />
      <Panel>
        <SectionHeading title="Adjustment form" hint="Opens the posting dialog. Cancel returns to the adjustments list." />
        <Button onClick={() => setOpen(true)}>Open form</Button>
      </Panel>
      <AdjustStockModal
        open={open}
        preset={preset}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) navigate('/app/inventory/adjustments')
        }}
      />
    </div>
  )
}

export function CycleCountListPage() {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [warehouseId, setWarehouseId] = useState(data.warehouses.find((w) => !w.deletedAt)?.id ?? '')
  const [statusFilter, setStatusFilter] = useState('all')

  const rows = useMemo(
    () => data.cycleCounts.filter((c) => statusFilter === 'all' || c.status === statusFilter),
    [data.cycleCounts, statusFilter],
  )

  const stats = useMemo(() => {
    const open = data.cycleCounts.filter((c) => c.status === 'open').length
    const posted = data.cycleCounts.filter((c) => c.status === 'posted').length
    const variances = discrepancyRows(data).length
    return { total: data.cycleCounts.length, open, posted, variances }
  }, [data])

  const columns = useMemo<ColumnDef<(typeof data.cycleCounts)[number], unknown>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'Number',
        cell: ({ row }) => <span className="mono text-xs font-semibold">{row.original.number}</span>,
      },
      {
        id: 'warehouse',
        header: 'Warehouse',
        accessorFn: (r) => nameOf(data.warehouses, r.warehouseId),
      },
      {
        id: 'lines',
        header: 'Lines',
        accessorFn: (r) => r.lines.length,
        cell: ({ row }) => <span className="tabular">{row.original.lines.length}</span>,
      },
      {
        id: 'variance',
        header: 'Variances',
        accessorFn: (r) =>
          r.status === 'posted'
            ? r.lines.filter((l) => l.countedQty != null && round2(l.countedQty - l.systemQty) !== 0).length
            : 0,
        cell: ({ row }) => {
          if (row.original.status !== 'posted') return <span className="text-muted-foreground">—</span>
          const n = row.original.lines.filter((l) => l.countedQty != null && round2(l.countedQty - l.systemQty) !== 0).length
          return <span className={cn('tabular font-medium', n ? 'text-warning' : 'text-accent')}>{n}</span>
        },
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'when',
        header: 'Updated',
        accessorFn: (r) => r.postedAt ?? r.createdAt,
        cell: ({ row }) => formatDateTime(row.original.postedAt ?? row.original.createdAt),
      },
    ],
    [data.warehouses],
  )

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Cycle counts"
        description="Physical count sheets that post variances onto the stock ledger and feed reconciliation."
        actions={
          user && can(user.roleKey, 'inventory', 'create') ? (
            <Button
              onClick={() => {
                if (!warehouseId) return
                const id = createCycleCount(warehouseId)
                navigate(`/app/inventory/cycle-counts/${id}`)
              }}
            >
              Open count
            </Button>
          ) : null
        }
      />
      <StockNav active="cycle-counts" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Counts" value={String(stats.total)} hint="All cycle count sheets" />
        <Kpi label="Open" value={String(stats.open)} tone={stats.open ? 'warn' : 'good'} hint="Awaiting post" />
        <Kpi label="Posted" value={String(stats.posted)} tone="good" hint="On the ledger" />
        <Kpi label="Discrepancies" value={String(stats.variances)} tone={stats.variances ? 'warn' : undefined} hint="Non-zero variances" />
      </div>

      {!data.cycleCounts.length ? (
        <Panel large>
          <EmptyState
            title="No cycle counts"
            body="Open a count for a warehouse to reconcile physical stock against the book."
            action={
              user && can(user.roleKey, 'inventory', 'create') ? (
                <Button
                  onClick={() => {
                    if (!warehouseId) return
                    const id = createCycleCount(warehouseId)
                    navigate(`/app/inventory/cycle-counts/${id}`)
                  }}
                >
                  Open count
                </Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search count number or warehouse"
          emptyTitle="No counts match"
          emptyBody="Try another status filter."
          canExport={!!user && can(user.roleKey, 'inventory', 'export')}
          exportName="cycle-counts"
          toExport={(r) => ({
            Number: r.number,
            Warehouse: nameOf(data.warehouses, r.warehouseId),
            Status: r.status,
            Lines: r.lines.length,
            When: r.postedAt ?? r.createdAt,
          })}
          onRowClick={(r) => navigate(`/app/inventory/cycle-counts/${r.id}`)}
          toolbar={
            <>
              <SelectInput
                className="w-auto min-w-[10rem]"
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                aria-label="Warehouse for new count"
              >
                {data.warehouses
                  .filter((w) => !w.deletedAt)
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
              </SelectInput>
              <SelectInput
                className="w-auto min-w-[8rem]"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status"
              >
                <option value="all">All statuses</option>
                <option value="open">Open</option>
                <option value="posted">Posted</option>
              </SelectInput>
            </>
          }
        />
      )}
    </div>
  )
}

export function CycleCountDetailPage() {
  const { countId } = useParams()
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const row = data.cycleCounts.find((c) => c.id === countId)
  const [counts, setCounts] = useState<Record<string, number>>({})

  if (!row) {
    return (
      <div className="sf-stack">
        <EmptyState
          title="Count not found"
          body="This cycle count is missing from the domain store."
          action={<Button onClick={() => navigate('/app/inventory/cycle-counts')}>Back to counts</Button>}
        />
      </div>
    )
  }

  const systemTotal = row.lines.reduce((s, l) => s + l.systemQty, 0)
  const countedTotal = row.lines.reduce((s, l) => s + (counts[l.id] ?? l.countedQty ?? l.systemQty), 0)
  const varianceLines =
    row.status === 'posted'
      ? row.lines.filter((l) => l.countedQty != null && round2(l.countedQty - l.systemQty) !== 0).length
      : row.lines.filter((l) => round2((counts[l.id] ?? l.systemQty) - l.systemQty) !== 0).length

  return (
    <div className="sf-stack">
      <BackLink to="/app/inventory/cycle-counts">Cycle counts</BackLink>
      <PageHeader
        eyebrow={row.number}
        title="Count sheet"
        description={`${nameOf(data.warehouses, row.warehouseId)} · ${row.lines.length} positions`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={row.status} />
            {row.status === 'open' && user && can(user.roleKey, 'inventory', 'edit') ? (
              <Button
                onClick={() =>
                  run(
                    () =>
                      postCycleCount(
                        row.id,
                        Object.fromEntries(row.lines.map((l) => [l.id, counts[l.id] ?? l.systemQty])),
                      ),
                    'Count posted',
                  )
                }
              >
                Post variance
              </Button>
            ) : (
              <Button variant="outline" onClick={() => navigate('/app/inventory/reconcile')}>
                View discrepancies
              </Button>
            )}
          </div>
        }
      />
      <StockNav active="cycle-counts" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="System total" value={formatQty(systemTotal)} hint="Book quantity" />
        <Kpi label="Counted total" value={formatQty(countedTotal)} hint={row.status === 'open' ? 'In progress' : 'Posted'} />
        <Kpi
          label="Net Δ"
          value={`${countedTotal - systemTotal > 0 ? '+' : ''}${formatQty(countedTotal - systemTotal)}`}
          tone={countedTotal - systemTotal !== 0 ? 'warn' : 'good'}
        />
        <Kpi label="Variance lines" value={String(varianceLines)} tone={varianceLines ? 'warn' : 'good'} />
      </div>

      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Count lines" hint="Enter physical counts, then post to write ledger variances." />
        </div>
        <div className="divide-y divide-border/80">
          {row.lines.map((line) => {
            const counted = row.status === 'open' ? (counts[line.id] ?? line.systemQty) : (line.countedQty ?? 0)
            const variance = round2(counted - line.systemQty)
            return (
              <div
                key={line.id}
                className="grid items-center gap-3 px-4 py-3.5 text-sm sm:px-5 md:grid-cols-[1.4fr_7rem_9rem_6rem]"
              >
                <div className="min-w-0">
                  <p className="font-medium">{nameOf(data.products, line.productId)}</p>
                  <p className="mono mt-0.5 text-[11px] text-muted-foreground">
                    {data.products.find((p) => p.id === line.productId)?.sku} ·{' '}
                    {data.locations.find((l) => l.id === line.locationId)?.code}
                  </p>
                </div>
                <span className="tabular text-secondary-text">Sys {formatQty(line.systemQty)}</span>
                {row.status === 'open' ? (
                  <TextInput
                    type="number"
                    aria-label="Counted quantity"
                    defaultValue={line.systemQty}
                    onChange={(e) => setCounts((c) => ({ ...c, [line.id]: Number(e.target.value) }))}
                  />
                ) : (
                  <span className="tabular">Cnt {formatQty(line.countedQty ?? 0)}</span>
                )}
                <span className={cn('tabular font-medium', variance !== 0 ? 'text-warning' : 'text-muted-foreground')}>
                  {variance === 0 ? '—' : `${variance > 0 ? '+' : ''}${formatQty(variance)}`}
                </span>
              </div>
            )
          })}
        </div>
      </Panel>
    </div>
  )
}

export function ReconcilePage() {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const rows = useMemo(() => discrepancyRows(data), [data])

  const stats = useMemo(() => {
    const absQty = rows.reduce((s, r) => s + Math.abs(r.variance), 0)
    const short = rows.filter((r) => r.variance < 0).length
    const over = rows.filter((r) => r.variance > 0).length
    return { count: rows.length, absQty, short, over }
  }, [rows])

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Reconciliation"
        description="Discrepancies from posted cycle counts — system vs counted, ready for follow-up."
        actions={
          <Button variant="outline" onClick={() => navigate('/app/inventory/cycle-counts')}>
            Cycle counts
          </Button>
        }
      />
      <StockNav active="reconcile" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Discrepancies" value={String(stats.count)} tone={stats.count ? 'warn' : 'good'} />
        <Kpi label="Abs variance qty" value={formatQty(stats.absQty)} hint="Sum of |Δ|" />
        <Kpi label="Short" value={String(stats.short)} tone={stats.short ? 'bad' : undefined} hint="Counted under book" />
        <Kpi label="Over" value={String(stats.over)} tone={stats.over ? 'warn' : undefined} hint="Counted over book" />
      </div>

      {!rows.length ? (
        <Panel large>
          <EmptyState
            title="No discrepancies"
            body="Posted cycle counts with zero variance will not appear here."
            action={<Button onClick={() => navigate('/app/inventory/cycle-counts')}>Open cycle counts</Button>}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search count or SKU"
          emptyTitle="No discrepancies match"
          emptyBody="Refine search to find a variance line."
          canExport={!!user && can(user.roleKey, 'inventory', 'export')}
          exportName="inventory-discrepancies"
          toExport={(r) => ({
            Count: r.countNumber,
            SKU: data.products.find((p) => p.id === r.productId)?.sku ?? '',
            System: r.systemQty,
            Counted: r.countedQty,
            Variance: r.variance,
          })}
          onRowClick={(r) => navigate(`/app/inventory/cycle-counts/${r.countId}`)}
          columns={[
            { accessorKey: 'countNumber', header: 'Count', cell: ({ row }) => <span className="mono text-xs">{row.original.countNumber}</span> },
            { id: 'sku', header: 'SKU', accessorFn: (r) => data.products.find((p) => p.id === r.productId)?.sku ?? '' },
            { id: 'wh', header: 'Warehouse', accessorFn: (r) => nameOf(data.warehouses, r.warehouseId) },
            { id: 'loc', header: 'Location', accessorFn: (r) => data.locations.find((l) => l.id === r.locationId)?.code ?? '' },
            { accessorKey: 'systemQty', header: 'System', cell: ({ row }) => formatQty(row.original.systemQty) },
            { accessorKey: 'countedQty', header: 'Counted', cell: ({ row }) => formatQty(row.original.countedQty) },
            {
              accessorKey: 'variance',
              header: 'Variance',
              cell: ({ row }) => (
                <span className={row.original.variance !== 0 ? 'tabular font-medium text-warning' : 'tabular'}>
                  {row.original.variance > 0 ? '+' : ''}
                  {formatQty(row.original.variance)}
                </span>
              ),
            },
            { accessorKey: 'postedAt', header: 'Posted', cell: ({ row }) => (row.original.postedAt ? formatDateTime(row.original.postedAt) : '—') },
          ]}
        />
      )}
    </div>
  )
}

export function InventoryAgingPage() {
  const data = useDomainStore((s) => s.data)
  const warehouseId = useSettingsStore((s) => s.warehouseId)
  const user = useCurrentUser()
  const [bucketFilter, setBucketFilter] = useState('all')
  const allRows = useMemo(() => inventoryAgingRows(data, warehouseId), [data, warehouseId])
  const rows = useMemo(
    () => (bucketFilter === 'all' ? allRows : allRows.filter((r) => r.bucket === bucketFilter)),
    [allRows, bucketFilter],
  )
  const totals = useMemo(() => {
    const map: Record<string, number> = { '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }
    for (const r of allRows) map[r.bucket] = (map[r.bucket] ?? 0) + r.value
    return map
  }, [allRows])

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Inventory aging"
        description="Age buckets by last ledger movement per product and warehouse. Values use on-hand × unit cost."
      />
      <StockNav active="aging" />
      <SimulationBanner />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        {(['0-30', '31-60', '61-90', '90+'] as const).map((bucket) => (
          <Kpi
            key={bucket}
            label={`${bucket} days`}
            value={<Money value={totals[bucket] ?? 0} />}
            tone={bucket === '90+' ? 'warn' : undefined}
            hint="On-hand value in bucket"
          />
        ))}
      </div>
      <DataTable
        data={rows}
        getRowId={(r) => r.id}
        searchPlaceholder="Search product"
        emptyTitle="No aging rows"
        emptyBody="No on-hand stock in the current warehouse scope."
        canExport={!!user && can(user.roleKey, 'inventory', 'export')}
        exportName="inventory-aging"
        toExport={(r) => ({
          SKU: data.products.find((p) => p.id === r.productId)?.sku ?? '',
          Warehouse: nameOf(data.warehouses, r.warehouseId),
          OnHand: r.onHand,
          Value: r.value,
          Days: r.days,
          Bucket: r.bucket,
        })}
        toolbar={
          <SelectInput
            className="w-auto min-w-[8rem]"
            value={bucketFilter}
            onChange={(e) => setBucketFilter(e.target.value)}
            aria-label="Filter age bucket"
          >
            <option value="all">All buckets</option>
            <option value="0-30">0–30 days</option>
            <option value="31-60">31–60 days</option>
            <option value="61-90">61–90 days</option>
            <option value="90+">90+ days</option>
          </SelectInput>
        }
        columns={[
          { id: 'sku', header: 'SKU', accessorFn: (r) => data.products.find((p) => p.id === r.productId)?.sku ?? '' },
          { id: 'name', header: 'Product', accessorFn: (r) => nameOf(data.products, r.productId) },
          { id: 'wh', header: 'Warehouse', accessorFn: (r) => nameOf(data.warehouses, r.warehouseId) },
          { accessorKey: 'onHand', header: 'On hand', cell: ({ row }) => formatQty(row.original.onHand) },
          { accessorKey: 'value', header: 'Value', cell: ({ row }) => <Money value={row.original.value} /> },
          { accessorKey: 'days', header: 'Days', cell: ({ row }) => <span className="tabular">{row.original.days}</span> },
          { accessorKey: 'bucket', header: 'Bucket', cell: ({ row }) => <StatusBadge status={row.original.bucket === '90+' ? 'warning' : 'open'} /> },
          { accessorKey: 'lastMovementAt', header: 'Last move', cell: ({ row }) => formatDateTime(row.original.lastMovementAt) },
        ]}
      />
    </div>
  )
}

export function LedgerPage() {
  const data = useDomainStore((s) => s.data)
  const warehouseId = useSettingsStore((s) => s.warehouseId)
  const user = useCurrentUser()
  const [productFilter, setProductFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')

  const scoped = useMemo(() => {
    return data.ledger.filter((l) => {
      if (warehouseId && warehouseId !== 'all' && l.warehouseId !== warehouseId) return false
      if (productFilter !== 'all' && l.productId !== productFilter) return false
      if (typeFilter !== 'all' && l.movementType !== typeFilter) return false
      return true
    })
  }, [data.ledger, warehouseId, productFilter, typeFilter])

  const stats = useMemo(() => {
    const types = new Map<string, number>()
    for (const l of scoped) types.set(l.movementType, (types.get(l.movementType) ?? 0) + 1)
    const adjustments = types.get('ADJUSTMENT') ?? 0
    const receipts = types.get('RECEIPT') ?? 0
    const issues = types.get('ISSUE') ?? 0
    return { total: scoped.length, adjustments, receipts, issues }
  }, [scoped])

  const movementTypes = useMemo(
    () => [...new Set(data.ledger.map((l) => l.movementType))].sort(),
    [data.ledger],
  )

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Inventory"
        title="Stock ledger"
        description="Immutable movements. Damage and quarantine reclasses keep on-hand unchanged while shifting buckets."
      />
      <StockNav active="ledger" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Movements" value={String(stats.total)} hint="In current filters" />
        <Kpi label="Receipts" value={String(stats.receipts)} tone="good" />
        <Kpi label="Issues" value={String(stats.issues)} />
        <Kpi label="Adjustments" value={String(stats.adjustments)} tone={stats.adjustments ? 'warn' : undefined} />
      </div>

      <DataTable
        data={scoped}
        getRowId={(r) => r.id}
        searchPlaceholder="Search movement or reference"
        emptyTitle="No ledger rows"
        emptyBody="Adjust filters or post stock activity to populate the ledger."
        canExport={!!user && can(user.roleKey, 'inventory', 'export')}
        exportName="stock-ledger"
        toExport={(r) => ({ When: r.at, Type: r.movementType, Qty: r.qty, Ref: r.referenceId, Note: r.note })}
        toolbar={
          <>
            <SelectInput
              className="w-auto min-w-[12rem]"
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              aria-label="Filter by product"
            >
              <option value="all">All products</option>
              {data.products
                .filter((p) => !p.deletedAt)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name}
                  </option>
                ))}
            </SelectInput>
            <SelectInput
              className="w-auto min-w-[9rem]"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter movement type"
            >
              <option value="all">All types</option>
              {movementTypes.map((t) => (
                <option key={t} value={t}>
                  {t.replaceAll('_', ' ')}
                </option>
              ))}
            </SelectInput>
          </>
        }
        columns={[
          { accessorKey: 'at', header: 'When', cell: ({ row }) => formatDateTime(row.original.at) },
          { accessorKey: 'movementType', header: 'Type', cell: ({ row }) => <StatusBadge status={row.original.movementType.toLowerCase()} /> },
          { id: 'sku', header: 'SKU', accessorFn: (r) => data.products.find((p) => p.id === r.productId)?.sku ?? '' },
          { id: 'wh', header: 'Warehouse', accessorFn: (r) => nameOf(data.warehouses, r.warehouseId) },
          { accessorKey: 'qty', header: 'Qty', cell: ({ row }) => formatQty(row.original.qty) },
          { accessorKey: 'note', header: 'Note' },
        ]}
      />
    </div>
  )
}

export function ValuationPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const warehouseId = useSettingsStore((s) => s.warehouseId)
  const user = useCurrentUser()
  const { pathname } = useLocation()
  const financeCtx = pathname.startsWith('/app/finance')
  const [method, setMethod] = useState<'wac' | 'fifo'>('wac')
  const balances = scopedBalances(data, warehouseId)

  const wac = useMemo(() => valuationService.weightedAverage(warehouseId, data, balances), [data, balances, warehouseId])
  const fifo = useMemo(() => valuationService.fifo(warehouseId, data), [data, warehouseId])
  const active = method === 'wac' ? wac : fifo

  const byWh = useMemo(() => {
    return data.warehouses
      .filter((w) => !w.deletedAt)
      .map((w) => {
        const bals = data.balances.filter((b) => b.warehouseId === w.id)
        const value =
          method === 'wac'
            ? valuationService.weightedAverage(w.id, data, bals).total
            : valuationService.fifo(w.id, data).total
        return { id: w.id, name: w.name, value }
      })
      .sort((a, b) => b.value - a.value)
  }, [data, method])

  const byCategory = useMemo(() => {
    return data.categories
      .filter((c) => !c.deletedAt)
      .map((c) => {
        const productIds = new Set(data.products.filter((p) => p.categoryId === c.id).map((p) => p.id))
        const lines = active.lines.filter((l) => productIds.has(l.productId))
        return { id: c.id, name: c.name, value: round2(lines.reduce((s, l) => s + l.value, 0)) }
      })
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [data, active.lines])

  const writeOffs = useMemo(() => writeOffValue(data), [data])
  const adjImpact = useMemo(() => adjustmentValueImpact(data), [data])
  const exportModule = financeCtx ? 'finance' : 'inventory'

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow={financeCtx ? 'Ledger & GST' : 'Inventory'}
        title="Inventory valuation"
        description="Toggle FIFO vs weighted average. Totals recompute from balances and the stock ledger."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant={method === 'wac' ? 'primary' : 'outline'} size="sm" onClick={() => setMethod('wac')}>
              Weighted avg
            </Button>
            <Button variant={method === 'fifo' ? 'primary' : 'outline'} size="sm" onClick={() => setMethod('fifo')}>
              FIFO sim
            </Button>
            {financeCtx ? (
              <Button asChild variant="outline" size="sm">
                <Link to="/app/finance/cost-history">Cost history</Link>
              </Button>
            ) : null}
          </div>
        }
      />
      {financeCtx ? <FinanceNav active="valuation" /> : <StockNav active="valuation" />}
      <SimulationBanner />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Inventory value"
          value={<Money value={active.total} />}
          hint={method === 'wac' ? 'Weighted average' : 'FIFO layers'}
          tone="good"
        />
        <Kpi label="Lines valued" value={String(active.lines.length)} />
        <Kpi label="Write-offs" value={<Money value={writeOffs} />} hint="SCRAP / DAMAGE" tone={writeOffs ? 'warn' : 'good'} />
        <Kpi label="Method gap" value={<Money value={Math.abs(wac.total - fifo.total)} />} hint="|WAC − FIFO|" />
      </div>

      <div className="grid gap-[var(--sf-stack)] xl:grid-cols-2">
        <div className="sf-stack-tight min-w-0">
          <SectionHeading title="By warehouse" hint="Value under the active costing method." />
          <DataTable
            data={byWh}
            getRowId={(r) => r.id}
            searchPlaceholder="Search warehouse"
            emptyTitle="No warehouses"
            emptyBody="Add warehouses to see valuation by site."
            canExport={!!user && can(user.roleKey, exportModule, 'export')}
            exportName={`valuation-wh-${method}`}
            toExport={(r) => ({ Warehouse: r.name, Value: r.value })}
            columns={[
              { accessorKey: 'name', header: 'Warehouse' },
              { accessorKey: 'value', header: 'Value', cell: ({ row }) => <Money value={row.original.value} /> },
            ]}
          />
        </div>
        <div className="sf-stack-tight min-w-0">
          <SectionHeading title="By category" hint="Catalog families with on-hand value." />
          <DataTable
            data={byCategory}
            getRowId={(r) => r.id}
            searchPlaceholder="Search category"
            emptyTitle="No category value"
            emptyBody="No valued stock mapped to categories."
            canExport={!!user && can(user.roleKey, exportModule, 'export')}
            exportName={`valuation-cat-${method}`}
            toExport={(r) => ({ Category: r.name, Value: r.value })}
            columns={[
              { accessorKey: 'name', header: 'Category' },
              { accessorKey: 'value', header: 'Value', cell: ({ row }) => <Money value={row.original.value} /> },
            ]}
          />
        </div>
      </div>

      <div className="sf-stack-tight">
        <SectionHeading
          title="By product"
          hint={`Adjustment value Δ ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(adjImpact)}`}
        />
        {!active.lines.length ? (
          <Panel large>
            <EmptyState title="No valued lines" body="No on-hand stock in the current warehouse scope." />
          </Panel>
        ) : (
          <DataTable
            data={active.lines.map((l) => ({
              key: l.key,
              sku: l.sku,
              name: l.name,
              warehouseName: l.warehouseName,
              onHand: l.onHand,
              unitCost: l.unitCost,
              value: l.value,
              method: l.method,
            }))}
            getRowId={(r) => r.key}
            searchPlaceholder="Search SKU or warehouse"
            emptyTitle="No valued lines"
            emptyBody="No on-hand stock in the current warehouse scope."
            canExport={!!user && can(user.roleKey, exportModule, 'export')}
            exportName={`valuation-${method}`}
            toExport={(r) => ({
              SKU: r.sku,
              Name: r.name,
              Warehouse: r.warehouseName,
              OnHand: r.onHand,
              UnitCost: r.unitCost,
              Value: r.value,
              Method: r.method,
            })}
            columns={[
              { accessorKey: 'sku', header: 'SKU', cell: ({ row }) => <span className="mono text-xs">{row.original.sku}</span> },
              { accessorKey: 'name', header: 'Product' },
              { accessorKey: 'warehouseName', header: 'Warehouse' },
              { accessorKey: 'onHand', header: 'On hand', cell: ({ row }) => formatQty(row.original.onHand) },
              { accessorKey: 'unitCost', header: 'Unit cost', cell: ({ row }) => <Money value={row.original.unitCost} /> },
              { accessorKey: 'value', header: 'Value', cell: ({ row }) => <Money value={row.original.value} /> },
            ]}
          />
        )}
      </div>
    </div>
  )
}

export function CostHistoryPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const [typeFilter, setTypeFilter] = useState('all')
  const allRows = useMemo(() => costHistoryRows(data, 200), [data])
  const rows = useMemo(
    () => allRows.filter((r) => typeFilter === 'all' || r.movementType === typeFilter),
    [allRows, typeFilter],
  )

  const kpis = useMemo(() => {
    const value = allRows.reduce((s, r) => s + r.value, 0)
    const receipts = allRows.filter((r) => r.movementType === 'PURCHASE_RECEIPT').length
    const opening = allRows.filter((r) => r.movementType === 'OPENING_BALANCE').length
    const adj = allRows.filter((r) => r.movementType === 'ADJUSTMENT').length
    const avgCost = allRows.length ? round2(allRows.reduce((s, r) => s + r.unitCost, 0) / allRows.length) : 0
    return { count: allRows.length, value, receipts, opening, adj, avgCost }
  }, [allRows])

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Ledger & GST"
        title="Purchase & cost history"
        description="Receipts, opening balances, and adjustments with unit cost from the ledger."
        actions={
          <Button asChild variant="outline">
            <Link to="/app/finance/valuation">Valuation</Link>
          </Button>
        }
      />
      <FinanceNav active="cost" />
      <SimulationBanner />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Cost events" value={String(kpis.count)} />
        <Kpi label="Event value" value={<Money value={kpis.value} />} tone="good" />
        <Kpi label="Avg unit cost" value={<Money value={kpis.avgCost} />} />
        <Kpi label="Receipts" value={String(kpis.receipts)} />
        <Kpi label="Opening" value={String(kpis.opening)} />
        <Kpi label="Adjustments" value={String(kpis.adj)} tone={kpis.adj ? 'warn' : 'good'} />
      </div>
      {!allRows.length ? (
        <Panel large>
          <EmptyState title="No cost history" body="Purchase receipts, opening balances, and costed adjustments will appear here." />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search SKU or note"
          emptyTitle="No rows match"
          emptyBody="Try another movement type filter."
          canExport={!!user && can(user.roleKey, 'finance', 'export')}
          exportName="cost-history"
          toExport={(r) => ({
            When: r.at,
            SKU: r.sku,
            Name: r.name,
            Type: r.movementType,
            Qty: r.qty,
            UnitCost: r.unitCost,
            Value: r.value,
            Note: r.note,
          })}
          columns={[
            { accessorKey: 'at', header: 'When', cell: ({ row }) => formatDateTime(row.original.at) },
            {
              accessorKey: 'sku',
              header: 'SKU',
              cell: ({ row }) => (
                <div className="min-w-0">
                  <p className="mono text-xs font-medium">{row.original.sku}</p>
                  <p className="truncate text-xs text-muted-foreground">{row.original.name}</p>
                </div>
              ),
            },
            { accessorKey: 'movementType', header: 'Type', cell: ({ row }) => <StatusBadge status={row.original.movementType.toLowerCase()} /> },
            { accessorKey: 'qty', header: 'Qty', cell: ({ row }) => formatQty(row.original.qty) },
            { accessorKey: 'unitCost', header: 'Unit cost', cell: ({ row }) => <Money value={row.original.unitCost} /> },
            { accessorKey: 'value', header: 'Value', cell: ({ row }) => <Money value={row.original.value} /> },
            { accessorKey: 'note', header: 'Note' },
          ]}
          toolbar={
            <SelectInput className="w-auto min-w-[10rem]" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter type">
              <option value="all">All types</option>
              <option value="PURCHASE_RECEIPT">Purchase receipt</option>
              <option value="OPENING_BALANCE">Opening balance</option>
              <option value="ADJUSTMENT">Adjustment</option>
            </SelectInput>
          }
        />
      )}
    </div>
  )
}

export {
  WarehousesPage,
  WarehouseCreatePage,
  WarehouseDetailPage,
  WarehouseEditPage,
  LocationsPage,
} from '@/modules/warehouses/WarehousePages'
