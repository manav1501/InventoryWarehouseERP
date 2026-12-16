import { zodResolver } from '@hookform/resolvers/zod'
import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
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
import { PermissionGate } from '@/components/common/PermissionGate'
import { PageSkeleton } from '@/components/common/skeletons'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/primitives'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/dates'
import { formatQty } from '@/lib/money'
import { run } from '@/lib/run'
import { nameOf } from '@/lib/selectors'
import {
  createLocation,
  createWarehouse,
  createZone,
  moveLocationStock,
  setWarehouseStatus,
  updateLocation,
  updateWarehouse,
} from '@/lib/services/operations'
import {
  locationOnHand,
  locationUtilization,
  utilizationTone,
  warehouseAvailable,
  warehouseOnHand,
  warehouseUtilization,
  warehouseValue,
  zoneUtilization,
} from '@/lib/warehouse/metrics'
import { useDomainStore } from '@/stores/domainStore'
import type { Location, Warehouse, WarehouseType } from '@/types'

const warehouseSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2),
  type: z.enum(['main', 'regional', 'fulfillment', 'bonded', 'spare']),
  address1: z.string().min(2),
  city: z.string().min(2),
  state: z.string().min(2),
  stateCode: z.string().min(2).max(3),
  pin: z.string().min(6),
  phone: z.string().min(8),
  gstin: z.string().min(10),
  capacityUnits: z.coerce.number().positive(),
  managerUserId: z.string().optional(),
  isDefault: z.boolean(),
  status: z.enum(['active', 'inactive']),
})

type WarehouseForm = z.infer<typeof warehouseSchema>

const warehouseNav = [
  { id: 'sites', label: 'Sites', to: '/app/warehouses' },
  { id: 'locations', label: 'Locations', to: '/app/locations' },
] as const

