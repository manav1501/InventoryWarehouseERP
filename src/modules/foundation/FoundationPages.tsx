import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BackLink, EmptyState, Kpi, PageHeader, Panel, SectionHeading, StatusBadge } from '@/components/common/chrome'
import { PageSkeleton } from '@/components/common/skeletons'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/primitives'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { cn } from '@/lib/cn'
import { fromNow } from '@/lib/dates'
import { exportTable } from '@/lib/export/exportData'
import {
  MODULE_LABEL,
  MODULES_LIST,
  PERMISSIONS,
  ROLE_FOCUS,
  ROLE_LABEL,
  ROLE_OWNS,
  VERBS_LIST,
  can,
} from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { formatDateTime } from '@/lib/dates'
import { run } from '@/lib/run'
import {
  bulkSetUserStatus,
  exportAppStateJson,
  forceLogoutSimulation,
  importAppStateJson,
  adminIssuePasswordReset,
  inviteUser,
  listSimulatedSessions,
  markAllNotificationsRead,
  markNotificationRead,
  dismissNotification,
  resetDemo,
  saveNotificationPreferences,
  saveWorkspacePreferences,
  setUserPassword,
  setUserStatus,
  updateCompany,
  updateTaxConfig,
  updateUser,
} from '@/lib/services/operations'
import { DEMO_PASSWORD } from '@/config/demoAccounts'
import { passwordStrength, validatePassword } from '@/lib/password'
import { DEFAULT_NOTIF_PREFS, useSettingsStore, type DateFormatPref, type NotificationPrefs } from '@/stores/settingsStore'
import { useDomainStore } from '@/stores/domainStore'
import type { AuditEntry, Notification, NotificationKind, RoleKey, User } from '@/types'

const NOTIF_KINDS: NotificationKind[] = [
  'low_stock',
  'out_of_stock',
  'expiry',
  'pending_approval',
  'po_alert',
  'so_alert',
  'transfer_alert',
  'receiving',
  'system',
]

