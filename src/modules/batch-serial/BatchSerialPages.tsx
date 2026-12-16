import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState, Kpi, PageHeader, Panel, SectionHeading, StatusBadge } from '@/components/common/chrome'
import { PageSkeleton } from '@/components/common/skeletons'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { cn } from '@/lib/cn'
import { formatDate, formatDateTime } from '@/lib/dates'
import { formatQty } from '@/lib/money'
import { run } from '@/lib/run'
import { createBatch, createSerial, recallBatch, recallSerial } from '@/lib/services/operations'
import type { Batch, Serial } from '@/types'
import { useDomainStore } from '@/stores/domainStore'

const DAY = 86400000
const EXPIRY_WINDOW_DAYS = 30

function daysUntil(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / DAY)
}

function nameOf(rows: { id: string; name?: string; code?: string }[], id: string) {
  const row = rows.find((r) => r.id === id)
  return row?.name ?? row?.code ?? id
}

const trackingNav = [
  { id: 'batches', label: 'Batches', to: '/app/batches' },
  { id: 'serials', label: 'Serials', to: '/app/serials' },
] as const

function TrackingNav({ active }: { active: (typeof trackingNav)[number]['id'] }) {
  return (
    <nav aria-label="Tracking sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {trackingNav.map((item) => {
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

export function BatchesPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const [createOpen, setCreateOpen] = useState(false)
  const [selected, setSelected] = useState<Batch | null>(null)
  const [recallTarget, setRecallTarget] = useState<Batch | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [expiryFilter, setExpiryFilter] = useState('all')

  const trackable = useMemo(
    () => data.products.filter((p) => !p.deletedAt && (p.tracking === 'batch' || p.tracking === 'batch_serial')),
    [data.products],
  )

  const kpis = useMemo(() => {
    const released = data.batches.filter((b) => b.status === 'released').length
    const expired = data.batches.filter((b) => b.status === 'expired' || daysUntil(b.expiresOn) < 0).length
    const soon = data.batches.filter((b) => {
      const d = daysUntil(b.expiresOn)
      return b.status === 'released' && d >= 0 && d <= EXPIRY_WINDOW_DAYS
    }).length
    const recalled = data.batches.filter((b) => b.status === 'recalled').length
    const qty = data.batches.reduce((s, b) => s + b.qty, 0)
    return { released, expired, soon, recalled, total: data.batches.length, qty }
  }, [data.batches])

  const rows = useMemo(
    () =>
      data.batches.filter((b) => {
        if (statusFilter !== 'all' && b.status !== statusFilter) return false
        const d = daysUntil(b.expiresOn)
        if (expiryFilter === 'soon' && !(b.status === 'released' && d >= 0 && d <= EXPIRY_WINDOW_DAYS)) return false
        if (expiryFilter === 'expired' && !(d < 0 || b.status === 'expired')) return false
        return true
      }),
    [data.batches, statusFilter, expiryFilter],
  )

  const columns = useMemo<ColumnDef<Batch>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Lot',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.code}</span>,
      },
      {
        id: 'sku',
        header: 'SKU',
        accessorFn: (b) => data.products.find((p) => p.id === b.productId)?.sku ?? '',
        cell: ({ row }) => {
          const p = data.products.find((x) => x.id === row.original.productId)
          return (
            <div className="min-w-0">
              <p className="mono text-xs font-medium">{p?.sku}</p>
              <p className="truncate text-xs text-muted-foreground">{p?.name}</p>
            </div>
          )
        },
      },
      {
        accessorKey: 'qty',
        header: 'Qty',
        cell: ({ row }) => <span className="tabular">{formatQty(row.original.qty)}</span>,
      },
      {
        id: 'warehouse',
        header: 'Warehouse',
        accessorFn: (b) => nameOf(data.warehouses, b.warehouseId),
      },
      {
        accessorKey: 'manufacturedOn',
        header: 'Mfg',
        cell: ({ row }) => formatDate(row.original.manufacturedOn),
      },
      {
        accessorKey: 'expiresOn',
        header: 'Expires',
        cell: ({ row }) => {
          const d = daysUntil(row.original.expiresOn)
          const tone = d < 0 ? 'text-danger' : d <= EXPIRY_WINDOW_DAYS ? 'text-warning' : ''
          return (
            <div>
              <p className={cn('font-medium', tone)}>{formatDate(row.original.expiresOn)}</p>
              <p className="text-xs text-muted-foreground">{d < 0 ? `${Math.abs(d)}d overdue` : `${d}d left`}</p>
            </div>
          )
        },
      },
      {
        accessorKey: 'supplierBatchRef',
        header: 'Supplier ref',
        cell: ({ row }) => <span className="mono text-xs">{row.original.supplierBatchRef || '—'}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
    ],
    [data.products, data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Traceability"
        title="Batches"
        description="Lots for batch-tracked SKUs — expiry alerts, recall, and movement traceability."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/app/serials">Serials</Link>
            </Button>
            {user && can(user.roleKey, 'batch_serial', 'create') ? <Button onClick={() => setCreateOpen(true)}>New batch</Button> : null}
          </div>
        }
      />
      <TrackingNav active="batches" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Lots" value={String(kpis.total)} hint={`${formatQty(kpis.qty)} units`} />
        <Kpi label="Released" value={String(kpis.released)} tone="good" />
        <Kpi label={`Expiring ≤${EXPIRY_WINDOW_DAYS}d`} value={String(kpis.soon)} hint="Watch shelf life" tone={kpis.soon ? 'warn' : 'good'} />
        <Kpi label="Expired" value={String(kpis.expired)} tone={kpis.expired ? 'bad' : 'good'} />
        <Kpi label="Recalled" value={String(kpis.recalled)} tone={kpis.recalled ? 'bad' : 'good'} />
        <Kpi label="Tracked SKUs" value={String(trackable.length)} hint="Batch / batch+serial" />
      </div>
      {trackable.length === 0 ? (
        <Panel large>
          <EmptyState title="No batch-tracked products" body="Flag a SKU as batch or batch+serial in the catalog first." action={<Button asChild variant="outline"><Link to="/app/products">Open catalog</Link></Button>} />
        </Panel>
      ) : !data.batches.length ? (
        <Panel large>
          <EmptyState
            title="No lots yet"
            body="Register a batch with manufacturing and expiry dates to start shelf-life tracking."
            action={user && can(user.roleKey, 'batch_serial', 'create') ? <Button onClick={() => setCreateOpen(true)}>New batch</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search lot, SKU, supplier ref"
          emptyTitle="No lots match"
          emptyBody="Try another status or expiry filter."
          canExport={!!user && can(user.roleKey, 'batch_serial', 'export')}
          exportName="batches"
          toExport={(b) => ({
            Lot: b.code,
            Product: data.products.find((p) => p.id === b.productId)?.sku ?? '',
            Qty: b.qty,
            Expires: b.expiresOn,
            Status: b.status,
            SupplierRef: b.supplierBatchRef,
          })}
          columns={columns}
          onRowClick={(b) => setSelected(b)}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="released">Released</option>
                <option value="expired">Expired</option>
                <option value="recalled">Recalled</option>
                <option value="consumed">Consumed</option>
              </SelectInput>
              <SelectInput className="w-auto min-w-[9rem]" value={expiryFilter} onChange={(e) => setExpiryFilter(e.target.value)} aria-label="Filter expiry">
                <option value="all">All expiry</option>
                <option value="soon">Expiring soon</option>
                <option value="expired">Expired</option>
              </SelectInput>
            </>
          }
        />
      )}

      <BatchCreateModal open={createOpen} onOpenChange={setCreateOpen} />
      <BatchDetailDrawer
        batch={selected}
        open={!!selected}
        onOpenChange={(o) => !o && setSelected(null)}
        onRecall={() => {
          setRecallTarget(selected)
          setSelected(null)
        }}
      />
      <ConfirmDialog
        open={!!recallTarget}
        onOpenChange={(o) => !o && setRecallTarget(null)}
        title="Start recall"
        description={
          recallTarget
            ? `Mark lot ${recallTarget.code} as recalled. Linked in-stock serials for the same SKU are flagged recalled.`
            : ''
        }
        confirmLabel="Recall"
        destructive
        onConfirm={() => {
          if (!recallTarget) return
          run(() => recallBatch(recallTarget.id, 'Quality / safety recall'), 'Recalled')
          setRecallTarget(null)
        }}
      />
    </div>
  )
}

function BatchCreateModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const data = useDomainStore((s) => s.data)
  const products = data.products.filter((p) => !p.deletedAt && (p.tracking === 'batch' || p.tracking === 'batch_serial'))
  const [productId, setProductId] = useState(products[0]?.id ?? '')
  const [code, setCode] = useState('')
  const [qty, setQty] = useState(10)
  const [mfg, setMfg] = useState(() => new Date().toISOString().slice(0, 10))
  const [exp, setExp] = useState(() => new Date(Date.now() + 180 * DAY).toISOString().slice(0, 10))
  const [warehouseId, setWarehouseId] = useState(data.warehouses[0]?.id ?? '')
  const [locationId, setLocationId] = useState('')
  const [supplierBatchRef, setSupplierBatchRef] = useState('')

  const locations = data.locations.filter((l) => l.warehouseId === warehouseId)

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Register batch" description="Qty, manufacturing / expiry, supplier lot ref, and putaway location.">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const ok = run(
            () =>
              createBatch({
                productId,
                code,
                qty: Number(qty),
                manufacturedOn: new Date(mfg).toISOString(),
                expiresOn: new Date(exp).toISOString(),
                warehouseId,
                locationId: locationId || null,
                supplierBatchRef,
              }),
            'Batch created',
          )
          if (ok) {
            setCode('')
            setSupplierBatchRef('')
            onOpenChange(false)
          }
        }}
      >
        <Field label="Product">
          <SelectInput value={productId} onChange={(e) => setProductId(e.target.value)}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} · {p.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Lot code">
          <TextInput value={code} onChange={(e) => setCode(e.target.value)} placeholder="LOT-…" required />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Qty">
            <TextInput type="number" min={0.01} step="any" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          </Field>
          <Field label="Supplier batch ref">
            <TextInput value={supplierBatchRef} onChange={(e) => setSupplierBatchRef(e.target.value)} placeholder="Optional" />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Manufactured">
            <TextInput type="date" value={mfg} onChange={(e) => setMfg(e.target.value)} />
          </Field>
          <Field label="Expires">
            <TextInput type="date" value={exp} onChange={(e) => setExp(e.target.value)} />
          </Field>
        </div>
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
                {w.code} · {w.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Location">
          <SelectInput value={locationId} onChange={(e) => setLocationId(e.target.value)}>
            <option value="">Default pick bin</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">Create</Button>
        </div>
      </form>
    </Modal>
  )
}