function WarehouseNav({ active }: { active: (typeof warehouseNav)[number]['id'] }) {
  return (
    <nav aria-label="Warehouse sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {warehouseNav.map((item) => {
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

function UtilizationBadge({ pct }: { pct: number }) {
  const tone = utilizationTone(pct)
  return (
    <span
      className={cn(
        'inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold tabular',
        tone === 'good' && 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        tone === 'warn' && 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
        tone === 'bad' && 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
      )}
    >
      {pct.toFixed(1)}%
    </span>
  )
}

function detailTabClass(active: boolean) {
  return cn(
    'rounded-[10px] px-3.5 py-2 text-sm font-medium capitalize transition',
    active
      ? 'bg-secondary/12 text-secondary shadow-[var(--sf-shadow-sm)]'
      : 'text-secondary-text hover:bg-muted/70 hover:text-foreground',
  )
}

export function WarehousesPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [status, setStatus] = useState('all')
  const [type, setType] = useState('all')

  const sites = useMemo(() => data.warehouses.filter((w) => !w.deletedAt), [data.warehouses])

  const stats = useMemo(() => {
    const active = sites.filter((w) => w.status === 'active')
    const inactive = sites.length - active.length
    const hot = active.filter((w) => warehouseUtilization(w, data.balances) >= 85).length
    const avgUtil =
      active.length === 0
        ? 0
        : active.reduce((sum, w) => sum + warehouseUtilization(w, data.balances), 0) / active.length
    const onHandValue = sites.reduce((sum, w) => sum + warehouseValue(data.balances, w.id), 0)
    const onHandUnits = sites.reduce((sum, w) => sum + warehouseOnHand(data.balances, w.id), 0)
    const bins = data.locations.filter((l) => sites.some((w) => w.id === l.warehouseId)).length
    return { total: sites.length, active: active.length, inactive, hot, avgUtil, onHandValue, onHandUnits, bins }
  }, [sites, data.balances, data.locations])

  const rows = useMemo(
    () => sites.filter((w) => (status === 'all' || w.status === status) && (type === 'all' || w.type === type)),
    [sites, status, type],
  )

  const columns = useMemo<ColumnDef<Warehouse, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.code}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Site',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{row.original.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.original.city}, {row.original.state}
              {row.original.isDefault ? ' · Default' : ''}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ row }) => (
          <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold capitalize text-secondary-text">
            {row.original.type}
          </span>
        ),
      },
      {
        id: 'util',
        header: 'Utilization',
        accessorFn: (w) => warehouseUtilization(w, data.balances),
        cell: ({ row }) => (
          <div className="space-y-1">
            <UtilizationBadge pct={warehouseUtilization(row.original, data.balances)} />
            <p className="text-[11px] text-muted-foreground">
              {formatQty(warehouseOnHand(data.balances, row.original.id))} / {formatQty(row.original.capacityUnits)}
            </p>
          </div>
        ),
      },
      {
        id: 'onHand',
        header: 'On hand',
        accessorFn: (w) => warehouseOnHand(data.balances, w.id),
        cell: ({ row }) => formatQty(warehouseOnHand(data.balances, row.original.id)),
      },
      {
        id: 'value',
        header: 'Stock value',
        accessorFn: (w) => warehouseValue(data.balances, w.id),
        cell: ({ row }) => <Money value={warehouseValue(data.balances, row.original.id)} />,
      },
      {
        id: 'bins',
        header: 'Bins',
        accessorFn: (w) => data.locations.filter((l) => l.warehouseId === w.id).length,
        cell: ({ row }) => data.locations.filter((l) => l.warehouseId === row.original.id).length,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [data.balances, data.locations],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Warehouses"
        title="Sites"
        description="Capacity, utilization, and live stock value across every operating site."
        actions={
          <PermissionGate module="warehouses" verb="create">
            <Button onClick={() => navigate('/app/warehouses/new')}>New site</Button>
          </PermissionGate>
        }
      />

      <WarehouseNav active="sites" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Sites" value={String(stats.total)} hint={`${stats.active} active · ${stats.inactive} inactive`} />
        <Kpi label="Avg utilization" value={`${stats.avgUtil.toFixed(1)}%`} hint="Active sites only" tone={stats.avgUtil >= 85 ? 'warn' : 'good'} />
        <Kpi label="Pressure ≥85%" value={String(stats.hot)} hint="Sites near capacity" tone={stats.hot ? 'warn' : 'good'} />
        <Kpi label="On-hand units" value={formatQty(stats.onHandUnits)} hint="All sites" />
        <Kpi label="Stock value" value={<Money value={stats.onHandValue} />} hint="Book value of on-hand" />
        <Kpi label="Bins" value={String(stats.bins)} hint="Active location masters" />
      </div>

      {!sites.length ? (
        <Panel large>
          <EmptyState
            title="No sites yet"
            body="Open your first warehouse site to start zoning bins and tracking utilization."
            action={
              user && can(user.roleKey, 'warehouses', 'create') ? (
                <Button onClick={() => navigate('/app/warehouses/new')}>New site</Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search code, name, city"
          emptyTitle="No sites match"
          emptyBody="Try another status or site type filter."
          onRowClick={(r) => navigate(`/app/warehouses/${r.id}`)}
          canExport={!!user && can(user.roleKey, 'warehouses', 'export')}
          exportName="warehouse-sites"
          toExport={(w) => ({
            Code: w.code,
            Name: w.name,
            Type: w.type,
            City: w.city,
            Utilization: warehouseUtilization(w, data.balances),
            OnHand: warehouseOnHand(data.balances, w.id),
            Value: Math.round(warehouseValue(data.balances, w.id)),
            Status: w.status,
          })}
          selectable={!!user && can(user.roleKey, 'warehouses', 'edit')}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[8rem]" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </SelectInput>
              <SelectInput className="w-auto min-w-[8rem]" value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter type">
                <option value="all">All types</option>
                {(['main', 'regional', 'fulfillment', 'bonded', 'spare'] as WarehouseType[]).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </SelectInput>
            </>
          }
          bulkActions={(ids) =>
            user && can(user.roleKey, 'warehouses', 'edit') ? (
              <>
                <Button size="sm" variant="outline" onClick={() => run(() => ids.forEach((id) => setWarehouseStatus(id, 'active')), 'Activated')}>
                  Activate
                </Button>
                <Button size="sm" variant="outline" onClick={() => run(() => ids.forEach((id) => setWarehouseStatus(id, 'inactive')), 'Deactivated')}>
                  Deactivate
                </Button>
              </>
            ) : null
          }
        />
      )}
    </div>
  )
}

function WarehouseFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { warehouseId } = useParams()
  const navigate = useNavigate()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const existing = data.warehouses.find((w) => w.id === warehouseId)
  const managers = data.users.filter((u) => !u.deletedAt && u.status === 'active')
  const form = useForm<WarehouseForm>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: existing
      ? {
          name: existing.name,
          code: existing.code,
          type: existing.type,
          address1: existing.address1,
          city: existing.city,
          state: existing.state,
          stateCode: existing.stateCode,
          pin: existing.pin,
          phone: existing.phone,
          gstin: existing.gstin,
          capacityUnits: existing.capacityUnits,
          managerUserId: existing.managerUserId ?? '',
          isDefault: existing.isDefault,
          status: existing.status,
        }
      : {
          name: '',
          code: '',
          type: 'regional',
          address1: '',
          city: 'Mumbai',
          state: 'Maharashtra',
          stateCode: 'MH',
          pin: '400001',
          phone: data.company.phone,
          gstin: data.company.gstin,
          capacityUnits: 5000,
          managerUserId: '',
          isDefault: false,
          status: 'active',
        },
  })

  if (!hydrated) return <PageSkeleton variant="form" />
  if (mode === 'edit' && !existing) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/warehouses">Sites</BackLink>
        <Panel large>
          <EmptyState title="Site not found" body="This warehouse may have been removed or the link is stale." action={<Button onClick={() => navigate('/app/warehouses')}>Back to sites</Button>} />
        </Panel>
      </div>
    )
  }

  return (
    <div className="sf-stack w-full max-w-3xl">
      <BackLink to={mode === 'edit' && existing ? `/app/warehouses/${existing.id}` : '/app/warehouses'}>
        {mode === 'edit' ? existing?.name ?? 'Site' : 'Sites'}
      </BackLink>
      <PageHeader
        eyebrow="Warehouses"
        title={mode === 'create' ? 'New site' : `Edit ${existing?.code}`}
        description={mode === 'create' ? 'Register capacity, GSTIN, and operating address for a new warehouse site.' : 'Update site profile, capacity, and default routing.'}
      />
      <Panel large>
        <SectionHeading title="Site profile" hint="Codes stay unique across the workspace." />
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={form.handleSubmit((values) => {
            const payload = {
              ...values,
              managerUserId: values.managerUserId || null,
            }
            if (mode === 'create') {
              let id = ''
              const ok = run(() => {
                id = createWarehouse(payload)
              }, 'Site opened')
              if (ok) navigate(`/app/warehouses/${id}`)
            } else if (existing) {
              const ok = run(() => updateWarehouse(existing.id, payload), 'Site saved')
              if (ok) navigate(`/app/warehouses/${existing.id}`)
            }
          })}
        >
          <Field label="Name" error={form.formState.errors.name?.message}>
            <TextInput {...form.register('name')} />
          </Field>
          <Field label="Code" error={form.formState.errors.code?.message}>
            <TextInput className="mono" {...form.register('code')} />
          </Field>
          <Field label="Type">
            <SelectInput {...form.register('type')}>
              {(['main', 'regional', 'fulfillment', 'bonded', 'spare'] as WarehouseType[]).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Capacity (units)">
            <TextInput type="number" {...form.register('capacityUnits')} />
          </Field>
          <Field label="Manager">
            <SelectInput {...form.register('managerUserId')}>
              <option value="">Unassigned</option>
              {managers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} · {u.roleName}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Status">
            <SelectInput {...form.register('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </SelectInput>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Address">
              <TextInput {...form.register('address1')} />
            </Field>
          </div>
          <Field label="City">
            <TextInput {...form.register('city')} />
          </Field>
          <Field label="State">
            <TextInput {...form.register('state')} />
          </Field>
          <Field label="State code">
            <TextInput {...form.register('stateCode')} />
          </Field>
          <Field label="PIN">
            <TextInput {...form.register('pin')} />
          </Field>
          <Field label="Phone">
            <TextInput {...form.register('phone')} />
          </Field>
          <Field label="GSTIN">
            <TextInput className="mono" {...form.register('gstin')} />
          </Field>
          <label className="flex items-center gap-2 self-end text-sm sm:col-span-2">
            <Checkbox checked={form.watch('isDefault')} onCheckedChange={(v) => form.setValue('isDefault', v)} />
            Default warehouse for the workspace
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button type="submit">{mode === 'create' ? 'Create site' : 'Save changes'}</Button>
            <Button type="button" variant="outline" onClick={() => navigate(mode === 'edit' && existing ? `/app/warehouses/${existing.id}` : '/app/warehouses')}>
              Cancel
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  )
}

export function WarehouseCreatePage() {
  return <WarehouseFormPage mode="create" />
}
export function WarehouseEditPage() {
  return <WarehouseFormPage mode="edit" />
}

export function WarehouseDetailPage() {
  const { warehouseId } = useParams()
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const navigate = useNavigate()
  const wh = data.warehouses.find((w) => w.id === warehouseId)
  const [tab, setTab] = useState<'overview' | 'locations' | 'layout' | 'stock' | 'activity'>('overview')
  const [zoneOpen, setZoneOpen] = useState(false)
  const [locOpen, setLocOpen] = useState(false)
  const [putawayOpen, setPutawayOpen] = useState(false)
  const [deactivateOpen, setDeactivateOpen] = useState(false)
  const [zoneForm, setZoneForm] = useState<{ code: string; name: string; kind: 'receiving' | 'bulk' | 'pick' }>({
    code: '',
    name: '',
    kind: 'pick',
  })
  const [locForm, setLocForm] = useState({
    zoneId: '',
    code: '',
    name: '',
    aisle: 'A',
    rack: '1',
    shelf: '1',
    bin: '01',
    capacityUnits: 200,
  })
  const [putaway, setPutaway] = useState({ productId: '', fromLocationId: '', toLocationId: '', qty: 1 })
  const [selectedZone, setSelectedZone] = useState<string | null>(null)

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!wh) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/warehouses">Sites</BackLink>
        <Panel large>
          <EmptyState title="Site not found" body="This warehouse may have been removed or the link is stale." action={<Button onClick={() => navigate('/app/warehouses')}>Back to sites</Button>} />
        </Panel>
      </div>
    )
  }

  const zones = data.zones.filter((z) => z.warehouseId === wh.id)
  const locations = data.locations.filter((l) => l.warehouseId === wh.id)
  const util = warehouseUtilization(wh, data.balances)
  const manager = data.users.find((u) => u.id === wh.managerUserId)
  const stockRows = data.balances.filter((b) => b.warehouseId === wh.id)
  const activity = data.ledger.filter((l) => l.warehouseId === wh.id).slice(0, 40)
  const openTransfers = data.transfers.filter(
    (t) => (t.fromWarehouseId === wh.id || t.toWarehouseId === wh.id) && !['received', 'cancelled'].includes(t.status),
  )
  const focusedZones = selectedZone ? zones.filter((z) => z.id === selectedZone) : zones
  const blockedBins = locations.filter((l) => l.status !== 'active').length

  return (
    <div className="sf-stack">
      <BackLink to="/app/warehouses">Sites</BackLink>
      <PageHeader
        eyebrow={wh.code}
        title={wh.name}
        description={`${wh.address1}, ${wh.city}, ${wh.state} ${wh.pin}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={wh.status} />
            {wh.isDefault ? (
              <span className="rounded-md bg-secondary/10 px-2 py-0.5 text-[11px] font-semibold text-secondary">Default</span>
            ) : null}
            <PermissionGate module="warehouses" verb="edit">
              <Button variant="outline" onClick={() => navigate(`/app/warehouses/${wh.id}/edit`)}>
                Edit
              </Button>
            </PermissionGate>
            <PermissionGate module="warehouses" verb="edit">
              {wh.status === 'active' ? (
                <Button variant="outline" onClick={() => setDeactivateOpen(true)}>
                  Deactivate
                </Button>
              ) : (
                <Button variant="outline" onClick={() => run(() => setWarehouseStatus(wh.id, 'active'), 'Activated')}>
                  Activate
                </Button>
              )}
            </PermissionGate>
          </div>
        }
      />

      <nav aria-label="Site sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
        {(['overview', 'locations', 'layout', 'stock', 'activity'] as const).map((key) => (
          <button key={key} type="button" className={detailTabClass(tab === key)} onClick={() => setTab(key)} aria-current={tab === key ? 'page' : undefined}>
            {key}
          </button>
        ))}
      </nav>

      {tab === 'overview' ? (
        <div className="sf-stack">
          <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              label="Utilization"
              value={<UtilizationBadge pct={util} />}
              hint={`${formatQty(warehouseOnHand(data.balances, wh.id))} / ${formatQty(wh.capacityUnits)} units`}
              tone={util >= 85 ? 'warn' : 'good'}
            />
            <Kpi label="Available" value={formatQty(warehouseAvailable(data.balances, wh.id))} />
            <Kpi label="Stock value" value={<Money value={warehouseValue(data.balances, wh.id)} />} />
            <Kpi
              label="Open transfers"
              value={String(openTransfers.length)}
              hint={manager ? `Manager · ${manager.name}` : 'No manager assigned'}
              tone={openTransfers.length ? 'warn' : 'good'}
            />
          </div>
          <Panel large>
            <SectionHeading title="Site profile" hint="Operating identity used on receipts, transfers, and GST docs." />
            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Type</dt>
                <dd className="mt-1 capitalize">{wh.type}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">GSTIN</dt>
                <dd className="mono mt-1 text-xs">{wh.gstin}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Phone</dt>
                <dd className="mt-1">{wh.phone}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Zones</dt>
                <dd className="mt-1">{zones.length}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Bins</dt>
                <dd className="mt-1">
                  {locations.length}
                  {blockedBins ? <span className="text-muted-foreground"> · {blockedBins} blocked</span> : null}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Default</dt>
                <dd className="mt-1">{wh.isDefault ? 'Yes' : 'No'}</dd>
              </div>
            </dl>
          </Panel>
        </div>
      ) : null}

      {tab === 'locations' ? (
        <div className="sf-stack">
          <div className="flex flex-wrap gap-2">
            <PermissionGate module="warehouses" verb="create">
              <Button size="sm" onClick={() => setZoneOpen(true)}>
                Add zone
              </Button>
            </PermissionGate>
            <PermissionGate module="warehouses" verb="create">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setLocForm((f) => ({ ...f, zoneId: zones[0]?.id ?? '' }))
                  setLocOpen(true)
                }}
              >
                Add location
              </Button>
            </PermissionGate>
            <PermissionGate module="inventory" verb="edit">
              <Button size="sm" variant="outline" onClick={() => setPutawayOpen(true)}>
                Putaway / bin move
              </Button>
            </PermissionGate>
            <Button size="sm" variant="outline" asChild>
              <Link to="/app/locations">All locations</Link>
            </Button>
          </div>
          {!zones.length ? (
            <Panel large>
              <EmptyState
                title="No zones yet"
                body="Add receiving, bulk, or pick zones before creating bins."
                action={
                  <PermissionGate module="warehouses" verb="create">
                    <Button onClick={() => setZoneOpen(true)}>Add zone</Button>
                  </PermissionGate>
                }
              />
            </Panel>
          ) : (
            <div className="grid gap-3 lg:grid-cols-3">
              {zones.map((z) => (
                <article key={z.id} className="sf-surface sf-surface-hover relative overflow-hidden p-4">
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/25 to-transparent" aria-hidden />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{z.kind}</p>
                      <h2 className="mt-1 font-semibold">
                        {z.code} · {z.name}
                      </h2>
                    </div>
                    <UtilizationBadge pct={zoneUtilization(data, z.id)} />
                  </div>
                  <ul className="mt-3 space-y-2">
                    {locations
                      .filter((l) => l.zoneId === z.id)
                      .map((l) => (
                        <li key={l.id} className="rounded-[10px] border border-border/80 bg-card/50 px-2.5 py-2 text-xs">
                          <div className="flex justify-between gap-2">
                            <span className="mono font-medium">{l.code}</span>
                            <UtilizationBadge pct={locationUtilization(l, data.balances)} />
                          </div>
                          <p className="mt-1 text-muted-foreground">
                            Zone/{l.aisle}/R{l.rack}/S{l.shelf}/B{l.bin} · on hand {formatQty(locationOnHand(data.balances, l.id))}
                          </p>
                          <PermissionGate module="warehouses" verb="edit">
                            <button
                              type="button"
                              className="mt-1.5 text-[11px] font-medium text-secondary"
                              onClick={() =>
                                run(
                                  () => updateLocation(l.id, { status: l.status === 'active' ? 'blocked' : 'active' }),
                                  l.status === 'active' ? 'Location blocked' : 'Location activated',
                                )
                              }
                            >
                              {l.status === 'active' ? 'Block bin' : 'Unblock bin'}
                            </button>
                          </PermissionGate>
                        </li>
                      ))}
                    {!locations.some((l) => l.zoneId === z.id) ? (
                      <li className="rounded-[10px] border border-dashed border-border px-2.5 py-3 text-xs text-muted-foreground">No bins in this zone yet.</li>
                    ) : null}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {tab === 'layout' ? (
        <div className="sf-stack">
          <Panel>
            <SectionHeading title="Zone schematic" hint="Colored by live utilization. Click a zone to focus its bins." />
            <div className="grid gap-3 sm:grid-cols-3">
              {zones.map((z) => {
                const pct = zoneUtilization(data, z.id)
                const tone = utilizationTone(pct)
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedZone((cur) => (cur === z.id ? null : z.id))}
                    className={cn(
                      'min-h-28 rounded-[14px] border p-4 text-left transition',
                      selectedZone === z.id && 'ring-2 ring-secondary',
                      tone === 'good' && 'border-emerald-500/30 bg-emerald-500/10',
                      tone === 'warn' && 'border-amber-500/30 bg-amber-500/10',
                      tone === 'bad' && 'border-rose-500/30 bg-rose-500/10',
                    )}
                  >
                    <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{z.kind}</p>
                    <p className="mt-1 text-lg font-semibold">{z.name}</p>
                    <p className="mt-3 text-sm">
                      Utilization <UtilizationBadge pct={pct} />
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{locations.filter((l) => l.zoneId === z.id).length} bins</p>
                  </button>
                )
              })}
            </div>
          </Panel>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {focusedZones.flatMap((z) =>
              locations
                .filter((l) => l.zoneId === z.id)
                .map((l) => (
                  <div key={l.id} className="sf-surface rounded-[12px] px-3 py-2.5 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="mono font-semibold">{l.code}</span>
                      <StatusBadge status={l.status} />
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      {z.code} → Aisle {l.aisle} → Rack {l.rack} → Shelf {l.shelf} → Bin {l.bin}
                    </p>
                    <p className="mt-1">
                      Cap {formatQty(l.capacityUnits)} · used {formatQty(locationOnHand(data.balances, l.id))} ·{' '}
                      <UtilizationBadge pct={locationUtilization(l, data.balances)} />
                    </p>
                  </div>
                )),
            )}
          </div>
        </div>
      ) : null}

      {tab === 'stock' ? (
        stockRows.length ? (
          <DataTable
            data={stockRows}
            getRowId={(r) => r.id}
            searchPlaceholder="Search SKU or location"
            emptyTitle="No stock in this site"
            emptyBody="Balances appear after receipts, adjustments, or transfers."
            columns={[
              {
                id: 'sku',
                header: 'SKU',
                accessorFn: (b) => data.products.find((p) => p.id === b.productId)?.sku ?? '',
                cell: ({ row }) => <span className="mono text-xs">{data.products.find((p) => p.id === row.original.productId)?.sku}</span>,
              },
              { id: 'name', header: 'Product', accessorFn: (b) => nameOf(data.products, b.productId) },
              { id: 'loc', header: 'Location', accessorFn: (b) => data.locations.find((l) => l.id === b.locationId)?.code ?? '' },
              { accessorKey: 'onHand', header: 'On hand', cell: ({ row }) => formatQty(row.original.onHand) },
              {
                id: 'value',
                header: 'Value',
                cell: ({ row }) => <Money value={row.original.onHand * row.original.unitCost} />,
              },
            ]}
          />
        ) : (
          <Panel large>
            <EmptyState title="No stock positions" body="This site has no on-hand balances yet." />
          </Panel>
        )
      ) : null}

      {tab === 'activity' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel>
            <SectionHeading title="Recent ledger" hint="Latest movements at this site." />
            <ul className="max-h-80 space-y-2 overflow-auto text-xs">
              {activity.map((a) => (
                <li key={a.id} className="border-b border-border/80 pb-2 last:border-0">
                  <p className="font-medium">
                    {a.movementType} · {formatQty(a.qty)}
                  </p>
                  <p className="text-muted-foreground">
                    {formatDateTime(a.at)} · {a.note}
                  </p>
                </li>
              ))}
              {!activity.length ? <li className="text-muted-foreground">No movements yet.</li> : null}
            </ul>
          </Panel>
          <Panel>
            <SectionHeading title="Open transfers" hint="In-flight inbound or outbound." />
            <ul className="space-y-2 text-sm">
              {openTransfers.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-2">
                  <Link className="font-medium text-secondary" to={`/app/transfers/${t.id}`}>
                    {t.number}
                  </Link>
                  <StatusBadge status={t.status} />
                </li>
              ))}
              {!openTransfers.length ? <li className="text-sm text-muted-foreground">No open transfers.</li> : null}
            </ul>
          </Panel>
        </div>
      ) : null}

      <ConfirmDialog
        open={deactivateOpen}
        onOpenChange={setDeactivateOpen}
        title="Deactivate site?"
        description="Inactive sites stay in history but should not receive new putaway."
        confirmLabel="Deactivate"
        destructive
        onConfirm={() => run(() => setWarehouseStatus(wh.id, 'inactive'), 'Deactivated')}
      />

      <ModalZone open={zoneOpen} onOpenChange={setZoneOpen} form={zoneForm} setForm={setZoneForm} warehouseId={wh.id} />
      <ModalLocation
        open={locOpen}
        onOpenChange={setLocOpen}
        form={locForm}
        setForm={setLocForm}
        zones={zones}
        warehouseId={wh.id}
        warehouseCode={wh.code}
      />
      <ModalPutaway
        open={putawayOpen}
        onOpenChange={setPutawayOpen}
        form={putaway}
        setForm={setPutaway}
        warehouseId={wh.id}
        products={data.products.filter((p) => !p.deletedAt).slice(0, 80)}
        locations={locations}
      />
    </div>
  )
}

function ModalZone({
  open,
  onOpenChange,
  form,
  setForm,
  warehouseId,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  form: { code: string; name: string; kind: 'receiving' | 'bulk' | 'pick' }
  setForm: Dispatch<SetStateAction<{ code: string; name: string; kind: 'receiving' | 'bulk' | 'pick' }>>
  warehouseId: string
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add zone">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const ok = run(() => createZone({ warehouseId, ...form }), 'Zone added')
          if (ok) onOpenChange(false)
        }}
      >
        <Field label="Code">
          <TextInput value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
        </Field>
        <Field label="Name">
          <TextInput value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </Field>
        <Field label="Kind">
          <SelectInput value={form.kind} onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as typeof form.kind }))}>
            <option value="receiving">Receiving</option>
            <option value="bulk">Bulk</option>
            <option value="pick">Pick</option>
          </SelectInput>
        </Field>
        <Button type="submit">Save zone</Button>
      </form>
    </Modal>
  )
}

function ModalLocation({
  open,
  onOpenChange,
  form,
  setForm,
  zones,
  warehouseId,
  warehouseCode,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  form: { zoneId: string; code: string; name: string; aisle: string; rack: string; shelf: string; bin: string; capacityUnits: number }
  setForm: Dispatch<SetStateAction<{ zoneId: string; code: string; name: string; aisle: string; rack: string; shelf: string; bin: string; capacityUnits: number }>>
  zones: { id: string; code: string; name: string }[]
  warehouseId: string
  warehouseCode: string
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Add location bin">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const zone = zones.find((z) => z.id === form.zoneId)
          const code = form.code || `${warehouseCode}-${zone?.code ?? 'ZN'}-${form.aisle}${form.rack}${form.bin}`
          const ok = run(
            () =>
              createLocation({
                warehouseId,
                zoneId: form.zoneId,
                code,
                name: form.name || code,
                aisle: form.aisle,
                rack: form.rack,
                shelf: form.shelf,
                bin: form.bin,
                capacityUnits: form.capacityUnits,
              }),
            'Location added',
          )
          if (ok) onOpenChange(false)
        }}
      >
        <Field label="Zone">
          <SelectInput value={form.zoneId} onChange={(e) => setForm((f) => ({ ...f, zoneId: e.target.value }))}>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.code} · {z.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="grid grid-cols-4 gap-2">
          <Field label="Aisle">
            <TextInput value={form.aisle} onChange={(e) => setForm((f) => ({ ...f, aisle: e.target.value }))} />
          </Field>
          <Field label="Rack">
            <TextInput value={form.rack} onChange={(e) => setForm((f) => ({ ...f, rack: e.target.value }))} />
          </Field>
          <Field label="Shelf">
            <TextInput value={form.shelf} onChange={(e) => setForm((f) => ({ ...f, shelf: e.target.value }))} />
          </Field>
          <Field label="Bin">
            <TextInput value={form.bin} onChange={(e) => setForm((f) => ({ ...f, bin: e.target.value }))} />
          </Field>
        </div>
        <Field label="Code (optional override)">
          <TextInput className="mono" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
        </Field>
        <Field label="Capacity">
          <TextInput type="number" value={form.capacityUnits} onChange={(e) => setForm((f) => ({ ...f, capacityUnits: Number(e.target.value) || 0 }))} />
        </Field>
        <Button type="submit">Save location</Button>
      </form>
    </Modal>
  )
}

function ModalPutaway({
  open,
  onOpenChange,
  form,
  setForm,
  warehouseId,
  products,
  locations,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  form: { productId: string; fromLocationId: string; toLocationId: string; qty: number }
  setForm: Dispatch<SetStateAction<{ productId: string; fromLocationId: string; toLocationId: string; qty: number }>>
  warehouseId: string
  products: { id: string; sku: string; name: string }[]
  locations: Location[]
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Within-warehouse putaway">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          const ok = run(() => moveLocationStock({ warehouseId, ...form }), 'Stock moved')
          if (ok) onOpenChange(false)
        }}
      >
        <Field label="Product">
          <SelectInput value={form.productId} onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}>
            <option value="">Select SKU</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} · {p.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="From bin">
          <SelectInput value={form.fromLocationId} onChange={(e) => setForm((f) => ({ ...f, fromLocationId: e.target.value }))}>
            <option value="">Source</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="To bin">
          <SelectInput value={form.toLocationId} onChange={(e) => setForm((f) => ({ ...f, toLocationId: e.target.value }))}>
            <option value="">Destination</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.code}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Qty">
          <TextInput type="number" value={form.qty} onChange={(e) => setForm((f) => ({ ...f, qty: Number(e.target.value) || 0 }))} />
        </Field>
        <Button type="submit">Move stock</Button>
      </form>
    </Modal>
  )
}

export function LocationsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [warehouseId, setWarehouseId] = useState('all')
  const [status, setStatus] = useState('all')

  const rows = useMemo(
    () =>
      data.locations.filter(
        (l) => (warehouseId === 'all' || l.warehouseId === warehouseId) && (status === 'all' || l.status === status),
      ),
    [data.locations, warehouseId, status],
  )

  const stats = useMemo(() => {
    const all = data.locations
    const blocked = all.filter((l) => l.status !== 'active').length
    const hot = all.filter((l) => locationUtilization(l, data.balances) >= 85).length
    const onHand = all.reduce((sum, l) => sum + locationOnHand(data.balances, l.id), 0)
    const capacity = all.reduce((sum, l) => sum + l.capacityUnits, 0)
    return { total: all.length, blocked, hot, onHand, capacity, sites: data.warehouses.filter((w) => !w.deletedAt).length }
  }, [data.locations, data.balances, data.warehouses])

  const columns = useMemo<ColumnDef<Location, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => <span className="mono text-xs font-medium">{row.original.code}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{row.original.name}</p>
            <p className="text-xs text-muted-foreground">{nameOf(data.warehouses, row.original.warehouseId)}</p>
          </div>
        ),
      },
      {
        id: 'path',
        header: 'Path',
        cell: ({ row }) => {
          const l = row.original
          const zone = data.zones.find((z) => z.id === l.zoneId)
          return (
            <span className="text-xs text-muted-foreground">
              {zone?.code}/{l.aisle}/R{l.rack}/S{l.shelf}/B{l.bin}
            </span>
          )
        },
      },
      {
        id: 'onHand',
        header: 'On hand',
        accessorFn: (l) => locationOnHand(data.balances, l.id),
        cell: ({ row }) => formatQty(locationOnHand(data.balances, row.original.id)),
      },
      {
        id: 'util',
        header: 'Utilization',
        accessorFn: (l) => locationUtilization(l, data.balances),
        cell: ({ row }) => (
          <div className="space-y-1">
            <UtilizationBadge pct={locationUtilization(row.original, data.balances)} />
            <p className="text-[11px] text-muted-foreground">cap {formatQty(row.original.capacityUnits)}</p>
          </div>
        ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [data.balances, data.warehouses, data.zones],
  )

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Warehouses"
        title="Locations"
        description="Zone → aisle → rack → shelf → bin hierarchy with live bin utilization across sites."
        actions={
          <Button variant="outline" onClick={() => navigate('/app/warehouses')}>
            View sites
          </Button>
        }
      />

      <WarehouseNav active="locations" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Bins" value={String(stats.total)} hint={`Across ${stats.sites} sites`} />
        <Kpi label="Blocked" value={String(stats.blocked)} hint="Not available for putaway" tone={stats.blocked ? 'warn' : 'good'} />
        <Kpi label="Pressure ≥85%" value={String(stats.hot)} hint="Bins near capacity" tone={stats.hot ? 'warn' : 'good'} />
        <Kpi label="On hand" value={formatQty(stats.onHand)} hint="Units in bins" />
        <Kpi label="Bin capacity" value={formatQty(stats.capacity)} hint="Sum of bin capacities" />
        <Kpi
          label="Fill rate"
          value={stats.capacity ? `${((stats.onHand / stats.capacity) * 100).toFixed(1)}%` : '—'}
          hint="On hand ÷ capacity"
        />
      </div>

      {!data.locations.length ? (
        <Panel large>
          <EmptyState title="No locations yet" body="Open a site and add zones, then create aisle / rack / shelf / bin masters." action={<Button onClick={() => navigate('/app/warehouses')}>Open sites</Button>} />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          columns={columns}
          searchPlaceholder="Search location code or name"
          emptyTitle="No locations match"
          emptyBody="Try another site or status filter."
          onRowClick={(l) => navigate(`/app/warehouses/${l.warehouseId}`)}
          canExport={!!user && can(user.roleKey, 'warehouses', 'export')}
          exportName="locations"
          toExport={(l) => {
            const zone = data.zones.find((z) => z.id === l.zoneId)
            return {
              Code: l.code,
              Name: l.name,
              Warehouse: nameOf(data.warehouses, l.warehouseId),
              Path: `${zone?.code ?? ''}/${l.aisle}/R${l.rack}/S${l.shelf}/B${l.bin}`,
              Utilization: locationUtilization(l, data.balances),
              OnHand: locationOnHand(data.balances, l.id),
              Status: l.status,
            }
          }}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[10rem]" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} aria-label="Filter warehouse">
                <option value="all">All sites</option>
                {data.warehouses.filter((w) => !w.deletedAt).map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </SelectInput>
              <SelectInput className="w-auto min-w-[8rem]" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </SelectInput>
            </>
          }
        />
      )}
    </div>
  )
}