function downloadJson(filename: string, contents: string) {
  const blob = new Blob([contents], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

const accessNav = [
  { id: 'users', label: 'Users', to: '/app/users' },
  { id: 'roles', label: 'Roles', to: '/app/roles' },
] as const

function AccessNav({ active }: { active: (typeof accessNav)[number]['id'] }) {
  return (
    <nav aria-label="Access control" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {accessNav.map((item) => {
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

export function SettingsPage() {
  const data = useDomainStore((s) => s.data)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)
  const density = useSettingsStore((s) => s.density)
  const setDensity = useSettingsStore((s) => s.setDensity)
  const settings = useSettingsStore()
  const manage = !!user && can(user.roleKey, 'settings', 'manage_settings')
  const [company, setCompany] = useState({ ...data.company })
  const [prefs, setPrefs] = useState({
    timezone: settings.timezone,
    dateFormat: settings.dateFormat,
    numberLocale: settings.numberLocale,
    taxInclusive: settings.taxInclusive,
    allowNegativeStock: settings.allowNegativeStock,
    allowOverReceive: settings.allowOverReceive,
    reorderAlerts: settings.reorderAlerts,
    adjustmentConfirmThreshold: settings.adjustmentConfirmThreshold,
    warehouseId: settings.warehouseId,
    notificationPrefs: { ...settings.notificationPrefs },
  })
  const [gstRates, setGstRates] = useState(data.taxConfig.gstRates.join(', '))
  const [resetOpen, setResetOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const notifOn = Object.values(prefs.notificationPrefs).filter(Boolean).length
  const policyFlags = [prefs.taxInclusive, prefs.allowNegativeStock, prefs.allowOverReceive, prefs.reorderAlerts].filter(Boolean).length

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description={data.meta.companyNote}
        actions={
          <Button asChild variant="outline">
            <Link to="/app/roles">Roles</Link>
          </Button>
        }
      />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Theme" value={theme === 'dark' ? 'Dark' : 'Light'} />
        <Kpi label="Density" value={density === 'compact' ? 'Compact' : 'Comfortable'} />
        <Kpi label="GST rates" value={String(data.taxConfig.gstRates.length)} hint={`${data.taxConfig.gstRates.join('% · ')}%`} />
        <Kpi label="Alert kinds on" value={`${notifOn}/${NOTIF_KINDS.length}`} tone={notifOn === NOTIF_KINDS.length ? 'good' : 'warn'} />
        <Kpi label="Policy flags" value={`${policyFlags}/4`} hint="Tax · stock · GRN · reorder" />
        <Kpi label="Sites" value={String(data.warehouses.filter((w) => !w.deletedAt).length)} hint={prefs.warehouseId === 'all' ? 'Context: all' : 'Scoped warehouse'} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Panel large className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/40 to-transparent" aria-hidden />
          <SectionHeading title="Appearance" hint="Theme and density apply immediately for this browser." />
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={cn(
                'rounded-[14px] border p-4 text-left transition',
                theme === 'light' ? 'border-secondary/45 bg-secondary/10 ring-1 ring-secondary/25' : 'border-border/80 bg-card/50 hover:bg-muted/40',
              )}
            >
              <div className="mb-3 flex h-16 items-end gap-1 rounded-[10px] bg-[#F4F7FB] p-2 shadow-inner">
                <span className="h-8 flex-1 rounded bg-white shadow-sm" />
                <span className="h-10 w-10 rounded bg-[#2F6BFF]/80" />
              </div>
              <p className="text-sm font-semibold">Light</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Bright surfaces for daytime ops floors.</p>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={cn(
                'rounded-[14px] border p-4 text-left transition',
                theme === 'dark' ? 'border-secondary/45 bg-secondary/10 ring-1 ring-secondary/25' : 'border-border/80 bg-card/50 hover:bg-muted/40',
              )}
            >
              <div className="mb-3 flex h-16 items-end gap-1 rounded-[10px] bg-[#0B1F3A] p-2 shadow-inner">
                <span className="h-8 flex-1 rounded bg-white/10" />
                <span className="h-10 w-10 rounded bg-[#2F6BFF]" />
              </div>
              <p className="text-sm font-semibold">Dark</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Lower glare for late-shift packing desks.</p>
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button
              variant={density === 'comfortable' ? 'primary' : 'outline'}
              onClick={() => setDensity('comfortable')}
            >
              Comfortable
            </Button>
            <Button
              variant={density === 'compact' ? 'primary' : 'outline'}
              onClick={() => setDensity('compact')}
            >
              Compact
            </Button>
          </div>
        </Panel>

        <Panel large>
          <SectionHeading title="Workspace snapshot" hint="Read-only summary of the live company profile." />
          <div className="flex items-start gap-4">
            {settings.logoDataUrl ? (
              <img src={settings.logoDataUrl} alt="Company logo" className="h-16 w-16 rounded-[12px] border border-border object-cover" />
            ) : (
              <div className="grid h-16 w-16 place-items-center rounded-[12px] border border-dashed border-border text-[10px] text-muted-foreground">Logo</div>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold tracking-tight">{company.tradeName || company.legalName}</p>
              <p className="truncate text-sm text-secondary-text">{company.legalName}</p>
              <p className="mono mt-2 text-xs text-muted-foreground">GSTIN {company.gstin || '—'}</p>
            </div>
          </div>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Timezone</dt>
              <dd className="mt-1 font-medium">{prefs.timezone}</dd>
            </div>
            <div className="rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Locale</dt>
              <dd className="mt-1 font-medium">{prefs.numberLocale}</dd>
            </div>
            <div className="rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5 sm:col-span-2">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Address</dt>
              <dd className="mt-1 font-medium">
                {company.address1}, {company.city} {company.pin}
              </dd>
            </div>
          </dl>
          {!manage ? <p className="mt-3 text-xs text-muted-foreground">Only Super Admin can edit company and policy settings.</p> : null}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel large>
          <SectionHeading title="Company profile" hint="Legal identity used on documents and exports." />
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {settings.logoDataUrl ? (
              <img src={settings.logoDataUrl} alt="" className="h-12 w-12 rounded-[10px] border border-border object-cover" />
            ) : (
              <div className="grid h-12 w-12 place-items-center rounded-[10px] border border-dashed border-border text-[10px] text-muted-foreground">Logo</div>
            )}
            {manage ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const input = document.createElement('input')
                    input.type = 'file'
                    input.accept = 'image/*'
                    input.onchange = () => {
                      const file = input.files?.[0]
                      if (!file) return
                      const reader = new FileReader()
                      reader.onload = () => {
                        run(() => saveWorkspacePreferences({ logoDataUrl: String(reader.result) }), 'Logo saved')
                      }
                      reader.readAsDataURL(file)
                    }
                    input.click()
                  }}
                >
                  Upload logo
                </Button>
                {settings.logoDataUrl ? (
                  <Button type="button" variant="ghost" size="sm" onClick={() => run(() => saveWorkspacePreferences({ logoDataUrl: null }), 'Logo cleared')}>
                    Clear
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Legal name">
              <TextInput value={company.legalName} disabled={!manage} onChange={(e) => setCompany({ ...company, legalName: e.target.value })} />
            </Field>
            <Field label="Trade name">
              <TextInput value={company.tradeName} disabled={!manage} onChange={(e) => setCompany({ ...company, tradeName: e.target.value })} />
            </Field>
            <Field label="GSTIN">
              <TextInput value={company.gstin} disabled={!manage} onChange={(e) => setCompany({ ...company, gstin: e.target.value })} />
            </Field>
            <Field label="PAN">
              <TextInput value={company.pan} disabled={!manage} onChange={(e) => setCompany({ ...company, pan: e.target.value })} />
            </Field>
            <Field label="Phone">
              <TextInput value={company.phone} disabled={!manage} onChange={(e) => setCompany({ ...company, phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <TextInput value={company.email} disabled={!manage} onChange={(e) => setCompany({ ...company, email: e.target.value })} />
            </Field>
            <Field label="Address">
              <TextInput value={company.address1} disabled={!manage} onChange={(e) => setCompany({ ...company, address1: e.target.value })} />
            </Field>
            <Field label="City / State / PIN">
              <TextInput
                value={`${company.city}, ${company.state} ${company.pin}`}
                disabled={!manage}
                onChange={(e) => {
                  const [city = company.city, rest = ''] = e.target.value.split(',')
                  const bits = rest.trim().split(/\s+/)
                  setCompany({ ...company, city: city.trim(), state: bits.slice(0, -1).join(' ') || company.state, pin: bits.at(-1) || company.pin })
                }}
              />
            </Field>
          </div>
          {manage ? (
            <Button className="mt-4" onClick={() => run(() => updateCompany(company), 'Company saved')}>
              Save company
            </Button>
          ) : null}
        </Panel>

        <Panel large>
          <SectionHeading title="Locale, tax & inventory" hint="Workspace currency is INR." />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Timezone">
              <SelectInput value={prefs.timezone} disabled={!manage} onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })}>
                <option value="Asia/Kolkata">Asia/Kolkata</option>
                <option value="Asia/Dubai">Asia/Dubai</option>
                <option value="UTC">UTC</option>
              </SelectInput>
            </Field>
            <Field label="Date format">
              <SelectInput
                value={prefs.dateFormat}
                disabled={!manage}
                onChange={(e) => setPrefs({ ...prefs, dateFormat: e.target.value as DateFormatPref })}
              >
                <option value="dd-MMM-yyyy">15-Dec-2026</option>
                <option value="dd/MM/yyyy">15/12/2026</option>
                <option value="yyyy-MM-dd">2026-12-15</option>
              </SelectInput>
            </Field>
            <Field label="Number locale">
              <SelectInput value={prefs.numberLocale} disabled={!manage} onChange={(e) => setPrefs({ ...prefs, numberLocale: e.target.value })}>
                <option value="en-IN">en-IN</option>
                <option value="en-US">en-US</option>
              </SelectInput>
            </Field>
            <Field label="Default warehouse context">
              <SelectInput value={prefs.warehouseId} disabled={!manage} onChange={(e) => setPrefs({ ...prefs, warehouseId: e.target.value })}>
                <option value="all">All warehouses</option>
                {data.warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="GST rates (comma-separated)">
              <TextInput value={gstRates} disabled={!manage} onChange={(e) => setGstRates(e.target.value)} />
            </Field>
            <Field label="Adjustment confirm threshold (qty)">
              <TextInput
                type="number"
                value={prefs.adjustmentConfirmThreshold}
                disabled={!manage}
                onChange={(e) => setPrefs({ ...prefs, adjustmentConfirmThreshold: Number(e.target.value) || 0 })}
              />
            </Field>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2 rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5 text-sm">
              <Checkbox checked={prefs.taxInclusive} disabled={!manage} onCheckedChange={(v) => setPrefs({ ...prefs, taxInclusive: v })} />
              Tax-inclusive prices
            </label>
            <label className="flex items-center gap-2 rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5 text-sm">
              <Checkbox checked={prefs.allowNegativeStock} disabled={!manage} onCheckedChange={(v) => setPrefs({ ...prefs, allowNegativeStock: v })} />
              Allow negative stock
            </label>
            <label className="flex items-center gap-2 rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5 text-sm">
              <Checkbox checked={prefs.allowOverReceive} disabled={!manage} onCheckedChange={(v) => setPrefs({ ...prefs, allowOverReceive: v })} />
              Allow over-receive
            </label>
            <label className="flex items-center gap-2 rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5 text-sm">
              <Checkbox checked={prefs.reorderAlerts} disabled={!manage} onCheckedChange={(v) => setPrefs({ ...prefs, reorderAlerts: v })} />
              Reorder alerts
            </label>
          </div>
          {manage ? (
            <Button
              className="mt-4"
              onClick={() =>
                run(() => {
                  const rates = gstRates
                    .split(',')
                    .map((n) => Number(n.trim()))
                    .filter((n) => Number.isFinite(n))
                  if (rates.length) updateTaxConfig({ gstRates: rates })
                  saveWorkspacePreferences(prefs)
                }, 'Preferences saved')
              }
            >
              Save preferences
            </Button>
          ) : null}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <Panel large>
          <SectionHeading title="Notification defaults" hint="Kinds muted here stay out of the bell and inbox." />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {NOTIF_KINDS.map((kind) => (
              <label key={kind} className="flex items-center gap-2 rounded-[12px] border border-border/80 bg-card/40 px-3 py-2.5 text-sm capitalize">
                <Checkbox
                  checked={prefs.notificationPrefs[kind]}
                  disabled={!manage}
                  onCheckedChange={(v) =>
                    setPrefs({ ...prefs, notificationPrefs: { ...prefs.notificationPrefs, [kind]: v } })
                  }
                />
                {kind.replaceAll('_', ' ')}
              </label>
            ))}
          </div>
          {manage ? (
            <Button className="mt-4" onClick={() => run(() => saveWorkspacePreferences(prefs), 'Notification defaults saved')}>
              Save notification defaults
            </Button>
          ) : null}
        </Panel>

        <Panel large>
          <SectionHeading title="Sample data" hint="Export / import validates STOCKFLOW JSON. Reset restores the Indian seed (type RESET)." />
          <div className="space-y-3 text-sm text-secondary-text">
            <p>Use export before experiments. Import replaces domain state after schema validation.</p>
            <ul className="list-inside list-disc space-y-1 text-xs text-muted-foreground">
              <li>Theme and density preferences are kept on reset.</li>
              <li>Audit trail is rebuilt from the seed after reset.</li>
              <li>Import rejects unknown STOCKFLOW payloads.</li>
            </ul>
          </div>
          {manage ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  let json = ''
                  const ok = run(() => {
                    json = exportAppStateJson()
                  }, 'Export ready')
                  if (ok) downloadJson(`stockflow-export-${Date.now()}.json`, json)
                }}
              >
                Export JSON
              </Button>
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                Import JSON
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  const text = await file.text()
                  run(() => importAppStateJson(text), 'Import applied')
                }}
              />
              <Button variant="danger" onClick={() => setResetOpen(true)}>
                Reset sample data
              </Button>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">Only Super Admin can export, import, or reset sample data.</p>
          )}
        </Panel>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset company?"
        description="This restores the deterministic Indian seed and clears dirty domain edits. Theme preferences stay. Type RESET to confirm."
        confirmLabel="Reset now"
        confirmPhrase="RESET"
        destructive
        onConfirm={() => run(() => resetDemo(), 'Sample data restored')}
      />
    </div>
  )
}

export function UsersPage() {
  const users = useDomainStore((s) => s.data.users)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const me = useCurrentUser()
  const navigate = useNavigate()
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const live = useMemo(() => users.filter((u) => !u.deletedAt), [users])
  const rows = useMemo(
    () =>
      live.filter(
        (u) =>
          (roleFilter === 'all' || u.roleKey === roleFilter) &&
          (statusFilter === 'all' || u.status === statusFilter),
      ),
    [live, roleFilter, statusFilter],
  )

  const kpis = useMemo(() => {
    const active = live.filter((u) => u.status === 'active').length
    const invited = live.filter((u) => u.status === 'invited').length
    const inactive = live.filter((u) => u.status === 'inactive').length
    const roles = new Set(live.map((u) => u.roleKey)).size
    return { total: live.length, active, invited, inactive, roles }
  }, [live])

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Access control"
        title="Users & teams"
        description="Create accounts with email and password. Activated users sign in on the login page."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/app/roles">Roles</Link>
            </Button>
            {me && can(me.roleKey, 'users', 'create') ? <Button onClick={() => navigate('/app/users/invite')}>Add user</Button> : null}
          </div>
        }
      />
      <AccessNav active="users" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Users" value={String(kpis.total)} />
        <Kpi label="Active" value={String(kpis.active)} tone="good" />
        <Kpi label="Invited" value={String(kpis.invited)} tone={kpis.invited ? 'warn' : 'good'} />
        <Kpi label="Inactive" value={String(kpis.inactive)} />
        <Kpi label="Roles in use" value={String(kpis.roles)} />
      </div>
      {!live.length ? (
        <Panel large>
          <EmptyState
            title="No users yet"
            body="Add the first teammate with a role and warehouse assignment."
            action={me && can(me.roleKey, 'users', 'create') ? <Button onClick={() => navigate('/app/users/invite')}>Add user</Button> : undefined}
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search name, email, role"
          emptyTitle="No users match"
          emptyBody="Try another role or status filter."
          selectable={!!me && can(me.roleKey, 'users', 'edit')}
          canExport={!!me && can(me.roleKey, 'users', 'export')}
          exportName="users"
          toExport={(r) => ({ Name: r.name, Email: r.email, Role: r.roleName, Status: r.status, Department: r.department })}
          onRowClick={(r) => navigate(`/app/users/${r.id}`)}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[9rem]" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label="Filter role">
                <option value="all">All roles</option>
                {(Object.keys(ROLE_LABEL) as RoleKey[]).map((key) => (
                  <option key={key} value={key}>
                    {ROLE_LABEL[key]}
                  </option>
                ))}
              </SelectInput>
              <SelectInput className="w-auto min-w-[8rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="invited">Invited</option>
              </SelectInput>
            </>
          }
          bulkActions={
            me && can(me.roleKey, 'users', 'edit')
              ? (ids) => (
                  <>
                    <Button size="sm" variant="outline" onClick={() => run(() => bulkSetUserStatus(ids, 'active'), 'Activated')}>
                      Activate
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => run(() => bulkSetUserStatus(ids, 'inactive'), 'Deactivated')}>
                      Deactivate
                    </Button>
                  </>
                )
              : undefined
          }
          columns={[
            {
              accessorKey: 'name',
              header: 'Name',
              cell: ({ row }) => (
                <div className="min-w-0">
                  <p className="font-medium">{row.original.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{row.original.title || row.original.department}</p>
                </div>
              ),
            },
            { accessorKey: 'email', header: 'Email' },
            {
              accessorKey: 'roleName',
              header: 'Role',
              cell: ({ row }) => (
                <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold text-secondary-text">
                  {row.original.roleName}
                </span>
              ),
            },
            { accessorKey: 'department', header: 'Department' },
            {
              accessorKey: 'status',
              header: 'Status',
              cell: ({ row }) => <StatusBadge status={row.original.status} />,
            },
            {
              id: 'last',
              header: 'Last activity',
              cell: ({ row }) => (row.original.lastLoginAt ? formatDateTime(row.original.lastLoginAt) : '—'),
            },
          ]}
        />
      )}
    </div>
  )
}

export function InvitePage() {
  const navigate = useNavigate()
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const warehouses = useDomainStore((s) => s.data.warehouses)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [phone, setPhone] = useState('9800000000')
  const [department, setDepartment] = useState('Operations')
  const [title, setTitle] = useState('')
  const [roleKey, setRole] = useState<RoleKey>('warehouse_staff')
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? '')
  const [activate, setActivate] = useState(true)
  const strength = passwordStrength(password)

  if (!hydrated) return <PageSkeleton variant="form" />

  return (
    <div className="sf-stack w-full max-w-2xl">
      <BackLink to="/app/users">Users</BackLink>
      <PageHeader
        eyebrow="Access control"
        title="Add user"
        description="Assign any role with a work email and password. They can sign in immediately when activated."
      />
      <AccessNav active="users" />
      <Panel large>
        <SectionHeading title="Account" hint="Password must meet workspace strength rules." />
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          let id = ''
          const ok = run(() => {
            id = inviteUser({
              name,
              email,
              password,
              phone,
              roleKey,
              department,
              title: title || undefined,
              warehouseIds: warehouseId ? [warehouseId] : [],
              activate,
            })
          }, activate ? 'User created' : 'Invite saved')
          if (ok) navigate(`/app/users/${id}`)
        }}
      >
        <div className="sm:col-span-2">
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
        </div>
        <Field label="Work email">
          <TextInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@company.com" />
        </Field>
        <Field label="Phone">
          <TextInput value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Password" error={validatePassword(password) ?? undefined}>
            <TextInput type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          </Field>
          <div className="mt-2 space-y-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${(strength.score / 4) * 100}%`,
                  background:
                    strength.score <= 1 ? 'var(--sf-danger, #dc2626)' : strength.score === 2 ? '#d97706' : 'var(--sf-accent, #059669)',
                }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">{strength.label}</p>
          </div>
        </div>
        <Field label="Department">
          <TextInput value={department} onChange={(e) => setDepartment(e.target.value)} />
        </Field>
        <Field label="Title">
          <TextInput value={title} onChange={(e) => setTitle(e.target.value)} placeholder={ROLE_LABEL[roleKey]} />
        </Field>
        <Field label="Role">
          <SelectInput value={roleKey} onChange={(e) => setRole(e.target.value as RoleKey)}>
            {(Object.keys(ROLE_LABEL) as RoleKey[]).map((key) => (
              <option key={key} value={key}>
                {ROLE_LABEL[key]}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Primary warehouse">
          <SelectInput value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <Checkbox checked={activate} onCheckedChange={(v) => setActivate(Boolean(v))} />
          Activate now (can sign in)
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit">Create user</Button>
          <Button type="button" variant="outline" onClick={() => navigate('/app/users')}>
            Cancel
          </Button>
        </div>
      </form>
      </Panel>
    </div>
  )
}

export function UserDetailPage() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const users = useDomainStore((s) => s.data.users)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const warehouses = useDomainStore((s) => s.data.warehouses)
  const me = useCurrentUser()
  const user = users.find((u) => u.id === userId)
  const canEdit = !!me && can(me.roleKey, 'users', 'edit')
  const [form, setForm] = useState<User | null>(null)
  const [confirmOff, setConfirmOff] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [resetLink, setResetLink] = useState<string | null>(null)
  const sessions = useMemo(() => listSimulatedSessions().filter((s) => s.userId === userId || s.activeNow), [userId, users])
  const strength = passwordStrength(newPassword)

  if (!hydrated) return <PageSkeleton variant="detail" />
  if (!user) {
    return (
      <div className="sf-stack">
        <BackLink to="/app/users">Users</BackLink>
        <Panel large>
          <EmptyState title="User not found" body="This account may have been removed." action={<Button onClick={() => navigate('/app/users')}>Back to users</Button>} />
        </Panel>
      </div>
    )
  }
  const editing = form ?? user

  return (
    <div className="sf-stack w-full max-w-3xl">
      <BackLink to="/app/users">Users</BackLink>
      <PageHeader
        eyebrow={user.roleName}
        title={user.name}
        description={`${user.email} · ${user.department}`}
        actions={<StatusBadge status={user.status} />}
      />
      <AccessNav active="users" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-3">
        <Kpi label="Status" value={<StatusBadge status={user.status} />} />
        <Kpi label="Last activity" value={user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Never'} />
        <Kpi label="Warehouses" value={String(user.warehouseIds.length || '—')} />
      </div>
      <Panel large>
        <SectionHeading title="Profile" hint="Role and warehouse drive sidebar and mutations." />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name">
            <TextInput value={editing.name} disabled={!canEdit} onChange={(e) => setForm({ ...editing, name: e.target.value })} />
          </Field>
          <Field label="Work email">
            <TextInput
              type="email"
              value={editing.email}
              disabled={!canEdit}
              onChange={(e) => setForm({ ...editing, email: e.target.value })}
            />
          </Field>
          <Field label="Phone">
            <TextInput value={editing.phone} disabled={!canEdit} onChange={(e) => setForm({ ...editing, phone: e.target.value })} />
          </Field>
          <Field label="Department">
            <TextInput value={editing.department} disabled={!canEdit} onChange={(e) => setForm({ ...editing, department: e.target.value })} />
          </Field>
          <Field label="Title">
            <TextInput value={editing.title} disabled={!canEdit} onChange={(e) => setForm({ ...editing, title: e.target.value })} />
          </Field>
          <Field label="Role">
            <SelectInput
              value={editing.roleKey}
              disabled={!canEdit}
              onChange={(e) => setForm({ ...editing, roleKey: e.target.value as RoleKey })}
            >
              {(Object.keys(ROLE_LABEL) as RoleKey[]).map((key) => (
                <option key={key} value={key}>
                  {ROLE_LABEL[key]}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Primary warehouse">
            <SelectInput
              value={editing.warehouseIds[0] ?? ''}
              disabled={!canEdit}
              onChange={(e) => setForm({ ...editing, warehouseIds: e.target.value ? [e.target.value] : [] })}
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </SelectInput>
          </Field>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Last activity: {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Never signed in'}
          {user.passwordUpdatedAt ? ` · Password updated ${formatDateTime(user.passwordUpdatedAt)}` : ''}
        </p>
        {canEdit ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              onClick={() =>
                run(() => {
                  const next = form ?? user
                  updateUser(user.id, {
                    name: next.name,
                    email: next.email,
                    phone: next.phone,
                    department: next.department,
                    title: next.title,
                    roleKey: next.roleKey,
                    warehouseIds: next.warehouseIds,
                    mfaEnabled: next.mfaEnabled,
                  })
                }, 'User saved')
              }
            >
              Save profile
            </Button>
            {user.status === 'active' ? (
              <Button variant="outline" onClick={() => setConfirmOff(true)}>
                Deactivate
              </Button>
            ) : (
              <Button variant="outline" onClick={() => run(() => setUserStatus(user.id, 'active'), 'Activated')}>
                Activate
              </Button>
            )}
            <Button variant="outline" onClick={() => run(() => forceLogoutSimulation(user.id), 'Session cleared')}>
              Force logout
            </Button>
          </div>
        ) : null}
      </Panel>

      {canEdit ? (
        <Panel large>
          <SectionHeading title="Credentials" hint="Set a new password directly, or issue a 30-minute reset link." />
          <Field label="Set password" error={newPassword ? validatePassword(newPassword) ?? undefined : undefined}>
            <TextInput
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              autoComplete="new-password"
            />
          </Field>
          {newPassword ? (
            <div className="space-y-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(strength.score / 4) * 100}%`,
                    background:
                      strength.score <= 1 ? 'var(--sf-danger, #dc2626)' : strength.score === 2 ? '#d97706' : 'var(--sf-accent, #059669)',
                  }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">{strength.label}</p>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={!newPassword}
              onClick={() => {
                const ok = run(() => setUserPassword(user.id, newPassword), 'Password updated')
                if (ok) setNewPassword('')
              }}
            >
              Save password
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                let path = ''
                const ok = run(() => {
                  const issued = adminIssuePasswordReset(user.id)
                  path = `/reset-password?token=${issued.token}`
                  setResetLink(path)
                }, 'Reset link ready')
                if (ok && path) navigate(path)
              }}
            >
              Issue reset link
            </Button>
          </div>
          {resetLink ? (
            <p className="rounded-[10px] border border-border bg-muted/40 px-3 py-2 text-xs">
              Link issued:{' '}
              <Link className="font-medium text-secondary hover:underline" to={resetLink}>
                Open reset page
              </Link>
            </p>
          ) : null}
        </Panel>
      ) : null}
      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Active sessions" hint="Simulated device sessions for this account." />
        </div>
        {!sessions.length ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No session rows for this user.</p>
        ) : (
          <ul className="divide-y divide-border/80 text-sm">
            {sessions.map((s) => (
              <li key={s.userId} className="flex justify-between gap-3 px-4 py-3 sm:px-5">
                <span>
                  {s.name} · {s.email}
                </span>
                <span className="text-xs text-muted-foreground">
                  {s.activeNow ? 'Active now' : s.remembered ? 'Remembered device' : 'Idle'} · {s.lastLoginAt ? formatDateTime(s.lastLoginAt) : '—'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <ConfirmDialog
        open={confirmOff}
        onOpenChange={setConfirmOff}
        title="Deactivate user?"
        description={`${user.name} will lose access until reactivated.`}
        confirmLabel="Deactivate"
        destructive
        onConfirm={() => run(() => setUserStatus(user.id, 'inactive'), 'Deactivated')}
      />
    </div>
  )
}

export function RolesPage() {
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const users = useDomainStore((s) => s.data.users)
  const roles = Object.keys(PERMISSIONS) as RoleKey[]

  const kpis = useMemo(() => {
    const live = users.filter((u) => !u.deletedAt)
    const withApprove = roles.filter((r) => MODULES_LIST.some((m) => PERMISSIONS[r][m]?.approve)).length
    const withCreate = roles.filter((r) => MODULES_LIST.some((m) => PERMISSIONS[r][m]?.create)).length
    return {
      roles: roles.length,
      modules: MODULES_LIST.length,
      withApprove,
      withCreate,
      assigned: new Set(live.map((u) => u.roleKey)).size,
    }
  }, [roles, users])

  if (!hydrated) return <PageSkeleton variant="list" rows={6} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Access control"
        title="Roles & capabilities"
        description="Each role has a distinct charter. Sidebar, routes, and mutations all read this matrix — no shared feature set across roles."
        actions={
          <Button asChild variant="outline">
            <Link to="/app/users">Users</Link>
          </Button>
        }
      />
      <AccessNav active="roles" />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Roles" value={String(kpis.roles)} />
        <Kpi label="Modules" value={String(kpis.modules)} />
        <Kpi label="Can create" value={String(kpis.withCreate)} hint="Roles with create" />
        <Kpi label="Can approve" value={String(kpis.withApprove)} hint="Roles with approve" />
        <Kpi label="Assigned" value={String(kpis.assigned)} hint="Roles in use" />
      </div>

      <div className="grid gap-[var(--sf-stack-tight)] lg:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => {
          const owns = ROLE_OWNS[role].map((m) => MODULE_LABEL[m]).join(' · ')
          const createMods = MODULES_LIST.filter((m) => PERMISSIONS[role][m]?.create)
          const approveMods = MODULES_LIST.filter((m) => PERMISSIONS[role][m]?.approve)
          const viewMods = MODULES_LIST.filter((m) => PERMISSIONS[role][m]?.view)
          const seated = users.filter((u) => !u.deletedAt && u.roleKey === role).length
          return (
            <article key={role} className="sf-surface sf-surface-pad flex flex-col gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{role}</p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">{ROLE_LABEL[role]}</h2>
                <p className="mt-2 text-sm leading-relaxed text-secondary-text">{ROLE_FOCUS[role]}</p>
              </div>
              <div className="rounded-[12px] border border-border/80 bg-muted/30 px-3 py-2.5 text-xs">
                <p className="font-semibold text-foreground">Owns</p>
                <p className="mt-1 text-secondary-text">{owns}</p>
              </div>
              <dl className="grid gap-2 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">View</dt>
                  <dd className="mt-0.5 font-semibold tabular">{viewMods.length}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Create</dt>
                  <dd className="mt-0.5 font-semibold tabular">{createMods.length || '—'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Approve</dt>
                  <dd className="mt-0.5 font-semibold tabular">{approveMods.length || '—'}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Users</dt>
                  <dd className="mt-0.5 font-semibold tabular">{seated}</dd>
                </div>
              </dl>
              {createMods.length ? (
                <p className="text-[11px] text-secondary-text">
                  Can create: {createMods.map((m) => MODULE_LABEL[m]).join(', ')}
                </p>
              ) : (
                <p className="text-[11px] font-medium text-muted-foreground">No create rights — browse / execute only.</p>
              )}
              {approveMods.length ? (
                <p className="text-[11px] text-secondary-text">
                  Can approve: {approveMods.map((m) => MODULE_LABEL[m]).join(', ')}
                </p>
              ) : null}
            </article>
          )
        })}
      </div>

      <Panel padded={false} large className="overflow-hidden">
        <div className="sf-surface-pad border-b border-border/80">
          <SectionHeading title="Permission matrix" hint={`Legend: ${VERBS_LIST.map((v) => `${v[0]!.toUpperCase()}=${v}`).join(' · ')}. Empty = no access.`} />
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[960px] text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="px-3 py-2.5 text-left font-semibold">Role</th>
                {MODULES_LIST.map((mod) => (
                  <th key={mod} className="px-2 py-2.5 text-left font-semibold capitalize">
                    {MODULE_LABEL[mod]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr key={role} className="border-t border-border/80">
                  <td className="sticky left-0 bg-card px-3 py-2 font-medium">{ROLE_LABEL[role]}</td>
                  {MODULES_LIST.map((mod) => {
                    const verbs = VERBS_LIST.filter((v) => PERMISSIONS[role][mod]?.[v])
                      .map((v) => v[0]!.toUpperCase())
                      .join('')
                    return (
                      <td key={mod} className="mono px-2 py-2 text-[10px] text-secondary-text">
                        {verbs || '—'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}

export function AuditPage() {
  const audit = useDomainStore((s) => s.data.audit)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const user = useCurrentUser()
  const [moduleFilter, setModuleFilter] = useState('all')
  const [actionFilter, setActionFilter] = useState('all')
  const [detail, setDetail] = useState<AuditEntry | null>(null)

  const rows = useMemo(
    () =>
      audit.filter((a) => {
        if (moduleFilter !== 'all' && a.module !== moduleFilter) return false
        if (actionFilter !== 'all' && a.action !== actionFilter) return false
        return true
      }),
    [audit, moduleFilter, actionFilter],
  )

  const kpis = useMemo(() => {
    const day = Date.now() - 86400000
    const today = audit.filter((a) => new Date(a.at).getTime() >= day).length
    const modules = new Set(audit.map((a) => a.module)).size
    const actors = new Set(audit.map((a) => a.userName)).size
    return { total: audit.length, today, modules, actors }
  }, [audit])

  const actions = useMemo(() => [...new Set(audit.map((a) => a.action))].sort(), [audit])

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Governance"
        title="Audit log"
        description="Append-only activity trail. No edit or delete in the UI."
      />
      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Events" value={String(kpis.total)} />
        <Kpi label="Last 24h" value={String(kpis.today)} />
        <Kpi label="Modules" value={String(kpis.modules)} />
        <Kpi label="Actors" value={String(kpis.actors)} />
      </div>
      {!audit.length ? (
        <Panel large>
          <EmptyState title="No audit events" body="Mutations across the workspace append rows here automatically." />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          getRowId={(r) => r.id}
          searchPlaceholder="Search summary, user, action"
          emptyTitle="No events match"
          emptyBody="Try another module or action filter."
          canExport={!!user && can(user.roleKey, 'audit', 'export')}
          exportName="audit-log"
          toExport={(r) => ({
            When: r.at,
            User: r.userName,
            Module: r.module,
            Action: r.action,
            Entity: `${r.entityType}:${r.entityId}`,
            Summary: r.summary,
          })}
          onRowClick={(r) => setDetail(r)}
          toolbar={
            <>
              <SelectInput className="w-auto min-w-[9rem]" value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} aria-label="Filter module">
                <option value="all">All modules</option>
                {[...new Set(audit.map((a) => a.module))].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </SelectInput>
              <SelectInput className="w-auto min-w-[9rem]" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} aria-label="Filter action">
                <option value="all">All actions</option>
                {actions.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </SelectInput>
            </>
          }
          columns={[
            { accessorKey: 'at', header: 'When', cell: ({ row }) => formatDateTime(row.original.at) },
            { accessorKey: 'userName', header: 'Who' },
            {
              accessorKey: 'module',
              header: 'Module',
              cell: ({ row }) => (
                <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[11px] font-semibold text-secondary-text">
                  {row.original.module}
                </span>
              ),
            },
            { accessorKey: 'action', header: 'Action' },
            {
              accessorKey: 'summary',
              header: 'Summary',
              cell: ({ row }) => (
                <div className="min-w-0">
                  <p className="truncate">{row.original.summary}</p>
                  <p className="mono text-[11px] text-muted-foreground">
                    {row.original.entityType}:{row.original.entityId}
                  </p>
                </div>
              ),
            },
          ]}
        />
      )}
      <Modal open={!!detail} onOpenChange={(open) => !open && setDetail(null)} title="Audit detail" description={detail?.summary} wide>
        {detail ? (
          <div className="sf-stack text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <Kpi label="When" value={formatDateTime(detail.at)} />
              <Kpi label="User" value={detail.userName} />
            </div>
            <Panel>
              <SectionHeading title="Entity" />
              <p className="mono text-sm">
                {detail.module} · {detail.action} · {detail.entityType}:{detail.entityId}
              </p>
            </Panel>
            <div className="grid gap-3 md:grid-cols-2">
              <Panel padded={false} className="overflow-hidden">
                <div className="sf-surface-pad border-b border-border/80">
                  <SectionHeading title="Previous" />
                </div>
                <pre className="max-h-56 overflow-auto p-4 text-[11px]">{detail.previousValues || '—'}</pre>
              </Panel>
              <Panel padded={false} className="overflow-hidden">
                <div className="sf-surface-pad border-b border-border/80">
                  <SectionHeading title="New" />
                </div>
                <pre className="max-h-56 overflow-auto p-4 text-[11px]">{detail.newValues || '—'}</pre>
              </Panel>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

function notifToneClass(tone: Notification['tone']) {
  if (tone === 'danger') return 'bg-danger'
  if (tone === 'warning') return 'bg-warning'
  if (tone === 'success') return 'bg-accent'
  return 'bg-secondary'
}

export function NotificationsPage() {
  const notes = useDomainStore((s) => s.data.notifications)
  const hydrated = useDomainStore((s) => s.hasHydrated)
  const prefs = useSettingsStore((s) => s.notificationPrefs)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const [kind, setKind] = useState('all')
  const [readFilter, setReadFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [prefDraft, setPrefDraft] = useState<NotificationPrefs>({ ...prefs })
  const [showMuted, setShowMuted] = useState(false)
  const [prefsOpen, setPrefsOpen] = useState(false)

  const scoped = useMemo(
    () =>
      notes.filter((n) => {
        if (n.userId && n.userId !== user?.id) return false
        return true
      }),
    [notes, user?.id],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return scoped.filter((n) => {
      const k = (n.kind ?? 'system') as NotificationKind
      if (!showMuted && prefs[k] === false) return false
      if (kind !== 'all' && k !== kind) return false
      if (readFilter === 'unread' && n.read) return false
      if (readFilter === 'read' && !n.read) return false
      if (q && !`${n.title} ${n.body} ${n.kind}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [scoped, kind, readFilter, prefs, showMuted, query])

  const stats = useMemo(() => {
    const unmuted = scoped.filter((n) => prefs[(n.kind ?? 'system') as NotificationKind] !== false)
    const unread = unmuted.filter((n) => !n.read).length
    const danger = unmuted.filter((n) => !n.read && (n.tone === 'danger' || n.tone === 'warning')).length
    const mutedKinds = NOTIF_KINDS.filter((k) => prefs[k] === false).length
    return {
      total: scoped.length,
      visible: unmuted.length,
      unread,
      danger,
      mutedKinds,
    }
  }, [scoped, prefs])

  const canEdit = !!user && can(user.roleKey, 'notifications', 'edit')
  const canDelete = !!user && can(user.roleKey, 'notifications', 'delete')

  if (!hydrated) return <PageSkeleton variant="list" rows={8} />

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Workspace"
        title="Notifications"
        description="Live ops alerts from stock, approvals, transfers, and finance. Mute kinds you do not need."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPrefsOpen((v) => !v)}>
              {prefsOpen ? 'Hide preferences' : 'Preferences'}
            </Button>
            {user && (can(user.roleKey, 'notifications', 'export') || can(user.roleKey, 'notifications', 'view')) ? (
              <Button
                variant="outline"
                onClick={() =>
                  exportTable(
                    'notifications',
                    filtered.map((n) => ({
                      Title: n.title,
                      Body: n.body,
                      Kind: n.kind,
                      Tone: n.tone,
                      Read: n.read ? 'yes' : 'no',
                      When: n.createdAt,
                      Href: n.href,
                    })),
                    'xlsx',
                  )
                }
              >
                Export
              </Button>
            ) : null}
            {canEdit && stats.unread ? (
              <Button variant="outline" onClick={() => run(() => markAllNotificationsRead(), 'All read')}>
                Mark all read
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        <Kpi label="Inbox" value={String(stats.visible)} hint={`${stats.total} total including muted`} />
        <Kpi label="Unread" value={String(stats.unread)} hint="Needs attention" tone={stats.unread ? 'warn' : 'good'} />
        <Kpi label="Urgent" value={String(stats.danger)} hint="Warning / danger unread" tone={stats.danger ? 'bad' : 'good'} />
        <Kpi label="Muted kinds" value={String(stats.mutedKinds)} hint="Hidden by preference" />
        <Kpi label="Showing" value={String(filtered.length)} hint="After filters" />
      </div>

      {prefsOpen ? (
        <Panel large>
          <SectionHeading title="Alert preferences" hint="Turn off kinds you do not want in the bell or inbox." />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {NOTIF_KINDS.map((k) => (
              <label
                key={k}
                className={cn(
                  'flex items-center gap-2.5 rounded-[12px] border border-border/80 px-3 py-2.5 text-sm capitalize transition',
                  prefDraft[k] ? 'bg-card' : 'bg-muted/40 text-muted-foreground',
                )}
              >
                <Checkbox
                  checked={prefDraft[k]}
                  onCheckedChange={(v) => setPrefDraft({ ...prefDraft, [k]: v })}
                  disabled={!canEdit}
                />
                {k.replaceAll('_', ' ')}
              </label>
            ))}
          </div>
          {canEdit ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  run(() => saveNotificationPreferences(prefDraft), 'Preferences saved')
                }}
              >
                Save preferences
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPrefDraft({ ...prefs })}>
                Reset draft
              </Button>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {!scoped.length ? (
        <Panel large>
          <EmptyState title="No notifications yet" body="Stockouts, approvals, receipts, and system events will appear here as work happens." />
        </Panel>
      ) : !filtered.length ? (
        <Panel large>
          <EmptyState
            title="Nothing matches"
            body="Try another kind or read filter, or enable muted kinds."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setKind('all')
                  setReadFilter('all')
                  setShowMuted(true)
                }}
              >
                Clear filters
              </Button>
            }
          />
        </Panel>
      ) : (
        <Panel padded={false} large className="overflow-hidden">
          <div className="sf-surface-pad space-y-3 border-b border-border/80">
            <SectionHeading title="Inbox" hint="Click a row to open the related record." />
            <div className="flex flex-wrap items-center gap-2">
              <TextInput
                className="min-w-[12rem] flex-1"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or body"
                aria-label="Search notifications"
              />
              <SelectInput className="w-auto min-w-[8rem]" value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter kind">
                <option value="all">All kinds</option>
                {NOTIF_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k.replaceAll('_', ' ')}
                  </option>
                ))}
              </SelectInput>
              <SelectInput className="w-auto min-w-[8rem]" value={readFilter} onChange={(e) => setReadFilter(e.target.value)} aria-label="Filter read state">
                <option value="all">Read + unread</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
              </SelectInput>
              <label className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xs">
                <Checkbox checked={showMuted} onCheckedChange={(v) => setShowMuted(!!v)} />
                Show muted
              </label>
            </div>
          </div>
          <ul className="divide-y divide-border/80">
            {filtered.map((n) => (
              <li
                key={n.id}
                className={cn(
                  'flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 transition sm:px-5',
                  !n.read ? 'bg-secondary/[0.04]' : 'hover:bg-muted/30',
                )}
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 gap-3 text-left"
                  onClick={() => {
                    if (!n.read && canEdit) run(() => markNotificationRead(n.id))
                    navigate(n.href || '/app')
                  }}
                >
                  <span className={cn('mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full', notifToneClass(n.tone))} aria-hidden />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={cn('text-sm', !n.read ? 'font-semibold' : 'font-medium')}>{n.title}</p>
                      <StatusBadge status={n.read ? 'closed' : n.tone} />
                      <span className="rounded-[8px] bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-secondary-text">
                        {(n.kind ?? 'system').replaceAll('_', ' ')}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-secondary-text">{n.body}</p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {fromNow(n.createdAt)} · {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                </button>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      to={n.href || '/app'}
                      onClick={() => {
                        if (!n.read && canEdit) run(() => markNotificationRead(n.id))
                      }}
                    >
                      Open
                    </Link>
                  </Button>
                  {!n.read && canEdit ? (
                    <Button size="sm" variant="outline" onClick={() => run(() => markNotificationRead(n.id), 'Marked read')}>
                      Mark read
                    </Button>
                  ) : null}
                  {canDelete ? (
                    <Button size="sm" variant="outline" onClick={() => run(() => dismissNotification(n.id), 'Dismissed')}>
                      Dismiss
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

    </div>
  )
}

export { DEFAULT_NOTIF_PREFS }