function BatchDetailDrawer({
  batch,
  open,
  onOpenChange,
  onRecall,
}: {
  batch: Batch | null
  open: boolean
  onOpenChange: (o: boolean) => void
  onRecall: () => void
}) {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const product = batch ? data.products.find((p) => p.id === batch.productId) : null
  const movements = useMemo(() => {
    if (!batch) return []
    return data.ledger
      .filter((l) => l.productId === batch.productId && (l.batchId === batch.id || l.batchId == null))
      .filter((l) => l.warehouseId === batch.warehouseId)
      .slice(0, 40)
  }, [batch, data.ledger])

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={batch ? batch.code : 'Batch'}
      description={product ? `${product.sku} · ${product.name}` : undefined}
    >
      {batch ? (
        <div className="sf-stack">
          <div className="grid gap-3 sm:grid-cols-2">
            <Kpi label="Status" value={<StatusBadge status={batch.status} />} />
            <Kpi label="Qty" value={formatQty(batch.qty)} />
          </div>
          <Panel>
            <SectionHeading title="Lot profile" />
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Warehouse</dt>
                <dd className="mt-1">{nameOf(data.warehouses, batch.warehouseId)}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Location</dt>
                <dd className="mono mt-1 text-xs">
                  {batch.locationId ? data.locations.find((l) => l.id === batch.locationId)?.code ?? '—' : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Mfg / Expiry</dt>
                <dd className="mt-1">
                  {formatDate(batch.manufacturedOn)} → {formatDate(batch.expiresOn)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Supplier ref</dt>
                <dd className="mono mt-1 text-xs">{batch.supplierBatchRef || '—'}</dd>
              </div>
            </dl>
          </Panel>
          <Panel padded={false} className="overflow-hidden">
            <div className="sf-surface-pad border-b border-border/80">
              <SectionHeading title="Traceability · movements" hint="Ledger rows for this warehouse / SKU." />
            </div>
            {movements.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">No ledger rows for this warehouse / SKU yet.</p>
            ) : (
              <ul className="max-h-56 divide-y divide-border/80 overflow-auto">
                {movements.map((m) => (
                  <li key={m.id} className="flex justify-between gap-2 px-4 py-2.5 text-sm">
                    <div>
                      <p className="font-medium">{m.movementType.replaceAll('_', ' ')}</p>
                      <p className="text-xs text-muted-foreground">{m.note || m.referenceId}</p>
                    </div>
                    <div className="text-right">
                      <p className="tabular">{formatQty(m.qty)}</p>
                      <p className="text-xs text-muted-foreground">{formatDateTime(m.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <div className="flex justify-end gap-2">
            {user && can(user.roleKey, 'batch_serial', 'edit') && batch.status !== 'recalled' && batch.status !== 'consumed' ? (
              <Button variant="danger" onClick={onRecall}>
                Start recall
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}

export function SerialsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const [createOpen, setCreateOpen] = useState(false)
  const [selected, setSelected] = useState<Serial | null>(null)
  const [recallTarget, setRecallTarget] = useState<Serial | null>(null)
  const [statusFilter, setStatusFilter] = useState('all')

  const trackable = useMemo(
    () => data.products.filter((p) => !p.deletedAt && (p.tracking === 'serial' || p.tracking === 'batch_serial')),
    [data.products],
  )

  const kpis = useMemo(() => {
    const inStock = data.serials.filter((s) => s.status === 'in_stock').length
    const shipped = data.serials.filter((s) => s.status === 'shipped').length
    const recalled = data.serials.filter((s) => s.status === 'recalled').length
    const events = data.serials.reduce((s, row) => s + row.history.length, 0)
    return { inStock, shipped, recalled, total: data.serials.length, events }
  }, [data.serials])

  const rows = useMemo(
    () => data.serials.filter((s) => statusFilter === 'all' || s.status === statusFilter),
    [data.serials, statusFilter],
  )

  const columns = useMemo<ColumnDef<Serial>[]>(
    () => [
      {
        accessorKey: 'serial',
        header: 'Serial',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.serial}</span>,
      },
      {
        id: 'sku',
        header: 'SKU',
        accessorFn: (s) => data.products.find((p) => p.id === s.productId)?.sku ?? '',
        cell: ({ row }) => {
          const p = data.products.find((x) => x.id === row.original.productId)
          return (
            <div className="min-w-0">
              <p className="mono text-xs font-medium">{p?.sku}</p>
              <p className="truncate text-xs text-muted-foreground">{p?.name}</p>
            </div>
          )
        },
      },
      {
        id: 'warehouse',
        header: 'Warehouse',
        accessorFn: (s) => nameOf(data.warehouses, s.warehouseId),
      },
      {
        id: 'history',
        header: 'Events',
        accessorFn: (s) => s.history.length,
        cell: ({ row }) => <span className="tabular">{row.original.history.length}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
    ],
    [data.products, data.warehouses],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Traceability"
        title="Serial numbers"
        description="Unique unit IDs with history, recall, and where-used timeline."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/app/batches">Batches</Link>
            </Button>
            {user && can(user.roleKey, 'batch_serial', 'create') ? <Button onClick={() => setCreateOpen(true)}>Register serial</Button> : null}
          </div>
        }
      />
      <TrackingNav active="serials" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Serials" value={String(kpis.total)} hint={`${kpis.events} history events`} />
        <Kpi label="In stock" value={String(kpis.inStock)} tone="good" />
        <Kpi label="Shipped" value={String(kpis.shipped)} />
        <Kpi label="Recalled" value={String(kpis.recalled)} tone={kpis.recalled ? 'bad' : 'good'} />
        <Kpi label="Tracked SKUs" value={String(trackable.length)} hint="Serial / batch+serial" />
      </div>
      {trackable.length === 0 ? (
        <Panel large>
          <EmptyState title="No serial-tracked products" body="Flag a SKU as serial or batch+serial in the catalog first." action={<Button asChild variant="outline"><Link to="/app/products">Open catalog</Link></Button>} />
        </Panel>
      ) : !data.serials.length ? (
        <Panel large>
          <EmptyState
            title="No serials yet"
            body="Register unique unit IDs to start where-used and recall timelines."
            action={user && can(user.roleKey, 'batch_serial', 'create') ? <Button onClick={() => setCreateOpen(true)}>Register serial</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search serial or SKU"
          emptyTitle="No serials match"
          emptyBody="Try another status filter."
          canExport={!!user && can(user.roleKey, 'batch_serial', 'export')}
          exportName="serials"
          toExport={(s) => ({
            Serial: s.serial,
            Product: data.products.find((p) => p.id === s.productId)?.sku ?? '',
            Warehouse: nameOf(data.warehouses, s.warehouseId),
            Status: s.status,
            Events: s.history.length,
          })}
          columns={columns}
          onRowClick={(s) => setSelected(s)}
          toolbar={
            <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
              <option value="all">All statuses</option>
              <option value="in_stock">In stock</option>
              <option value="shipped">Shipped</option>
              <option value="recalled">Recalled</option>
            </SelectInput>
          }
        />
      )}

      <SerialCreateModal open={createOpen} onOpenChange={setCreateOpen} />
      <SerialDetailDrawer
        serial={selected}
        open={!!selected}
        onOpenChange={(o) => !o && setSelected(null)}
        onRecall={() => {
          setRecallTarget(selected)
          setSelected(null)
        }}
      />
      <ConfirmDialog
        open={!!recallTarget}
        onOpenChange={(o) => !o && setRecallTarget(null)}
        title="Start serial recall"
        description={recallTarget ? `Flag ${recallTarget.serial} as recalled and append history.` : ''}
        confirmLabel="Recall"
        destructive
        onConfirm={() => {
          if (!recallTarget) return
          run(() => recallSerial(recallTarget.id, 'Unit recall'), 'Recalled')
          setRecallTarget(null)
        }}
      />
    </div>
  )
}

function SerialCreateModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const data = useDomainStore((s) => s.data)
  const products = data.products.filter((p) => !p.deletedAt && (p.tracking === 'serial' || p.tracking === 'batch_serial'))
  const [productId, setProductId] = useState(products[0]?.id ?? '')
  const [serial, setSerial] = useState('')
  const [warehouseId, setWarehouseId] = useState(data.warehouses[0]?.id ?? '')

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Register serial" description="Serial must be unique across the company.">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const ok = run(() => createSerial({ productId, serial, warehouseId }), 'Serial registered')
          if (ok) {
            setSerial('')
            onOpenChange(false)
          }
        }}
      >
        <Field label="Product">
          <SelectInput value={productId} onChange={(e) => setProductId(e.target.value)}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} · {p.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Serial">
          <TextInput value={serial} onChange={(e) => setSerial(e.target.value)} placeholder="SN…" required className="mono" />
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
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">Register</Button>
        </div>
      </form>
    </Modal>
  )
}

function SerialDetailDrawer({
  serial,
  open,
  onOpenChange,
  onRecall,
}: {
  serial: Serial | null
  open: boolean
  onOpenChange: (o: boolean) => void
  onRecall: () => void
}) {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const product = serial ? data.products.find((p) => p.id === serial.productId) : null

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={serial ? serial.serial : 'Serial'}
      description={product ? `${product.sku} · ${product.name}` : undefined}
    >
      {serial ? (
        <div className="sf-stack">
          <div className="grid gap-3 sm:grid-cols-2">
            <Kpi label="Status" value={<StatusBadge status={serial.status} />} />
            <Kpi label="Events" value={String(serial.history.length)} />
          </div>
          <Panel>
            <SectionHeading title="Unit profile" />
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Warehouse</dt>
                <dd className="mt-1">{nameOf(data.warehouses, serial.warehouseId)}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">SKU</dt>
                <dd className="mono mt-1 text-xs">{product ? `${product.sku} · ${product.name}` : '—'}</dd>
              </div>
            </dl>
          </Panel>
          <Panel padded={false} className="overflow-hidden">
            <div className="sf-surface-pad border-b border-border/80">
              <SectionHeading title="Serial history" hint="Where-used and recall timeline." />
            </div>
            {serial.history.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">No history yet.</p>
            ) : (
              <ul className="max-h-64 divide-y divide-border/80 overflow-auto">
                {serial.history.map((h) => (
                  <li key={h.id} className="px-4 py-2.5 text-sm">
                    <p className="font-medium">{h.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {h.referenceType} · {h.referenceId} · {formatDateTime(h.at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <div className="flex justify-end gap-2">
            {user && can(user.roleKey, 'batch_serial', 'edit') && serial.status !== 'recalled' ? (
              <Button variant="danger" onClick={onRecall}>
                Start recall
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
