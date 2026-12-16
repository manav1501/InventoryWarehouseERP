import { DEMO_OTP, DEMO_PASSWORD } from '@/config/demoAccounts'
import { ROLE_LABEL } from '@/config/permissions'
import { assertTransition } from '@/lib/domain/transitions'
import { StockBook } from '@/lib/inventory/book'
import type { AdjustmentReasonCode } from '@/lib/inventory/reasons'
import { createId } from '@/lib/id'
import { calculateAvailable } from '@/lib/domain/stock'
import { availableOf, round2 } from '@/lib/money'
import { validatePassword } from '@/lib/password'
import { availableQty } from '@/lib/selectors'
import { ServiceError } from '@/lib/services/errors'
import { resetDemoData } from '@/lib/services/demoService'
import { assertCan, assertFinancePay, assertWarehouseAccess, readDb } from '@/lib/services/guard'
import { useAuthStore } from '@/stores/authStore'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'
import type {
  AuditEntry,
  DocLine,
  DomainData,
  ModuleKey,
  Notification,
  NotificationKind,
  Party,
  Product,
  RoleKey,
  Sequences,
  TrackingMode,
  User,
} from '@/types'
import { SEED_VERSION } from '@/types'
import type { DateFormatPref, NotificationPrefs } from '@/stores/settingsStore'

const nowIso = () => new Date().toISOString()

function commit(partial: Partial<DomainData>) {
  useDomainStore.getState().merge(partial)
}

function allocate(data: DomainData, key: keyof Sequences) {
  const n = data.sequences[key]
  return {
    number: `${key}-2026-${String(n).padStart(5, '0')}`,
    sequences: { ...data.sequences, [key]: n + 1 } as Sequences,
  }
}

function pickLoc(data: DomainData, warehouseId: string) {
  const loc = data.locations.find((l) => l.warehouseId === warehouseId && l.code.includes('-PCK-A01'))
  if (!loc) throw new ServiceError('Pick location is missing for this warehouse.')
  return loc
}

function recvLoc(data: DomainData, warehouseId: string) {
  const loc = data.locations.find((l) => l.warehouseId === warehouseId && l.code.includes('-RCV-A01'))
  if (!loc) throw new ServiceError('Receiving location is missing for this warehouse.')
  return loc
}

function audit(
  user: User,
  module: ModuleKey,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  diff?: { previousValues?: unknown; newValues?: unknown },
): AuditEntry {
  return {
    id: createId('aud'),
    at: nowIso(),
    userId: user.id,
    userName: user.name,
    action,
    module,
    entityType,
    entityId,
    summary,
    previousValues: diff?.previousValues == null ? null : JSON.stringify(diff.previousValues),
    newValues: diff?.newValues == null ? null : JSON.stringify(diff.newValues),
  }
}

function notify(
  title: string,
  body: string,
  module: ModuleKey,
  href: string,
  tone: Notification['tone'],
  kind: Notification['kind'] = 'system',
): Notification {
  return { id: createId('ntf'), title, body, module, href, tone, kind, read: false, createdAt: nowIso(), userId: null }
}

function intra(data: DomainData, stateCode: string) {
  return stateCode === data.company.stateCode
}

function priceLine(product: Product, qty: number, unitPrice: number, sameState: boolean): DocLine {
  const taxable = round2(qty * unitPrice)
  const tax = round2((taxable * product.gstRate) / 100)
  const cgst = sameState ? round2(tax / 2) : 0
  const sgst = sameState ? round2(tax - cgst) : 0
  const igst = sameState ? 0 : tax
  return {
    id: createId('ln'),
    productId: product.id,
    qty,
    unitPrice,
    gstRate: product.gstRate,
    cgst,
    sgst,
    igst,
    lineTotal: round2(taxable + tax),
    receivedQty: 0,
    shippedQty: 0,
  }
}

function sumLines(lines: DocLine[]) {
  const subtotal = round2(lines.reduce((s, l) => s + round2(l.qty * l.unitPrice), 0))
  const taxTotal = round2(lines.reduce((s, l) => s + l.cgst + l.sgst + l.igst, 0))
  return { subtotal, taxTotal, grandTotal: round2(subtotal + taxTotal) }
}

function requireProduct(data: DomainData, productId: string) {
  const product = data.products.find((p) => p.id === productId && !p.deletedAt)
  if (!product) throw new ServiceError('Product not found.')
  return product
}

export function login(email: string, password: string) {
  const data = readDb()
  const normalized = email.trim().toLowerCase()
  const user = data.users.find((u) => u.email.toLowerCase() === normalized && !u.deletedAt)
  if (!user || user.password !== password) throw new ServiceError('Email or password is incorrect.')
  if (user.status === 'invited') throw new ServiceError('This account is invited but not activated yet.')
  if (user.status !== 'active') throw new ServiceError('This user is inactive.')
  useAuthStore.getState().beginSession(user.id)
  const at = nowIso()
  const skipped = useAuthStore.getState().session?.mfaVerified
  commit({
    users: data.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: at, updatedAt: at } : u)),
    audit: [
      audit(
        user,
        'settings',
        'login',
        'Session',
        user.id,
        skipped
          ? `${user.name} signed in on a remembered device (OTP skipped).`
          : `${user.name} started a session.`,
      ),
      ...data.audit,
    ],
  })
  return { user, mfaRequired: !skipped }
}

export function requestPasswordReset(email: string) {
  const data = readDb()
  const normalized = email.trim().toLowerCase()
  const user = data.users.find((u) => u.email.toLowerCase() === normalized && !u.deletedAt)
  // Always succeed visually for unknown emails (anti-enumeration), but only issue a token when known.
  if (!user || user.status === 'inactive') {
    return { issued: false as const, email: normalized }
  }
  const token = useAuthStore.getState().issuePasswordReset({ userId: user.id, email: user.email })
  commit({
    audit: [
      audit(user, 'users', 'password_reset_request', 'User', user.id, `Password reset requested for ${user.email}.`),
      ...data.audit,
    ],
    notifications: [
      notify(
        'Password reset ready',
        `${user.name}: open the reset link from the sign-in page (valid 30 minutes).`,
        'users',
        `/reset-password?token=${token.token}`,
        'info',
        'system',
      ),
      ...data.notifications,
    ],
  })
  return { issued: true as const, email: user.email, token: token.token, expiresAt: token.expiresAt }
}

export function inspectPasswordReset(token: string) {
  const row = useAuthStore.getState().peekPasswordReset(token)
  if (!row) return null
  const data = readDb()
  const user = data.users.find((u) => u.id === row.userId && !u.deletedAt)
  if (!user) return null
  return { token: row.token, email: row.email, name: user.name, expiresAt: row.expiresAt }
}

export function completePasswordReset(token: string, newPassword: string) {
  const rule = validatePassword(newPassword)
  if (rule) throw new ServiceError(rule)
  const consumed = useAuthStore.getState().consumePasswordReset(token)
  if (!consumed) throw new ServiceError('This reset link is invalid or has expired.')
  const data = readDb()
  const user = data.users.find((u) => u.id === consumed.userId && !u.deletedAt)
  if (!user) throw new ServiceError('User not found for this reset link.')
  if (user.status === 'inactive') throw new ServiceError('This user is inactive.')
  const at = nowIso()
  commit({
    users: data.users.map((u) =>
      u.id === user.id ? { ...u, password: newPassword, passwordUpdatedAt: at, status: u.status === 'invited' ? 'active' : u.status, updatedAt: at } : u,
    ),
    audit: [
      audit(user, 'users', 'password_reset_complete', 'User', user.id, `Password updated via reset link for ${user.email}.`),
      ...data.audit,
    ],
    notifications: [
      notify('Password updated', `${user.name} can sign in with the new password.`, 'users', '/login', 'success', 'system'),
      ...data.notifications,
    ],
  })
  useAuthStore.getState().clearRememberedDevice(user.id)
  if (useAuthStore.getState().session?.userId === user.id) {
    useAuthStore.getState().logout()
  }
  return { email: user.email }
}

export function verifyOtp(code: string, rememberDevice = false) {
  const auth = useAuthStore.getState()
  const session = auth.session
  if (!session) throw new ServiceError('Sign in before entering the code.')
  if (auth.otpAttempts >= 5) {
    auth.logout()
    throw new ServiceError('Too many attempts. Sign in again.')
  }
  if (!auth.otpExpiresAt || new Date(auth.otpExpiresAt).getTime() <= Date.now()) {
    throw new ServiceError('This code has expired. Resend a new code.')
  }
  if (code.trim() !== DEMO_OTP) {
    auth.failOtp()
    const left = 5 - useAuthStore.getState().otpAttempts
    if (left <= 0) {
      useAuthStore.getState().logout()
      throw new ServiceError('Too many attempts. Sign in again.')
    }
    throw new ServiceError(`Incorrect code. ${left} attempts left.`)
  }
  auth.verifyMfa({ rememberDevice })
  const data = readDb()
  const user = data.users.find((u) => u.id === session.userId)
  if (user) {
    commit({
      audit: [
        audit(user, 'settings', 'mfa', 'Session', session.token, rememberDevice ? 'OTP verified · device remembered for this browser.' : 'OTP verified.'),
        ...data.audit,
      ],
    })
  }
}

export function resendOtp() {
  const session = useAuthStore.getState().session
  if (!session || session.mfaVerified) throw new ServiceError('No pending verification.')
  useAuthStore.getState().issueOtp()
  const data = readDb()
  const user = data.users.find((u) => u.id === session.userId)
  if (user) {
    commit({
      audit: [audit(user, 'settings', 'otp_resend', 'Session', session.token, 'OTP resent (still 123456 — nothing was emailed).'), ...data.audit],
    })
  }
}

export function completeProfileSetup(input: { displayName: string; phone: string; preferredWarehouseId: string }) {
  const session = useAuthStore.getState().session
  if (!session?.mfaVerified) throw new ServiceError('Sign in first.')
  const data = readDb()
  const user = data.users.find((u) => u.id === session.userId)
  if (!user) throw new ServiceError('User not found.')
  const at = nowIso()
  commit({
    users: data.users.map((u) =>
      u.id === user.id
        ? {
            ...u,
            name: input.displayName.trim() || u.name,
            phone: input.phone.trim() || u.phone,
            warehouseIds: input.preferredWarehouseId ? [input.preferredWarehouseId, ...u.warehouseIds.filter((id) => id !== input.preferredWarehouseId)] : u.warehouseIds,
            updatedAt: at,
          }
        : u,
    ),
    audit: [audit(user, 'users', 'profile_setup', 'User', user.id, 'Completed lightweight profile setup.'), ...data.audit],
  })
  useAuthStore.getState().completeProfile()
  if (input.preferredWarehouseId) {
    useSettingsStore.getState().setWarehouseId(input.preferredWarehouseId)
  }
}

export function logout() {
  const session = useAuthStore.getState().session
  if (session?.userId) {
    const data = readDb()
    const user = data.users.find((u) => u.id === session.userId)
    if (user) {
      commit({
        audit: [audit(user, 'settings', 'logout', 'Session', session.token, `${user.name} signed out of the session.`), ...data.audit],
      })
    }
  }
  useAuthStore.getState().logout()
}

export function resetDemo() {
  const user = assertCan('settings', 'manage_settings')
  const fresh = resetDemoData()
  fresh.audit = [audit(user, 'settings', 'DEMO_RESET', 'Dataset', 'seed', 'Company data was restored.'), ...fresh.audit]
  useDomainStore.getState().replaceAll(fresh)
}

export function updateCompany(patch: Partial<DomainData['company']>) {
  const user = assertCan('settings', 'manage_settings')
  const data = readDb()
  const company = { ...data.company, ...patch }
  commit({
    company,
    audit: [
      audit(user, 'settings', 'update', 'Company', 'company', 'Company profile updated.', {
        previousValues: data.company,
        newValues: company,
      }),
      ...data.audit,
    ],
  })
}

export function updateTaxConfig(patch: Partial<DomainData['taxConfig']>) {
  const user = assertCan('settings', 'manage_settings')
  const data = readDb()
  const taxConfig = { ...data.taxConfig, ...patch, updatedAt: nowIso() }
  commit({
    taxConfig,
    audit: [
      audit(user, 'settings', 'update', 'TaxConfig', taxConfig.id, 'GST / tax settings updated.', {
        previousValues: data.taxConfig,
        newValues: taxConfig,
      }),
      ...data.audit,
    ],
  })
}

export function saveWorkspacePreferences(input: {
  timezone?: string
  dateFormat?: DateFormatPref
  numberLocale?: string
  taxInclusive?: boolean
  allowNegativeStock?: boolean
  allowOverReceive?: boolean
  reorderAlerts?: boolean
  adjustmentConfirmThreshold?: number
  warehouseId?: string
  logoDataUrl?: string | null
  notificationPrefs?: NotificationPrefs
}) {
  const user = assertCan('settings', 'manage_settings')
  const settings = useSettingsStore.getState()
  const previous = {
    timezone: settings.timezone,
    dateFormat: settings.dateFormat,
    numberLocale: settings.numberLocale,
    taxInclusive: settings.taxInclusive,
    allowNegativeStock: settings.allowNegativeStock,
    allowOverReceive: settings.allowOverReceive,
    reorderAlerts: settings.reorderAlerts,
    adjustmentConfirmThreshold: settings.adjustmentConfirmThreshold,
    warehouseId: settings.warehouseId,
    logoDataUrl: settings.logoDataUrl,
    notificationPrefs: settings.notificationPrefs,
  }
  settings.replacePreferences({
    ...(input.timezone != null ? { timezone: input.timezone } : {}),
    ...(input.dateFormat != null ? { dateFormat: input.dateFormat } : {}),
    ...(input.numberLocale != null ? { numberLocale: input.numberLocale } : {}),
    ...(input.taxInclusive != null ? { taxInclusive: input.taxInclusive } : {}),
    ...(input.allowNegativeStock != null ? { allowNegativeStock: input.allowNegativeStock } : {}),
    ...(input.allowOverReceive != null ? { allowOverReceive: input.allowOverReceive } : {}),
    ...(input.reorderAlerts != null ? { reorderAlerts: input.reorderAlerts } : {}),
    ...(input.adjustmentConfirmThreshold != null ? { adjustmentConfirmThreshold: input.adjustmentConfirmThreshold } : {}),
    ...(input.warehouseId != null ? { warehouseId: input.warehouseId } : {}),
    ...(input.logoDataUrl !== undefined ? { logoDataUrl: input.logoDataUrl } : {}),
    ...(input.notificationPrefs ? { notificationPrefs: input.notificationPrefs } : {}),
  })
  const next = useSettingsStore.getState()
  const data = readDb()
  commit({
    audit: [
      audit(user, 'settings', 'preferences', 'Settings', 'workspace', 'Workspace preferences saved.', {
        previousValues: previous,
        newValues: {
          timezone: next.timezone,
          dateFormat: next.dateFormat,
          numberLocale: next.numberLocale,
          taxInclusive: next.taxInclusive,
          allowNegativeStock: next.allowNegativeStock,
          allowOverReceive: next.allowOverReceive,
          reorderAlerts: next.reorderAlerts,
          adjustmentConfirmThreshold: next.adjustmentConfirmThreshold,
          warehouseId: next.warehouseId,
          logoDataUrl: next.logoDataUrl ? '[logo]' : null,
          notificationPrefs: next.notificationPrefs,
        },
      }),
      ...data.audit,
    ],
  })
}

export function exportAppStateJson() {
  const user = assertCan('settings', 'manage_settings')
  const data = readDb()
  const settings = useSettingsStore.getState()
  const payload = {
    format: 'stockflow-demo-export',
    version: SEED_VERSION,
    exportedAt: nowIso(),
    exportedBy: user.email,
    domain: {
      ...data,
      users: data.users.map((u) => ({ ...u, password: '[redacted]' })),
    },
    settings: {
      timezone: settings.timezone,
      dateFormat: settings.dateFormat,
      numberLocale: settings.numberLocale,
      currency: settings.currency,
      taxInclusive: settings.taxInclusive,
      allowNegativeStock: settings.allowNegativeStock,
      allowOverReceive: settings.allowOverReceive,
      reorderAlerts: settings.reorderAlerts,
      adjustmentConfirmThreshold: settings.adjustmentConfirmThreshold,
      warehouseId: settings.warehouseId,
      logoDataUrl: settings.logoDataUrl,
      notificationPrefs: settings.notificationPrefs,
      theme: settings.theme,
      density: settings.density,
    },
  }
  commit({
    audit: [audit(user, 'settings', 'export', 'Dataset', 'export', 'Exported company JSON snapshot.'), ...data.audit],
  })
  return JSON.stringify(payload, null, 2)
}

export function importAppStateJson(raw: string) {
  const user = assertCan('settings', 'manage_settings')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new ServiceError('Import file is not valid JSON.')
  }
  if (!parsed || typeof parsed !== 'object') throw new ServiceError('Import payload is empty.')
  const body = parsed as { format?: string; domain?: DomainData; settings?: Record<string, unknown> }
  if (body.format !== 'stockflow-demo-export' || !body.domain?.meta || !Array.isArray(body.domain.products) || !Array.isArray(body.domain.users)) {
    throw new ServiceError('Import rejected: not a STOCKFLOW export, or required collections are missing.')
  }
  if (body.domain.products.length < 1 || body.domain.warehouses?.length < 1) {
    throw new ServiceError('Import rejected: dataset looks incomplete.')
  }
  const imported: DomainData = {
    ...body.domain,
    users: body.domain.users.map((u) => ({
      ...u,
      password: !u.password || u.password === '[redacted]' ? DEMO_PASSWORD : u.password,
      passwordUpdatedAt: u.passwordUpdatedAt ?? null,
    })),
  }
  useDomainStore.getState().replaceAll(imported)
  if (body.settings) {
    useSettingsStore.getState().replacePreferences({
      timezone: typeof body.settings.timezone === 'string' ? body.settings.timezone : undefined,
      dateFormat: body.settings.dateFormat as DateFormatPref | undefined,
      numberLocale: typeof body.settings.numberLocale === 'string' ? body.settings.numberLocale : undefined,
      taxInclusive: typeof body.settings.taxInclusive === 'boolean' ? body.settings.taxInclusive : undefined,
      allowNegativeStock: typeof body.settings.allowNegativeStock === 'boolean' ? body.settings.allowNegativeStock : undefined,
      allowOverReceive: typeof body.settings.allowOverReceive === 'boolean' ? body.settings.allowOverReceive : undefined,
      reorderAlerts: typeof body.settings.reorderAlerts === 'boolean' ? body.settings.reorderAlerts : undefined,
      adjustmentConfirmThreshold:
        typeof body.settings.adjustmentConfirmThreshold === 'number' ? body.settings.adjustmentConfirmThreshold : undefined,
      warehouseId: typeof body.settings.warehouseId === 'string' ? body.settings.warehouseId : undefined,
      logoDataUrl: typeof body.settings.logoDataUrl === 'string' || body.settings.logoDataUrl === null ? (body.settings.logoDataUrl as string | null) : undefined,
      notificationPrefs: body.settings.notificationPrefs as NotificationPrefs | undefined,
      theme: body.settings.theme === 'dark' || body.settings.theme === 'light' ? body.settings.theme : undefined,
      density: body.settings.density === 'compact' || body.settings.density === 'comfortable' ? body.settings.density : undefined,
    })
  }
  const data = readDb()
  commit({
    audit: [audit(user, 'settings', 'import', 'Dataset', 'import', 'Imported company JSON snapshot.'), ...data.audit],
    notifications: [
      notify('Dataset imported', 'A validated STOCKFLOW export replaced the local company.', 'settings', '/app/settings', 'warning', 'system'),
      ...data.notifications,
    ],
  })
}

export interface ProductInput {
  sku: string
  name: string
  description: string
  categoryId: string
  brandId: string
  uomId: string
  barcode: string
  hsnCode: string
  gstRate: number
  tracking: TrackingMode
  trackExpiry?: boolean
  purchasePrice: number
  salePrice: number
  mrp?: number
  reorderLevel: number
  reorderQty: number
  minStock?: number
  maxStock?: number
  imageUrls?: string[]
  supplierIds?: string[]
  preferredSupplierId?: string | null
  status?: Product['status']
}

function nextSkuSuggestion(data: DomainData, prefix = 'SF-NEW') {
  let n = data.products.length + 1
  let sku = `${prefix}-${String(n).padStart(4, '0')}`
  while (data.products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && !p.deletedAt)) {
    n += 1
    sku = `${prefix}-${String(n).padStart(4, '0')}`
  }
  return sku
}

function nextBarcode(data: DomainData) {
  let n = 2000000000 + data.products.length
  let code = `890${String(n)}`
  while (data.products.some((p) => p.barcode === code && !p.deletedAt)) {
    n += 1
    code = `890${String(n)}`
  }
  return code
}

export function suggestProductSku(prefix?: string) {
  return nextSkuSuggestion(readDb(), prefix)
}

export function suggestProductBarcode() {
  return nextBarcode(readDb())
}

export function createProduct(input: ProductInput) {
  const user = assertCan('products', 'create')
  const data = readDb()
  const sku = input.sku.trim().toUpperCase()
  if (data.products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && !p.deletedAt)) throw new ServiceError('SKU already exists.')
  if (input.barcode && data.products.some((p) => p.barcode === input.barcode && !p.deletedAt)) throw new ServiceError('Barcode already exists.')
  const at = nowIso()
  const trackExpiry = input.trackExpiry ?? (input.tracking === 'batch' || input.tracking === 'batch_serial')
  const product: Product = {
    id: createId('prd'),
    sku,
    name: input.name.trim(),
    description: input.description.trim(),
    categoryId: input.categoryId,
    brandId: input.brandId,
    uomId: input.uomId,
    barcode: input.barcode.trim() || nextBarcode(data),
    qrPayload: `stockflow://sku/${sku}`,
    hsnCode: input.hsnCode.trim(),
    gstRate: input.gstRate,
    tracking: input.tracking,
    trackExpiry,
    purchasePrice: input.purchasePrice,
    salePrice: input.salePrice,
    mrp: input.mrp ?? round2(input.salePrice * 1.08),
    reorderLevel: input.reorderLevel,
    reorderQty: input.reorderQty,
    minStock: input.minStock ?? Math.min(input.reorderLevel, 10),
    maxStock: input.maxStock ?? Math.max(input.reorderLevel * 8, 100),
    imageUrls: input.imageUrls ?? [],
    supplierIds: input.supplierIds ?? [],
    preferredSupplierId: input.preferredSupplierId ?? input.supplierIds?.[0] ?? null,
    status: input.status ?? 'active',
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  }
  commit({
    products: [product, ...data.products],
    audit: [audit(user, 'products', 'create', 'Product', product.id, `Created ${product.sku}.`, { newValues: product }), ...data.audit],
  })
  return product
}

export function updateProduct(id: string, input: ProductInput) {
  const user = assertCan('products', 'edit')
  const data = readDb()
  const current = data.products.find((p) => p.id === id && !p.deletedAt)
  if (!current) throw new ServiceError('Product not found.')
  const sku = input.sku.trim().toUpperCase()
  if (data.products.some((p) => p.id !== id && p.sku.toLowerCase() === sku.toLowerCase() && !p.deletedAt)) throw new ServiceError('SKU already exists.')
  const at = nowIso()
  const next: Product = {
    ...current,
    ...input,
    sku,
    name: input.name.trim(),
    description: input.description.trim(),
    barcode: input.barcode.trim(),
    hsnCode: input.hsnCode.trim(),
    qrPayload: `stockflow://sku/${sku}`,
    trackExpiry: input.trackExpiry ?? (input.tracking === 'batch' || input.tracking === 'batch_serial'),
    mrp: input.mrp ?? current.mrp,
    minStock: input.minStock ?? current.minStock,
    maxStock: input.maxStock ?? current.maxStock,
    imageUrls: input.imageUrls ?? current.imageUrls,
    supplierIds: input.supplierIds ?? current.supplierIds,
    preferredSupplierId: input.preferredSupplierId !== undefined ? input.preferredSupplierId : current.preferredSupplierId,
    status: input.status ?? current.status,
    updatedAt: at,
  }
  commit({
    products: data.products.map((p) => (p.id === id ? next : p)),
    audit: [audit(user, 'products', 'update', 'Product', id, `Updated ${sku}.`, { previousValues: current, newValues: next }), ...data.audit],
  })
}

export function archiveProducts(ids: string[]) {
  const user = assertCan('products', 'delete')
  const data = readDb()
  const blocked = ids.filter((id) => data.balances.some((b) => b.productId === id && b.onHand > 0))
  if (blocked.length) throw new ServiceError('Archive is blocked while on-hand quantity remains.')
  const at = nowIso()
  commit({
    products: data.products.map((p) => (ids.includes(p.id) ? { ...p, deletedAt: at, status: 'inactive', updatedAt: at } : p)),
    audit: [audit(user, 'products', 'archive', 'Product', ids.join(','), `Archived ${ids.length} product(s).`), ...data.audit],
  })
}

export function bulkUpdateProducts(
  ids: string[],
  patch: Partial<Pick<Product, 'status' | 'categoryId' | 'brandId' | 'reorderLevel' | 'reorderQty' | 'gstRate'>>,
) {
  const user = assertCan('products', 'edit')
  if (!ids.length) throw new ServiceError('Select at least one product.')
  const data = readDb()
  const at = nowIso()
  commit({
    products: data.products.map((p) => (ids.includes(p.id) && !p.deletedAt ? { ...p, ...patch, updatedAt: at } : p)),
    audit: [audit(user, 'products', 'bulk_update', 'Product', ids.join(','), `Bulk updated ${ids.length} product(s).`, { newValues: patch }), ...data.audit],
  })
}

export function duplicateProduct(id: string) {
  assertCan('products', 'create')
  const data = readDb()
  const source = data.products.find((p) => p.id === id && !p.deletedAt)
  if (!source) throw new ServiceError('Product not found.')
  const sku = nextSkuSuggestion(data, `${source.sku}-COPY`.slice(0, 20))
  return createProduct({
    sku,
    name: `${source.name} (copy)`,
    description: source.description,
    categoryId: source.categoryId,
    brandId: source.brandId,
    uomId: source.uomId,
    barcode: nextBarcode(data),
    hsnCode: source.hsnCode,
    gstRate: source.gstRate,
    tracking: source.tracking,
    trackExpiry: source.trackExpiry,
    purchasePrice: source.purchasePrice,
    salePrice: source.salePrice,
    mrp: source.mrp,
    reorderLevel: source.reorderLevel,
    reorderQty: source.reorderQty,
    minStock: source.minStock,
    maxStock: source.maxStock,
    imageUrls: [...source.imageUrls],
    supplierIds: [...source.supplierIds],
    preferredSupplierId: source.preferredSupplierId,
    status: 'inactive',
  })
}

export function upsertProductVariant(input: {
  id?: string
  productId: string
  sku: string
  name: string
  attributes: Record<string, string>
}) {
  const user = assertCan('products', 'edit')
  const data = readDb()
  if (!data.products.some((p) => p.id === input.productId && !p.deletedAt)) throw new ServiceError('Product not found.')
  const sku = input.sku.trim().toUpperCase()
  if (data.variants.some((v) => v.sku.toLowerCase() === sku.toLowerCase() && v.id !== input.id && !v.deletedAt)) {
    throw new ServiceError('Variant SKU already exists.')
  }
  const at = nowIso()
  if (input.id) {
    commit({
      variants: data.variants.map((v) =>
        v.id === input.id ? { ...v, sku, name: input.name.trim(), attributes: input.attributes, updatedAt: at } : v,
      ),
      audit: [audit(user, 'products', 'variant_update', 'ProductVariant', input.id, `Updated variant ${sku}.`), ...data.audit],
    })
    return input.id
  }
  const row = {
    id: createId('var'),
    productId: input.productId,
    sku,
    name: input.name.trim(),
    attributes: input.attributes,
    status: 'active' as const,
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  }
  commit({
    variants: [row, ...data.variants],
    audit: [audit(user, 'products', 'variant_create', 'ProductVariant', row.id, `Added variant ${sku}.`), ...data.audit],
  })
  return row.id
}

export function importProductsFromRows(rows: Record<string, string | number>[]) {
  const user = assertCan('products', 'create')
  const data = readDb()
  let created = 0
  const errors: string[] = []
  const products = [...data.products]
  rows.forEach((row, index) => {
    try {
      const sku = String(row.SKU ?? row.sku ?? '').trim().toUpperCase()
      const name = String(row.Name ?? row.name ?? '').trim()
      if (!sku || !name) throw new Error('SKU and Name are required')
      if (products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && !p.deletedAt)) throw new Error(`Duplicate SKU ${sku}`)
      const categoryName = String(row.Category ?? row.category ?? '').trim()
      const brandName = String(row.Brand ?? row.brand ?? '').trim()
      const category = data.categories.find((c) => c.name.toLowerCase() === categoryName.toLowerCase()) ?? data.categories[0]
      const brand = data.brands.find((b) => b.name.toLowerCase() === brandName.toLowerCase()) ?? data.brands[0]
      if (!category || !brand) throw new Error('Category/brand missing in catalog')
      const purchasePrice = Number(row.Cost ?? row.purchasePrice ?? row.Purchase ?? 0)
      const salePrice = Number(row.Sale ?? row.salePrice ?? row.Price ?? purchasePrice)
      const at = nowIso()
      const product: Product = {
        id: createId('prd'),
        sku,
        name,
        description: String(row.Description ?? row.description ?? name),
        categoryId: category.id,
        brandId: brand.id,
        uomId: data.uoms[0]!.id,
        barcode: String(row.Barcode ?? row.barcode ?? nextBarcode({ ...data, products })),
        qrPayload: `stockflow://sku/${sku}`,
        hsnCode: String(row.HSN ?? row.hsnCode ?? '73181500'),
        gstRate: Number(row.GST ?? row.gstRate ?? 18),
        tracking: 'none',
        trackExpiry: false,
        purchasePrice: Number.isFinite(purchasePrice) ? purchasePrice : 0,
        salePrice: Number.isFinite(salePrice) ? salePrice : 0,
        mrp: Number(row.MRP ?? row.mrp ?? salePrice),
        reorderLevel: Number(row.ReorderLevel ?? row.reorderLevel ?? 18),
        reorderQty: Number(row.ReorderQty ?? row.reorderQty ?? 40),
        minStock: Number(row.MinStock ?? 10),
        maxStock: Number(row.MaxStock ?? 200),
        imageUrls: [],
        supplierIds: [],
        preferredSupplierId: null,
        status: 'active',
        createdAt: at,
        updatedAt: at,
        deletedAt: null,
      }
      products.unshift(product)
      created += 1
    } catch (err) {
      errors.push(`Row ${index + 1}: ${err instanceof Error ? err.message : 'Invalid row'}`)
    }
  })
  if (!created && errors.length) throw new ServiceError(errors.slice(0, 5).join(' · '))
  commit({
    products,
    audit: [
      audit(user, 'products', 'import', 'Product', 'import', `Imported ${created} product(s)${errors.length ? ` · ${errors.length} row error(s)` : ''}.`),
      ...data.audit,
    ],
  })
  return { created, errors }
}

export interface PartyInput {
  name: string
  gstin: string
  email: string
  phone: string
  contactName: string
  address1: string
  address2?: string
  city: string
  state: string
  stateCode: string
  pin: string
  paymentTerms: string
  creditLimit?: number
  category?: string
}

export function createParty(kind: 'suppliers' | 'customers', input: PartyInput) {
  const module = kind === 'suppliers' ? 'suppliers' : 'customers'
  const user = assertCan(module, 'create')
  const data = readDb()
  const at = nowIso()
  const list = data[kind]
  const row: Party = {
    id: createId(kind === 'suppliers' ? 'sup' : 'cus'),
    code: `${kind === 'suppliers' ? 'SUP' : 'CUS'}-${String(list.length + 1).padStart(3, '0')}`,
    name: input.name.trim(),
    gstin: input.gstin.trim().toUpperCase(),
    pan: input.gstin.trim().toUpperCase().slice(2, 12),
    email: input.email.trim(),
    phone: input.phone.trim(),
    contactName: input.contactName.trim(),
    address1: input.address1.trim(),
    address2: (input.address2 ?? '').trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    stateCode: input.stateCode.trim().toUpperCase(),
    pin: input.pin.trim(),
    paymentTerms: input.paymentTerms,
    creditLimit: Math.max(0, Number(input.creditLimit ?? 0)),
    category: (input.category ?? (kind === 'customers' ? 'Retail' : 'OEM')).trim() || 'General',
    documents:
      kind === 'suppliers'
        ? [{ id: createId('pdoc'), name: 'GST_Certificate.pdf', type: 'application/pdf', uploadedAt: at }]
        : [],
    status: 'active',
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  }
  commit({
    [kind]: [row, ...list],
    audit: [audit(user, module, 'create', kind, row.id, `Created ${row.name}.`), ...data.audit],
  })
  return row
}

export function updateParty(kind: 'suppliers' | 'customers', id: string, input: PartyInput) {
  const module = kind === 'suppliers' ? 'suppliers' : 'customers'
  const user = assertCan(module, 'edit')
  const data = readDb()
  const at = nowIso()
  commit({
    [kind]: data[kind].map((p) =>
      p.id === id
        ? {
            ...p,
            ...input,
            address2: (input.address2 ?? p.address2 ?? '').trim(),
            creditLimit: input.creditLimit != null ? Math.max(0, Number(input.creditLimit)) : p.creditLimit,
            category: input.category != null ? input.category.trim() || p.category : p.category,
            gstin: input.gstin.toUpperCase(),
            pan: input.gstin.toUpperCase().slice(2, 12),
            updatedAt: at,
          }
        : p,
    ),
    audit: [audit(user, module, 'update', kind, id, `Updated ${input.name}.`), ...data.audit],
  })
}

export function setPartyStatus(kind: 'suppliers' | 'customers', ids: string[], status: 'active' | 'inactive') {
  const module = kind === 'suppliers' ? 'suppliers' : 'customers'
  const user = assertCan(module, 'edit')
  const data = readDb()
  const at = nowIso()
  const set = new Set(ids)
  commit({
    [kind]: data[kind].map((p) => (set.has(p.id) ? { ...p, status, updatedAt: at } : p)),
    audit: [audit(user, module, 'status', kind, ids.join(','), `Marked ${ids.length} as ${status}.`), ...data.audit],
  })
}

export function postAdjustment(input: {
  warehouseId: string
  productId: string
  qtyDelta: number
  reasonCode: AdjustmentReasonCode
  notes?: string
  locationId?: string
}) {
  const user = assertCan('inventory', 'create')
  assertWarehouseAccess(input.warehouseId)
  if (!input.qtyDelta) throw new ServiceError('Enter a non-zero quantity.')
  if (!input.reasonCode) throw new ServiceError('Choose a reason code.')
  const data = readDb()
  const product = requireProduct(data, input.productId)
  const loc = input.locationId
    ? data.locations.find((l) => l.id === input.locationId && l.warehouseId === input.warehouseId)
    : pickLoc(data, input.warehouseId)
  if (!loc) throw new ServiceError('Choose a valid location in this warehouse.')
  const allowNegative = useSettingsStore.getState().allowNegativeStock
  const book = new StockBook(data.balances, data.ledger, { allowNegative })
  const { number, sequences } = allocate(data, 'ADJ')
  const id = createId('adj')
  const reasonText = input.notes?.trim() ? `${input.reasonCode}: ${input.notes.trim()}` : input.reasonCode
  const at = nowIso()
  const beforeAvailable = availableQty(data.balances, product.id)

  // Damage: reclassify available → damaged (on-hand unchanged). Other codes adjust on-hand.
  if (input.reasonCode === 'Damage') {
    const qty = Math.abs(input.qtyDelta)
    if (input.qtyDelta > 0) book.reclass(product.id, input.warehouseId, loc.id, 'damaged', qty, at, reasonText)
    else book.releaseBucket(product.id, input.warehouseId, loc.id, 'damaged', qty, at, reasonText)
  } else {
    book.delta({
      productId: product.id,
      warehouseId: input.warehouseId,
      locationId: loc.id,
      qtyDelta: input.qtyDelta,
      unitCost: product.purchasePrice,
      at,
      movementType: 'ADJUSTMENT',
      referenceType: 'ADJ',
      referenceId: id,
      note: reasonText,
    })
  }

  const afterAvailable = availableQty(book.balances, product.id)
  const notes: ReturnType<typeof notify>[] = [
    notify('Stock adjusted', `${product.sku} ${input.qtyDelta > 0 ? '+' : ''}${input.qtyDelta} · ${input.reasonCode} at ${loc.code}.`, 'inventory', '/app/inventory/adjustments', 'info'),
  ]
  if (beforeAvailable > product.reorderLevel && afterAvailable <= product.reorderLevel && afterAvailable > 0) {
    notes.push(notify('Low stock', `${product.sku} is at or below reorder (${product.reorderLevel}).`, 'inventory', '/app/inventory?view=low', 'warning', 'low_stock'))
  }
  if (beforeAvailable > 0 && afterAvailable <= 0) {
    notes.push(notify('Out of stock', `${product.sku} available quantity is now zero.`, 'inventory', '/app/inventory?view=out', 'danger', 'out_of_stock'))
  }
  const threshold = useSettingsStore.getState().adjustmentConfirmThreshold
  if (Math.abs(input.qtyDelta) >= threshold && threshold > 0) {
    notes.push(notify('Large adjustment', `${number} moved ${input.qtyDelta} units of ${product.sku}.`, 'inventory', '/app/inventory/adjustments', 'warning'))
  }

  commit({
    balances: book.balances,
    ledger: book.ledger,
    sequences,
    adjustments: [
      {
        id,
        number,
        warehouseId: input.warehouseId,
        status: 'posted',
        reason: reasonText,
        createdAt: at,
        postedAt: at,
        lines: [{ id: createId('adjl'), productId: product.id, locationId: loc.id, qtyDelta: input.qtyDelta, reason: reasonText }],
      },
      ...data.adjustments,
    ],
    audit: [audit(user, 'inventory', 'post', 'Adjustment', id, `${number} posted (${input.reasonCode}).`, { newValues: input }), ...data.audit],
    notifications: [...notes, ...data.notifications],
  })
  return id
}

/** Service-level reserve used by sales and manual inventory actions. */
export function reserveStock(input: {
  productId: string
  warehouseId: string
  locationId: string
  qty: number
  referenceType: 'SO' | 'TR' | 'ADJ'
  referenceId: string
}) {
  const user = assertCan('inventory', 'edit')
  if (input.qty <= 0) throw new ServiceError('Reserve quantity must be positive.')
  const data = readDb()
  const book = new StockBook(data.balances, data.ledger)
  book.reserve(input.productId, input.warehouseId, input.locationId, input.qty)
  const at = nowIso()
  const reservation = {
    id: createId('rsv'),
    productId: input.productId,
    warehouseId: input.warehouseId,
    locationId: input.locationId,
    batchId: null as string | null,
    qty: input.qty,
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    status: 'open' as const,
    createdAt: at,
    updatedAt: at,
  }
  commit({
    balances: book.balances,
    reservations: [reservation, ...data.reservations],
    audit: [audit(user, 'inventory', 'reserve', 'StockReservation', reservation.id, `Reserved ${input.qty}.`), ...data.audit],
  })
  return reservation.id
}

export function releaseStock(reservationId: string) {
  const user = assertCan('inventory', 'edit')
  const data = readDb()
  const row = data.reservations.find((r) => r.id === reservationId)
  if (!row) throw new ServiceError('Reservation not found.')
  if (row.status !== 'open') throw new ServiceError('Reservation is already closed.')
  const book = new StockBook(data.balances, data.ledger)
  book.release(row.productId, row.warehouseId, row.locationId, row.qty)
  const at = nowIso()
  commit({
    balances: book.balances,
    reservations: data.reservations.map((r) => (r.id === reservationId ? { ...r, status: 'released' as const, updatedAt: at } : r)),
    audit: [audit(user, 'inventory', 'release', 'StockReservation', reservationId, `Released ${row.qty}.`), ...data.audit],
  })
}

export function reclassStock(input: {
  productId: string
  warehouseId: string
  locationId: string
  field: 'damaged' | 'quarantined'
  qty: number
  release?: boolean
  note?: string
}) {
  const user = assertCan('inventory', 'edit')
  if (input.qty <= 0) throw new ServiceError('Quantity must be positive.')
  const data = readDb()
  const book = new StockBook(data.balances, data.ledger)
  const at = nowIso()
  const note = input.note?.trim() || (input.release ? `Release ${input.field}` : `Mark ${input.field}`)
  if (input.release) book.releaseBucket(input.productId, input.warehouseId, input.locationId, input.field, input.qty, at, note)
  else book.reclass(input.productId, input.warehouseId, input.locationId, input.field, input.qty, at, note)
  commit({
    balances: book.balances,
    ledger: book.ledger,
    audit: [audit(user, 'inventory', 'reclass', 'Balance', `${input.productId}:${input.locationId}`, note), ...data.audit],
  })
}

export function postCycleCount(id: string, counts: Record<string, number>) {
  const user = assertCan('inventory', 'edit')
  const data = readDb()
  const session = data.cycleCounts.find((c) => c.id === id)
  if (!session) throw new ServiceError('Cycle count not found.')
  if (session.status === 'posted') throw new ServiceError('This count is already posted.')
  const book = new StockBook(data.balances, data.ledger)
  const lines = session.lines.map((line) => {
    const counted = counts[line.id]
    if (counted == null || Number.isNaN(counted) || counted < 0) throw new ServiceError('Enter a counted quantity for every line.')
    const delta = round2(counted - line.systemQty)
    if (delta !== 0) {
      const product = requireProduct(data, line.productId)
      book.delta({
        productId: line.productId,
        warehouseId: session.warehouseId,
        locationId: line.locationId,
        qtyDelta: delta,
        unitCost: product.purchasePrice,
        at: nowIso(),
        movementType: 'CYCLE_COUNT',
        referenceType: 'CC',
        referenceId: session.id,
        note: `Count variance ${delta}`,
      })
    }
    return { ...line, countedQty: counted }
  })
  commit({
    balances: book.balances,
    ledger: book.ledger,
    cycleCounts: data.cycleCounts.map((c) => (c.id === id ? { ...c, status: 'posted' as const, postedAt: nowIso(), lines } : c)),
    audit: [audit(user, 'inventory', 'post', 'CycleCount', id, `${session.number} posted.`), ...data.audit],
    notifications: [notify('Cycle count posted', `${session.number} variances are now on the ledger.`, 'inventory', `/app/inventory/cycle-counts`, 'success'), ...data.notifications],
  })
}

export interface OrderDraft {
  partyId: string
  warehouseId: string
  notes: string
  lines: { productId: string; qty: number; unitPrice: number }[]
}

export function createPurchaseOrder(input: OrderDraft) {
  const user = assertCan('procurement', 'create')
  const data = readDb()
  const supplier = data.suppliers.find((s) => s.id === input.partyId && !s.deletedAt)
  if (!supplier) throw new ServiceError('Choose a supplier.')
  if (!input.lines.length) throw new ServiceError('Add at least one line.')
  const same = intra(data, supplier.stateCode)
  const lines = input.lines.map((line) => {
    if (line.qty <= 0) throw new ServiceError('Quantity must be positive.')
    return priceLine(requireProduct(data, line.productId), line.qty, line.unitPrice, same)
  })
  const { number, sequences } = allocate(data, 'PO')
  const id = createId('po')
  const at = nowIso()
  commit({
    sequences,
    purchaseOrders: [
      {
        id,
        number,
        supplierId: supplier.id,
        warehouseId: input.warehouseId,
        status: 'draft',
        orderDate: at,
        expectedDate: at,
        notes: input.notes,
        lines,
        ...sumLines(lines),
        createdAt: at,
        updatedAt: at,
      },
      ...data.purchaseOrders,
    ],
    audit: [audit(user, 'procurement', 'create', 'PurchaseOrder', id, `${number} drafted.`), ...data.audit],
  })
  return id
}

export function submitPurchaseOrder(id: string) {
  return movePo(id, 'submitted', 'edit', ['draft'])
}
export function approvePurchaseOrder(id: string) {
  return movePo(id, 'approved', 'approve', ['submitted'])
}
export function orderPurchaseOrder(id: string) {
  return movePo(id, 'ordered', 'edit', ['approved'])
}
export function rejectPurchaseOrder(id: string, reason?: string) {
  return movePo(id, 'rejected', 'approve', ['submitted'], reason)
}
export function cancelPurchaseOrder(id: string, reason?: string) {
  return movePo(id, 'cancelled', 'delete', ['draft', 'submitted', 'approved', 'ordered', 'partially_received'], reason)
}
export function closePurchaseOrder(id: string) {
  return movePo(id, 'closed', 'edit', ['received'])
}
export function reopenRejectedPurchaseOrder(id: string) {
  return movePo(id, 'draft', 'edit', ['rejected'])
}

export function updatePurchaseOrder(id: string, input: OrderDraft) {
  const user = assertCan('procurement', 'edit')
  const data = readDb()
  const po = data.purchaseOrders.find((p) => p.id === id)
  if (!po) throw new ServiceError('Purchase order not found.')
  if (po.status !== 'draft') throw new ServiceError('Only draft purchase orders can be revised.')
  const supplier = data.suppliers.find((s) => s.id === input.partyId && !s.deletedAt)
  if (!supplier) throw new ServiceError('Choose a supplier.')
  if (!input.lines.length) throw new ServiceError('Add at least one line.')
  const same = intra(data, supplier.stateCode)
  const lines = input.lines.map((line) => {
    if (line.qty <= 0) throw new ServiceError('Quantity must be positive.')
    return priceLine(requireProduct(data, line.productId), line.qty, line.unitPrice, same)
  })
  const at = nowIso()
  commit({
    purchaseOrders: data.purchaseOrders.map((p) =>
      p.id === id
        ? {
            ...p,
            supplierId: supplier.id,
            warehouseId: input.warehouseId,
            notes: input.notes,
            lines,
            ...sumLines(lines),
            updatedAt: at,
          }
        : p,
    ),
    audit: [audit(user, 'procurement', 'update', 'PurchaseOrder', id, `${po.number} revised.`), ...data.audit],
  })
}

function movePo(
  id: string,
  status: DomainData['purchaseOrders'][number]['status'],
  verb: 'edit' | 'approve' | 'delete',
  from: string[],
  reason?: string,
) {
  const user = assertCan('procurement', verb)
  const data = readDb()
  const po = data.purchaseOrders.find((p) => p.id === id)
  if (!po) throw new ServiceError('Purchase order not found.')
  if (!from.includes(po.status)) throw new ServiceError(`Cannot mark ${po.number} as ${status.replaceAll('_', ' ')} from ${po.status.replaceAll('_', ' ')}.`)
  assertTransition('purchase_order', po.status, status)
  const at = nowIso()
  const summary = reason?.trim() ? `${po.number} ${status.replaceAll('_', ' ')} · ${reason.trim()}` : `${po.number} ${status.replaceAll('_', ' ')}.`
  const tone = status === 'rejected' || status === 'cancelled' ? 'danger' : status === 'approved' || status === 'ordered' ? 'success' : 'info'
  const kind = status === 'submitted' ? 'pending_approval' : 'po_alert'
  commit({
    purchaseOrders: data.purchaseOrders.map((p) => (p.id === id ? { ...p, status, notes: reason?.trim() ? `${p.notes}\n${reason.trim()}`.trim() : p.notes, updatedAt: at } : p)),
    audit: [audit(user, 'procurement', status, 'PurchaseOrder', id, summary), ...data.audit],
    notifications: [notify(`PO ${status.replaceAll('_', ' ')}`, summary, 'procurement', `/app/procurement/orders/${id}`, tone, kind), ...data.notifications],
  })
}

export function receivePurchaseOrder(
  id: string,
  qtys: Record<string, number>,
  opts?: { locationId?: string; notes?: string; discrepancy?: 'none' | 'short' | 'over' | 'damage' },
) {
  const user = assertCan('procurement', 'edit')
  const data = readDb()
  const po = data.purchaseOrders.find((p) => p.id === id)
  if (!po) throw new ServiceError('Purchase order not found.')
  assertWarehouseAccess(po.warehouseId)
  // Ordered is the happy path; approved kept for seeded/demo docs awaiting Mark ordered.
  if (!['ordered', 'approved', 'partially_received'].includes(po.status)) {
    throw new ServiceError('Receive goods only on an ordered (or approved) purchase order.')
  }
  const loc = opts?.locationId
    ? data.locations.find((l) => l.id === opts.locationId && l.warehouseId === po.warehouseId)
    : recvLoc(data, po.warehouseId)
  if (!loc) throw new ServiceError('Choose a valid receiving location.')
  const allowOver = useSettingsStore.getState().allowOverReceive
  const book = new StockBook(data.balances, data.ledger)
  const { number, sequences } = allocate(data, 'GRN')
  const grnId = createId('grn')
  const grnLines: { id: string; productId: string; qty: number; unitCost: number }[] = []
  const discrepancy = opts?.discrepancy ?? 'none'
  const notes = opts?.notes?.trim() ?? ''
  const lines = po.lines.map((line) => {
    const remaining = round2(line.qty - line.receivedQty)
    const requested = Number(qtys[line.id] ?? 0)
    if (requested < 0) throw new ServiceError('Receive quantity cannot be negative.')
    if (!allowOver && requested - remaining > 0.001) {
      throw new ServiceError(`Cannot over-receive line — outstanding is ${remaining}. Enable over-receive in Settings to allow more.`)
    }
    const qty = allowOver ? requested : Math.min(remaining, requested)
    if (qty <= 0) return line
    const product = requireProduct(data, line.productId)
    book.receipt({
      productId: line.productId,
      warehouseId: po.warehouseId,
      locationId: loc.id,
      qty,
      unitCost: line.unitPrice,
      at: nowIso(),
      movementType: 'PURCHASE_RECEIPT',
      referenceType: 'GRN',
      referenceId: grnId,
      note: `Receipt ${number} for ${product.sku}`,
    })
    grnLines.push({ id: createId('grnl'), productId: line.productId, qty, unitCost: line.unitPrice })
    return { ...line, receivedQty: round2(line.receivedQty + qty) }
  })
  if (!grnLines.length) throw new ServiceError('Enter a receive quantity.')
  const nextStatus = lines.every((l) => l.receivedQty + 0.001 >= l.qty) ? 'received' : 'partially_received'
  if (po.status !== nextStatus) assertTransition('purchase_order', po.status === 'approved' ? 'ordered' : po.status, nextStatus)
  // When still on approved (seed), jump via ordered semantics without requiring a separate click for receive UX.
  const at = nowIso()
  const notesList = [
    notify('Goods received', `${number} increased on-hand at ${loc.code}.`, 'procurement', `/app/procurement/orders/${po.id}`, 'success', 'receiving'),
  ]
  if (discrepancy !== 'none') {
    notesList.push(
      notify('GRN discrepancy', `${number} flagged as ${discrepancy}${notes ? ` · ${notes}` : ''}.`, 'procurement', `/app/procurement/orders/${po.id}`, 'warning', 'receiving'),
    )
  }
  commit({
    balances: book.balances,
    ledger: book.ledger,
    sequences,
    purchaseOrders: data.purchaseOrders.map((p) => (p.id === id ? { ...p, lines, status: nextStatus, updatedAt: at } : p)),
    goodsReceipts: [
      {
        id: grnId,
        number,
        purchaseOrderId: po.id,
        warehouseId: po.warehouseId,
        locationId: loc.id,
        status: 'posted',
        receivedAt: at,
        notes,
        discrepancy,
        lines: grnLines,
      },
      ...data.goodsReceipts,
    ],
    audit: [audit(user, 'procurement', 'receive', 'GoodsReceipt', grnId, `${number} posted against ${po.number}.`), ...data.audit],
    notifications: [...notesList, ...data.notifications],
  })
  return grnId
}

export function createPurchaseInvoiceFromPo(poId: string) {
  const user = assertCan('procurement', 'edit')
  const data = readDb()
  const po = data.purchaseOrders.find((p) => p.id === poId)
  if (!po) throw new ServiceError('Purchase order not found.')
  if (!['received', 'closed', 'partially_received'].includes(po.status)) throw new ServiceError('Invoice after goods have been received.')
  if (data.invoices.some((inv) => inv.referenceType === 'PO' && inv.referenceId === poId)) {
    throw new ServiceError('A purchase invoice already exists for this PO.')
  }
  const { number, sequences } = allocate(data, 'INV')
  const invoiceId = createId('inv')
  const at = nowIso()
  commit({
    sequences,
    invoices: [
      {
        id: invoiceId,
        number,
        kind: 'purchase',
        partyId: po.supplierId,
        referenceType: 'PO',
        referenceId: po.id,
        status: 'open',
        issuedOn: at,
        dueOn: new Date(Date.now() + 30 * 86400000).toISOString(),
        taxable: po.subtotal,
        cgst: round2(po.lines.reduce((s, l) => s + l.cgst, 0)),
        sgst: round2(po.lines.reduce((s, l) => s + l.sgst, 0)),
        igst: round2(po.lines.reduce((s, l) => s + l.igst, 0)),
        total: po.grandTotal,
        paid: 0,
      },
      ...data.invoices,
    ],
    audit: [audit(user, 'procurement', 'invoice', 'Invoice', invoiceId, `${number} raised for ${po.number}.`), ...data.audit],
    notifications: [notify('Supplier invoice', `${number} is open against ${po.number}.`, 'finance', `/app/finance/invoices`, 'info'), ...data.notifications],
  })
  return invoiceId
}

export function recordPurchasePayment(invoiceId: string, amount: number, mode: 'NEFT' | 'RTGS' | 'UPI' | 'Cheque' = 'NEFT') {
  const user = assertFinancePay('purchase')
  const data = readDb()
  const inv = data.invoices.find((i) => i.id === invoiceId && i.kind === 'purchase')
  if (!inv) throw new ServiceError('Purchase invoice not found.')
  if (amount <= 0) throw new ServiceError('Payment amount must be positive.')
  const paid = round2(inv.paid + amount)
  if (paid - inv.total > 0.05) throw new ServiceError('Payment exceeds invoice total.')
  const status = paid + 0.05 >= inv.total ? 'paid' : 'partial'
  const { number, sequences } = allocate(data, 'PAY')
  const payId = createId('pay')
  const at = nowIso()
  commit({
    sequences,
    invoices: data.invoices.map((i) => (i.id === invoiceId ? { ...i, paid, status } : i)),
    payments: [{ id: payId, number, invoiceId, amount, mode, paidOn: at, reference: `SIM-${number}` }, ...data.payments],
    audit: [audit(user, 'finance', 'pay', 'Payment', payId, `${number} paid ${amount} on ${inv.number}.`), ...data.audit],
  })
  return payId
}

export function createRequisition(input: { warehouseId: string; notes: string; lines: { productId: string; qty: number }[]; neededBy?: string }) {
  const user = assertCan('procurement', 'create')
  const data = readDb()
  if (!data.warehouses.some((w) => w.id === input.warehouseId)) throw new ServiceError('Choose a warehouse.')
  if (!input.lines.length) throw new ServiceError('Add at least one line.')
  const { number, sequences } = allocate(data, 'PR')
  const id = createId('pr')
  const at = nowIso()
  commit({
    sequences,
    requisitions: [
      {
        id,
        number,
        warehouseId: input.warehouseId,
        status: 'submitted',
        neededBy: input.neededBy ?? at,
        notes: input.notes,
        lines: input.lines.map((l) => {
          if (l.qty <= 0) throw new ServiceError('Quantity must be positive.')
          requireProduct(data, l.productId)
          return { id: createId('prl'), productId: l.productId, qty: l.qty }
        }),
        purchaseOrderId: null,
        createdAt: at,
      },
      ...data.requisitions,
    ],
    audit: [audit(user, 'procurement', 'create', 'Requisition', id, `${number} submitted.`), ...data.audit],
  })
  return id
}

export function createSalesOrder(input: OrderDraft) {
  const user = assertCan('sales', 'create')
  const data = readDb()
  const customer = data.customers.find((c) => c.id === input.partyId && !c.deletedAt)
  if (!customer) throw new ServiceError('Choose a customer.')
  if (!input.lines.length) throw new ServiceError('Add at least one line.')
  const same = intra(data, customer.stateCode)
  const lines = input.lines.map((line) => {
    if (line.qty <= 0) throw new ServiceError('Quantity must be positive.')
    return priceLine(requireProduct(data, line.productId), line.qty, line.unitPrice, same)
  })
  const { number, sequences } = allocate(data, 'SO')
  const id = createId('so')
  const at = nowIso()
  commit({
    sequences,
    salesOrders: [
      {
        id,
        number,
        customerId: customer.id,
        warehouseId: input.warehouseId,
        status: 'draft',
        orderDate: at,
        promisedDate: at,
        notes: input.notes,
        lines,
        ...sumLines(lines),
        createdAt: at,
        updatedAt: at,
      },
      ...data.salesOrders,
    ],
    audit: [audit(user, 'sales', 'create', 'SalesOrder', id, `${number} drafted.`), ...data.audit],
  })
  return id
}

function setSo(id: string, status: DomainData['salesOrders'][number]['status'], verb: 'edit' | 'approve' | 'delete', from: string[]) {
  const user = assertCan('sales', verb)
  const data = readDb()
  const so = data.salesOrders.find((s) => s.id === id)
  if (!so) throw new ServiceError('Sales order not found.')
  if (!from.includes(so.status)) throw new ServiceError(`Cannot move ${so.number} from ${so.status}.`)
  assertTransition('sales_order', so.status, status)
  const at = nowIso()
  const tone = status === 'cancelled' ? 'danger' : status === 'confirmed' || status === 'delivered' || status === 'closed' ? 'success' : 'info'
  commit({
    salesOrders: data.salesOrders.map((s) => (s.id === id ? { ...s, status, updatedAt: at } : s)),
    audit: [audit(user, 'sales', status, 'SalesOrder', id, `${so.number} ${status}.`), ...data.audit],
    notifications: [notify(`SO ${status}`, `${so.number} is now ${status.replaceAll('_', ' ')}.`, 'sales', `/app/sales/orders/${id}`, tone, 'so_alert'), ...data.notifications],
  })
}

export function confirmSalesOrder(id: string) {
  const data = readDb()
  const so = data.salesOrders.find((s) => s.id === id)
  if (!so) throw new ServiceError('Sales order not found.')
  const customer = data.customers.find((c) => c.id === so.customerId)
  if (customer && customer.creditLimit > 0) {
    const openOrders = data.salesOrders
      .filter((o) => o.customerId === customer.id && !['cancelled', 'closed', 'draft'].includes(o.status))
      .reduce((s, o) => s + o.grandTotal, 0)
    const outstandingInv = data.invoices
      .filter((i) => i.kind === 'sales' && i.partyId === customer.id && i.status !== 'paid' && i.status !== 'void')
      .reduce((s, i) => s + Math.max(0, i.total - i.paid), 0)
    if (openOrders + outstandingInv + so.grandTotal > customer.creditLimit + 0.05) {
      throw new ServiceError(`Customer credit limit ₹${customer.creditLimit.toLocaleString('en-IN')} would be exceeded.`)
    }
  }
  setSo(id, 'confirmed', 'approve', ['draft'])
}

export function updateSalesOrder(id: string, input: OrderDraft) {
  const user = assertCan('sales', 'edit')
  const data = readDb()
  const so = data.salesOrders.find((s) => s.id === id)
  if (!so) throw new ServiceError('Sales order not found.')
  if (so.status !== 'draft') throw new ServiceError('Only draft sales orders can be revised.')
  const customer = data.customers.find((c) => c.id === input.partyId && !c.deletedAt)
  if (!customer) throw new ServiceError('Choose a customer.')
  if (!input.lines.length) throw new ServiceError('Add at least one line.')
  const same = intra(data, customer.stateCode)
  const lines = input.lines.map((line) => {
    if (line.qty <= 0) throw new ServiceError('Quantity must be positive.')
    return priceLine(requireProduct(data, line.productId), line.qty, line.unitPrice, same)
  })
  const at = nowIso()
  commit({
    salesOrders: data.salesOrders.map((s) =>
      s.id === id
        ? { ...s, customerId: customer.id, warehouseId: input.warehouseId, notes: input.notes, lines, ...sumLines(lines), updatedAt: at }
        : s,
    ),
    audit: [audit(user, 'sales', 'update', 'SalesOrder', id, `${so.number} revised.`), ...data.audit],
  })
}

export function reserveSalesOrder(id: string) {
  const user = assertCan('sales', 'edit')
  const data = readDb()
  const so = data.salesOrders.find((s) => s.id === id)
  if (!so) throw new ServiceError('Sales order not found.')
  if (so.status !== 'confirmed') throw new ServiceError('Reserve stock only after the order is confirmed.')
  assertTransition('sales_order', so.status, 'reserved')
  const loc = pickLoc(data, so.warehouseId)
  const book = new StockBook(data.balances, data.ledger)
  const at = nowIso()
  let reservations
  try {
    reservations = so.lines.map((line) => {
      book.reserve(line.productId, so.warehouseId, loc.id, line.qty)
      return {
        id: createId('rsv'),
        productId: line.productId,
        warehouseId: so.warehouseId,
        locationId: loc.id,
        batchId: null as string | null,
        qty: line.qty,
        referenceType: 'SO' as const,
        referenceId: so.id,
        status: 'open' as const,
        createdAt: at,
        updatedAt: at,
      }
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Insufficient available stock.'
    throw new ServiceError(msg)
  }
  commit({
    balances: book.balances,
    reservations: [...reservations, ...data.reservations],
    salesOrders: data.salesOrders.map((s) => (s.id === id ? { ...s, status: 'reserved', updatedAt: at } : s)),
    audit: [audit(user, 'sales', 'reserve', 'SalesOrder', id, `${so.number} stock reserved at ${loc.code}.`), ...data.audit],
    notifications: [notify('Stock reserved', `${so.number} is allocated and no longer available to promise.`, 'sales', `/app/sales/orders/${id}`, 'info', 'so_alert'), ...data.notifications],
  })
}

export function progressSalesOrder(id: string, status: 'picking' | 'packed') {
  const from = status === 'picking' ? ['reserved'] : ['picking']
  setSo(id, status, 'edit', from)
}

export function shipSalesOrder(id: string, opts?: { carrier?: string; awb?: string }) {
  const user = assertCan('sales', 'edit')
  const data = readDb()
  const so = data.salesOrders.find((s) => s.id === id)
  if (!so) throw new ServiceError('Sales order not found.')
  if (so.status !== 'packed') throw new ServiceError('Pack the order before shipping.')
  assertTransition('sales_order', so.status, 'shipped')
  const loc = pickLoc(data, so.warehouseId)
  const book = new StockBook(data.balances, data.ledger)
  const { number, sequences } = allocate(data, 'SHP')
  const shpId = createId('shp')
  so.lines.forEach((line) => {
    book.ship({
      productId: line.productId,
      warehouseId: so.warehouseId,
      locationId: loc.id,
      qty: line.qty,
      at: nowIso(),
      referenceType: 'SO',
      referenceId: so.id,
      note: `Shipment ${number}`,
    })
  })
  const lines = so.lines.map((l) => ({ ...l, shippedQty: l.qty }))
  const at = nowIso()
  const carrier = opts?.carrier?.trim() || 'Delhivery'
  const awb = opts?.awb?.trim() || `AWB${Date.now().toString().slice(-8)}`
  const wh = data.warehouses.find((w) => w.id === so.warehouseId)
  commit({
    balances: book.balances,
    ledger: book.ledger,
    sequences,
    reservations: data.reservations.map((r) =>
      r.referenceType === 'SO' && r.referenceId === id && r.status === 'open' ? { ...r, status: 'consumed' as const, updatedAt: at } : r,
    ),
    salesOrders: data.salesOrders.map((s) => (s.id === id ? { ...s, status: 'shipped', lines, updatedAt: at } : s)),
    shipments: [
      {
        id: shpId,
        number,
        salesOrderId: so.id,
        warehouseId: so.warehouseId,
        status: 'shipped' as const,
        shippedAt: at,
        carrier,
        awb,
        events: [
          { id: createId('se'), at, label: 'Picked up', location: wh?.city ?? loc.code },
          { id: createId('se'), at, label: 'In transit', location: 'Origin hub' },
        ],
        lines: lines.map((l) => ({ id: createId('shpl'), productId: l.productId, qty: l.qty })),
      },
      ...data.shipments,
    ],
    audit: [audit(user, 'sales', 'ship', 'Shipment', shpId, `${number} issued stock for ${so.number} · ${carrier} ${awb}.`), ...data.audit],
    notifications: [notify('Order shipped', `${so.number} left ${loc.code}. On-hand was reduced once.`, 'sales', `/app/sales/orders/${id}`, 'success', 'so_alert'), ...data.notifications],
  })
}

export function deliverSalesOrder(id: string) {
  const user = assertCan('sales', 'edit')
  const data = readDb()
  const so = data.salesOrders.find((s) => s.id === id)
  if (!so) throw new ServiceError('Sales order not found.')
  if (so.status !== 'shipped') throw new ServiceError('Deliver a shipped order.')
  assertTransition('sales_order', so.status, 'delivered')
  const { number, sequences } = allocate(data, 'INV')
  const invoiceId = createId('inv')
  const at = nowIso()
  const customer = data.customers.find((c) => c.id === so.customerId)
  commit({
    sequences,
    salesOrders: data.salesOrders.map((s) => (s.id === id ? { ...s, status: 'delivered', updatedAt: at } : s)),
    shipments: data.shipments.map((s) =>
      s.salesOrderId === id
        ? {
            ...s,
            status: 'delivered' as const,
            events: [
              ...s.events,
              { id: createId('se'), at, label: 'Delivered', location: customer?.city ?? 'Destination' },
            ],
          }
        : s,
    ),
    invoices: [
      {
        id: invoiceId,
        number,
        kind: 'sales',
        partyId: so.customerId,
        referenceType: 'SO',
        referenceId: so.id,
        status: 'open',
        issuedOn: at,
        dueOn: new Date(Date.now() + 30 * 86400000).toISOString(),
        taxable: so.subtotal,
        cgst: round2(so.lines.reduce((s, l) => s + l.cgst, 0)),
        sgst: round2(so.lines.reduce((s, l) => s + l.sgst, 0)),
        igst: round2(so.lines.reduce((s, l) => s + l.igst, 0)),
        total: so.grandTotal,
        paid: 0,
      },
      ...data.invoices,
    ],
    audit: [audit(user, 'sales', 'deliver', 'SalesOrder', id, `${so.number} delivered. Invoice ${number} raised.`), ...data.audit],
    notifications: [notify('Invoice raised', `${number} is open for ${so.number}.`, 'finance', `/app/finance/invoices/${invoiceId}`, 'success'), ...data.notifications],
  })
  return invoiceId
}

export function closeSalesOrder(id: string) {
  setSo(id, 'closed', 'edit', ['delivered'])
}

export function simulateSalesRefund(invoiceId: string, amount?: number) {
  const user = assertCan('sales', 'edit')
  const data = readDb()
  const inv = data.invoices.find((i) => i.id === invoiceId && i.kind === 'sales')
  if (!inv) throw new ServiceError('Sales invoice not found.')
  if (inv.paid <= 0 && inv.status === 'open') {
    // Credit note style: mark void with zero paid exposure for demo
    commit({
      invoices: data.invoices.map((i) => (i.id === invoiceId ? { ...i, status: 'void' as const } : i)),
      audit: [audit(user, 'sales', 'refund', 'Invoice', invoiceId, `${inv.number} voided (refund).`), ...data.audit],
      notifications: [notify('Refund recorded', `${inv.number} marked void.`, 'finance', `/app/finance/invoices/${invoiceId}`, 'warning'), ...data.notifications],
    })
    return
  }
  const refund = amount != null ? amount : inv.paid
  if (refund <= 0) throw new ServiceError('Nothing to refund.')
  if (refund - inv.paid > 0.05) throw new ServiceError('Refund exceeds paid amount.')
  const paid = round2(inv.paid - refund)
  const status = paid <= 0.05 ? 'void' : paid + 0.05 >= inv.total ? 'paid' : 'partial'
  commit({
    invoices: data.invoices.map((i) => (i.id === invoiceId ? { ...i, paid, status } : i)),
    audit: [audit(user, 'sales', 'refund', 'Invoice', invoiceId, `${inv.number} refund ${refund}.`), ...data.audit],
    notifications: [notify('Refund recorded', `${inv.number} refunded ${refund}.`, 'finance', `/app/finance/invoices/${invoiceId}`, 'warning'), ...data.notifications],
  })
}

export function recordSalesPayment(invoiceId: string, amount: number, mode: 'NEFT' | 'RTGS' | 'UPI' | 'Cheque' = 'UPI') {
  const user = assertFinancePay('sales')
  const data = readDb()
  const inv = data.invoices.find((i) => i.id === invoiceId && i.kind === 'sales')
  if (!inv) throw new ServiceError('Sales invoice not found.')
  if (amount <= 0) throw new ServiceError('Payment amount must be positive.')
  const paid = round2(inv.paid + amount)
  if (paid - inv.total > 0.05) throw new ServiceError('Payment exceeds invoice total.')
  const status = paid + 0.05 >= inv.total ? 'paid' : 'partial'
  const { number, sequences } = allocate(data, 'PAY')
  const payId = createId('pay')
  const at = nowIso()
  commit({
    sequences,
    invoices: data.invoices.map((i) => (i.id === invoiceId ? { ...i, paid, status } : i)),
    payments: [{ id: payId, number, invoiceId, amount, mode, paidOn: at, reference: `SIM-${number}` }, ...data.payments],
    audit: [audit(user, 'sales', 'pay', 'Payment', payId, `${number} paid ${amount} on ${inv.number}.`), ...data.audit],
  })
  return payId
}

export function cancelSalesOrder(id: string) {
  const user = assertCan('sales', 'delete')
  const data = readDb()
  const so = data.salesOrders.find((s) => s.id === id)
  if (!so) throw new ServiceError('Sales order not found.')
  if (['shipped', 'delivered', 'closed', 'cancelled'].includes(so.status)) throw new ServiceError('Shipped orders cannot be cancelled.')
  assertTransition('sales_order', so.status, 'cancelled')
  const book = new StockBook(data.balances, data.ledger)
  const at = nowIso()
  if (['reserved', 'picking', 'packed'].includes(so.status)) {
    const loc = pickLoc(data, so.warehouseId)
    so.lines.forEach((line) => book.release(line.productId, so.warehouseId, loc.id, line.qty))
  }
  commit({
    balances: book.balances,
    reservations: data.reservations.map((r) =>
      r.referenceType === 'SO' && r.referenceId === id && r.status === 'open' ? { ...r, status: 'released' as const, updatedAt: at } : r,
    ),
    salesOrders: data.salesOrders.map((s) => (s.id === id ? { ...s, status: 'cancelled', updatedAt: at } : s)),
    audit: [audit(user, 'sales', 'cancel', 'SalesOrder', id, `${so.number} cancelled.`), ...data.audit],
    notifications: [notify('SO cancelled', `${so.number} cancelled; reservations released.`, 'sales', `/app/sales/orders/${id}`, 'warning', 'so_alert'), ...data.notifications],
  })
}

export interface TransferDraft {
  fromWarehouseId: string
  toWarehouseId: string
  notes: string
  lines: { productId: string; qty: number }[]
  fromLocationId?: string
  toLocationId?: string
}

/**
 * In-transit model: qty lives on the transfer document (`inTransitQty`), not a second on-hand balance.
 * Dispatch issues source on-hand; receive receipts destination; discrepancy write-off posts SCRAP ledger without destination receipt.
 */
export function createTransfer(input: TransferDraft) {
  const user = assertCan('transfers', 'create')
  assertWarehouseAccess(input.fromWarehouseId)
  assertWarehouseAccess(input.toWarehouseId)
  if (input.fromWarehouseId === input.toWarehouseId) throw new ServiceError('Choose two different warehouses.')
  if (!input.lines.length) throw new ServiceError('Add at least one line.')
  const data = readDb()
  const from = input.fromLocationId
    ? data.locations.find((l) => l.id === input.fromLocationId && l.warehouseId === input.fromWarehouseId)
    : pickLoc(data, input.fromWarehouseId)
  const to = input.toLocationId
    ? data.locations.find((l) => l.id === input.toLocationId && l.warehouseId === input.toWarehouseId)
    : pickLoc(data, input.toWarehouseId)
  if (!from || !to) throw new ServiceError('Choose valid source and destination locations.')
  const book = new StockBook(data.balances, data.ledger)
  const lines = input.lines.map((line) => {
    if (line.qty <= 0) throw new ServiceError('Quantity must be positive.')
    const product = requireProduct(data, line.productId)
    const available = book.availableAt(product.id, input.fromWarehouseId, from.id)
    if (available + 0.001 < line.qty) {
      throw new ServiceError(`${product.sku} available is ${available} at source — cannot request ${line.qty}.`)
    }
    return { id: createId('trl'), productId: line.productId, qty: line.qty, inTransitQty: 0, receivedQty: 0, unitCost: product.purchasePrice }
  })
  const { number, sequences } = allocate(data, 'TR')
  const id = createId('tr')
  const at = nowIso()
  commit({
    sequences,
    transfers: [
      {
        id,
        number,
        fromWarehouseId: input.fromWarehouseId,
        toWarehouseId: input.toWarehouseId,
        fromLocationId: from.id,
        toLocationId: to.id,
        status: 'requested',
        requestedAt: at,
        notes: input.notes,
        discrepancy: 'none',
        discrepancyNotes: '',
        updatedAt: at,
        lines,
      },
      ...data.transfers,
    ],
    audit: [audit(user, 'transfers', 'create', 'Transfer', id, `${number} requested.`), ...data.audit],
    notifications: [notify('Transfer requested', `${number} awaits approval.`, 'transfers', `/app/transfers/${id}`, 'info', 'transfer_alert'), ...data.notifications],
  })
  return id
}

export function approveTransfer(id: string) {
  moveTransfer(id, 'approved', 'approve', ['requested'])
}
export function rejectTransfer(id: string) {
  moveTransfer(id, 'rejected', 'approve', ['requested'])
}

function moveTransfer(id: string, status: 'approved' | 'rejected' | 'cancelled', verb: 'approve' | 'delete', from: string[], reason?: string) {
  const user = assertCan('transfers', verb)
  const data = readDb()
  const tr = data.transfers.find((t) => t.id === id)
  if (!tr) throw new ServiceError('Transfer not found.')
  if (!from.includes(tr.status)) throw new ServiceError(`Cannot ${status} ${tr.number} from ${tr.status}.`)
  assertTransition('transfer', tr.status, status)
  const at = nowIso()
  const summary = reason?.trim() ? `${tr.number} ${status} · ${reason.trim()}` : `${tr.number} ${status}.`
  commit({
    transfers: data.transfers.map((t) =>
      t.id === id ? { ...t, status, notes: reason?.trim() ? `${t.notes}\n${reason.trim()}`.trim() : t.notes, updatedAt: at } : t,
    ),
    audit: [audit(user, 'transfers', status, 'Transfer', id, summary), ...data.audit],
    notifications: [
      notify(`Transfer ${status}`, summary, 'transfers', `/app/transfers/${id}`, status === 'rejected' || status === 'cancelled' ? 'danger' : 'info', 'transfer_alert'),
      ...data.notifications,
    ],
  })
}

export function cancelTransferRequest(id: string, reason?: string) {
  return moveTransfer(id, 'cancelled', 'delete', ['requested', 'approved', 'rejected'], reason)
}

export function dispatchTransfer(id: string) {
  const user = assertCan('transfers', 'edit')
  const data = readDb()
  const tr = data.transfers.find((t) => t.id === id)
  if (!tr) throw new ServiceError('Transfer not found.')
  if (tr.status !== 'approved') throw new ServiceError('Dispatch an approved transfer.')
  assertTransition('transfer', tr.status, 'in_transit')
  const book = new StockBook(data.balances, data.ledger)
  const at = nowIso()
  try {
    tr.lines.forEach((line) => {
      book.issue({
        productId: line.productId,
        warehouseId: tr.fromWarehouseId,
        locationId: tr.fromLocationId,
        qty: line.qty,
        at,
        movementType: 'TRANSFER_OUT',
        referenceType: 'TR',
        referenceId: tr.id,
        note: `Dispatch ${tr.number}`,
      })
    })
  } catch (err) {
    throw new ServiceError(err instanceof Error ? err.message : 'Insufficient source stock to dispatch.')
  }
  const lines = tr.lines.map((l) => ({ ...l, inTransitQty: l.qty, receivedQty: 0 }))
  commit({
    balances: book.balances,
    ledger: book.ledger,
    transfers: data.transfers.map((t) => (t.id === id ? { ...t, status: 'in_transit', lines, updatedAt: at } : t)),
    audit: [audit(user, 'transfers', 'dispatch', 'Transfer', id, `${tr.number} left the source. Stock is in transit, not at the destination.`), ...data.audit],
    notifications: [
      notify('Transfer in transit', `${tr.number} is in transit. Destination on-hand is unchanged until receipt.`, 'transfers', `/app/transfers/${id}`, 'info', 'transfer_alert'),
      ...data.notifications,
    ],
  })
}

export function receiveTransfer(id: string, qtys: Record<string, number>, opts?: { toLocationId?: string }) {
  const user = assertCan('transfers', 'edit')
  const data = readDb()
  const tr = data.transfers.find((t) => t.id === id)
  if (!tr) throw new ServiceError('Transfer not found.')
  if (tr.status !== 'in_transit' && tr.status !== 'partially_received') throw new ServiceError('Receive an in-transit transfer.')
  const toLoc = opts?.toLocationId
    ? data.locations.find((l) => l.id === opts.toLocationId && l.warehouseId === tr.toWarehouseId)
    : data.locations.find((l) => l.id === tr.toLocationId)
  if (!toLoc) throw new ServiceError('Choose a valid destination location.')
  const book = new StockBook(data.balances, data.ledger)
  const at = nowIso()
  let moved = false
  const lines = tr.lines.map((line) => {
    const requested = Number(qtys[line.id] ?? 0)
    if (requested < 0) throw new ServiceError('Receive quantity cannot be negative.')
    const qty = Math.min(line.inTransitQty, requested)
    if (qty <= 0) return line
    moved = true
    book.receipt({
      productId: line.productId,
      warehouseId: tr.toWarehouseId,
      locationId: toLoc.id,
      qty,
      unitCost: line.unitCost,
      at,
      movementType: 'TRANSFER_IN',
      referenceType: 'TR',
      referenceId: tr.id,
      note: `Receive ${tr.number}`,
    })
    return { ...line, inTransitQty: round2(line.inTransitQty - qty), receivedQty: round2(line.receivedQty + qty) }
  })
  if (!moved) throw new ServiceError('Enter a receive quantity for at least one line.')
  const done = lines.every((l) => l.inTransitQty <= 0.001)
  const status = done ? 'received' : 'partially_received'
  if (tr.status !== status) assertTransition('transfer', tr.status, status)
  commit({
    balances: book.balances,
    ledger: book.ledger,
    transfers: data.transfers.map((t) =>
      t.id === id ? { ...t, status, toLocationId: toLoc.id, lines, updatedAt: at } : t,
    ),
    audit: [audit(user, 'transfers', 'receive', 'Transfer', id, `${tr.number} received into destination stock.`), ...data.audit],
    notifications: [
      notify(done ? 'Transfer received' : 'Partial receipt', `${tr.number} is ${status.replaceAll('_', ' ')}.`, 'transfers', `/app/transfers/${id}`, 'success', 'transfer_alert'),
      ...data.notifications,
    ],
  })
}

/** Write off remaining in-transit qty (short/damage) without destination receipt — never duplicates stock. */
export function closeTransferDiscrepancy(
  id: string,
  input: { kind: 'short' | 'damage'; notes: string; lostByLine?: Record<string, number> },
) {
  const user = assertCan('transfers', 'edit')
  const data = readDb()
  const tr = data.transfers.find((t) => t.id === id)
  if (!tr) throw new ServiceError('Transfer not found.')
  if (tr.status !== 'in_transit' && tr.status !== 'partially_received') {
    throw new ServiceError('File discrepancy only while stock remains in transit.')
  }
  assertTransition('transfer', tr.status, 'discrepancy')
  const book = new StockBook(data.balances, data.ledger)
  const at = nowIso()
  let wroteOff = 0
  const lines = tr.lines.map((line) => {
    const lost = input.lostByLine?.[line.id] != null ? Number(input.lostByLine[line.id]) : line.inTransitQty
    if (lost < 0) throw new ServiceError('Lost quantity cannot be negative.')
    const qty = Math.min(line.inTransitQty, lost)
    if (qty <= 0) return line
    wroteOff += qty
    book.ledger.push({
      id: createId('led'),
      at,
      productId: line.productId,
      warehouseId: tr.fromWarehouseId,
      locationId: tr.fromLocationId,
      batchId: null,
      movementType: input.kind === 'damage' ? 'DAMAGE' : 'SCRAP',
      qty: -qty,
      unitCost: line.unitCost,
      referenceType: 'TR',
      referenceId: tr.id,
      note: `Transit ${input.kind} on ${tr.number}`,
    })
    return { ...line, inTransitQty: round2(line.inTransitQty - qty) }
  })
  if (wroteOff <= 0) throw new ServiceError('Nothing in transit to write off.')
  if (lines.some((l) => l.inTransitQty > 0.001)) {
    throw new ServiceError('Clear or write off all remaining in-transit quantity before closing discrepancy.')
  }
  const notes = input.notes.trim() || `Transit ${input.kind} write-off`
  commit({
    balances: book.balances,
    ledger: book.ledger,
    transfers: data.transfers.map((t) =>
      t.id === id
        ? {
            ...t,
            status: 'discrepancy' as const,
            discrepancy: input.kind,
            discrepancyNotes: notes,
            lines,
            updatedAt: at,
          }
        : t,
    ),
    audit: [audit(user, 'transfers', 'discrepancy', 'Transfer', id, `${tr.number} closed with ${input.kind} · wrote off ${wroteOff}.`), ...data.audit],
    notifications: [
      notify('Transfer discrepancy', `${tr.number}: ${notes}`, 'transfers', `/app/transfers/${id}`, 'warning', 'transfer_alert'),
      ...data.notifications,
    ],
  })
}

export function createBatch(input: {
  productId: string
  code: string
  qty: number
  manufacturedOn: string
  expiresOn: string
  warehouseId: string
  locationId?: string | null
  supplierBatchRef?: string
}) {
  const user = assertCan('batch_serial', 'create')
  const data = readDb()
  const product = requireProduct(data, input.productId)
  if (product.tracking !== 'batch' && product.tracking !== 'batch_serial') {
    throw new ServiceError('Product is not flagged for batch tracking.')
  }
  const code = input.code.trim()
  if (!code) throw new ServiceError('Batch / lot code is required.')
  if (input.qty <= 0) throw new ServiceError('Quantity must be positive.')
  if (data.batches.some((b) => b.productId === product.id && b.code.toLowerCase() === code.toLowerCase())) {
    throw new ServiceError('Lot code already exists for this SKU.')
  }
  const warehouse = data.warehouses.find((w) => w.id === input.warehouseId)
  if (!warehouse) throw new ServiceError('Warehouse not found.')
  const locationId = input.locationId ?? pickLoc(data, warehouse.id).id
  const location = data.locations.find((l) => l.id === locationId && l.warehouseId === warehouse.id)
  if (!location) throw new ServiceError('Location must belong to the warehouse.')
  const expired = new Date(input.expiresOn).getTime() < Date.now()
  const id = createId('bat')
  commit({
    batches: [
      {
        id,
        productId: product.id,
        code,
        manufacturedOn: input.manufacturedOn,
        expiresOn: input.expiresOn,
        qty: round2(input.qty),
        warehouseId: warehouse.id,
        locationId,
        supplierBatchRef: (input.supplierBatchRef ?? '').trim(),
        status: expired ? 'expired' : 'released',
      },
      ...data.batches,
    ],
    audit: [audit(user, 'batch_serial', 'create', 'Batch', id, `Lot ${code} · ${product.sku}.`), ...data.audit],
    notifications: expired
      ? [notify('Batch expired on create', `${code} for ${product.sku} is already past expiry.`, 'batch_serial', '/app/batches', 'warning', 'system'), ...data.notifications]
      : data.notifications,
  })
  return id
}

export function createSerial(input: { productId: string; serial: string; warehouseId: string }) {
  const user = assertCan('batch_serial', 'create')
  const data = readDb()
  const product = requireProduct(data, input.productId)
  if (product.tracking !== 'serial' && product.tracking !== 'batch_serial') {
    throw new ServiceError('Product is not flagged for serial tracking.')
  }
  const serial = input.serial.trim().toUpperCase()
  if (!serial) throw new ServiceError('Serial number is required.')
  if (data.serials.some((s) => s.serial.toLowerCase() === serial.toLowerCase())) {
    throw new ServiceError('Serial number must be unique.')
  }
  if (!data.warehouses.some((w) => w.id === input.warehouseId)) throw new ServiceError('Warehouse not found.')
  const id = createId('ser')
  const at = nowIso()
  commit({
    serials: [
      {
        id,
        productId: product.id,
        serial,
        warehouseId: input.warehouseId,
        status: 'in_stock',
        history: [{ id: createId('sh'), at, label: 'Registered', referenceType: 'SERIAL', referenceId: id }],
      },
      ...data.serials,
    ],
    audit: [audit(user, 'batch_serial', 'create', 'Serial', id, `${serial} · ${product.sku}.`), ...data.audit],
  })
  return id
}

export function recallBatch(id: string, reason: string) {
  const user = assertCan('batch_serial', 'edit')
  const data = readDb()
  const batch = data.batches.find((b) => b.id === id)
  if (!batch) throw new ServiceError('Batch not found.')
  if (batch.status === 'recalled' || batch.status === 'consumed') throw new ServiceError('Batch cannot be recalled in its current status.')
  const note = reason.trim() || 'Quality recall'
  const at = nowIso()
  const product = data.products.find((p) => p.id === batch.productId)
  commit({
    batches: data.batches.map((b) => (b.id === id ? { ...b, status: 'recalled' as const } : b)),
    serials: data.serials.map((s) =>
      s.productId === batch.productId && (s.status === 'in_stock' || s.status === 'reserved')
        ? {
            ...s,
            status: 'recalled' as const,
            history: [{ id: createId('sh'), at, label: `Recall · ${note}`, referenceType: 'BATCH', referenceId: batch.id }, ...s.history],
          }
        : s,
    ),
    audit: [audit(user, 'batch_serial', 'recall', 'Batch', id, `${batch.code} recalled · ${note}.`), ...data.audit],
    notifications: [
      notify('Lot recalled', `Lot ${batch.code}${product ? ` · ${product.sku}` : ''} flagged recalled.`, 'batch_serial', '/app/batches', 'danger', 'system'),
      ...data.notifications,
    ],
  })
}

export function recallSerial(id: string, reason: string) {
  const user = assertCan('batch_serial', 'edit')
  const data = readDb()
  const serial = data.serials.find((s) => s.id === id)
  if (!serial) throw new ServiceError('Serial not found.')
  if (serial.status === 'recalled') throw new ServiceError('Serial is already recalled.')
  const note = reason.trim() || 'Unit recall'
  const at = nowIso()
  commit({
    serials: data.serials.map((s) =>
      s.id === id
        ? {
            ...s,
            status: 'recalled' as const,
            history: [{ id: createId('sh'), at, label: `Recall · ${note}`, referenceType: 'SERIAL', referenceId: id }, ...s.history],
          }
        : s,
    ),
    audit: [audit(user, 'batch_serial', 'recall', 'Serial', id, `${serial.serial} recalled · ${note}.`), ...data.audit],
    notifications: [notify('Serial recall', `${serial.serial} flagged recalled.`, 'batch_serial', '/app/serials', 'warning', 'system'), ...data.notifications],
  })
}

export function createReturn(input: {
  kind: 'customer' | 'supplier'
  partyId: string
  warehouseId: string
  referenceId: string
  reason: string
  productId: string
  qty: number
}) {
  const user = assertCan('returns', 'create')
  if (input.qty <= 0) throw new ServiceError('Quantity must be positive.')
  const reason = input.reason.trim()
  if (!reason) throw new ServiceError('Return reason is required.')
  const data = readDb()
  const product = requireProduct(data, input.productId)
  if (!data.warehouses.some((w) => w.id === input.warehouseId)) throw new ServiceError('Warehouse not found.')
  const { number, sequences } = allocate(data, 'RMA')
  const id = createId('rma')
  commit({
    sequences,
    returns: [
      {
        id,
        number,
        kind: input.kind,
        status: 'requested',
        partyId: input.partyId,
        warehouseId: input.warehouseId,
        referenceType: input.kind === 'customer' ? 'SO' : 'PO',
        referenceId: input.referenceId,
        reason,
        inspectionNotes: '',
        disposition: null,
        refundStatus: 'none',
        replacementSimulated: false,
        createdAt: nowIso(),
        lines: [
          {
            id: createId('rmal'),
            productId: product.id,
            qty: input.qty,
            unitPrice: input.kind === 'customer' ? product.salePrice : product.purchasePrice,
          },
        ],
      },
      ...data.returns,
    ],
    audit: [audit(user, 'returns', 'create', 'Return', id, `${number} requested.`), ...data.audit],
    notifications: [notify('Return requested', `${number} · ${reason}`, 'returns', `/app/returns/${id}`, 'info'), ...data.notifications],
  })
  return id
}

export function approveReturn(id: string) {
  const user = assertCan('returns', 'approve')
  const data = readDb()
  const row = data.returns.find((r) => r.id === id)
  if (!row) throw new ServiceError('Return not found.')
  assertTransition('return', row.status, 'approved')
  commit({
    returns: data.returns.map((r) => (r.id === id ? { ...r, status: 'approved' } : r)),
    audit: [audit(user, 'returns', 'approve', 'Return', id, `${row.number} approved.`), ...data.audit],
  })
}

export function rejectReturn(id: string) {
  const user = assertCan('returns', 'approve')
  const data = readDb()
  const row = data.returns.find((r) => r.id === id)
  if (!row) throw new ServiceError('Return not found.')
  assertTransition('return', row.status, 'rejected')
  commit({
    returns: data.returns.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r)),
    audit: [audit(user, 'returns', 'reject', 'Return', id, `${row.number} rejected.`), ...data.audit],
    notifications: [notify('Return rejected', `${row.number} was rejected.`, 'returns', `/app/returns/${id}`, 'warning'), ...data.notifications],
  })
}

export function inspectReturn(id: string, notes: string) {
  const user = assertCan('returns', 'edit')
  const data = readDb()
  const row = data.returns.find((r) => r.id === id)
  if (!row) throw new ServiceError('Return not found.')
  if (row.status !== 'approved' && row.status !== 'requested') {
    throw new ServiceError('Inspection is only available before stock posting.')
  }
  const inspectionNotes = notes.trim()
  if (!inspectionNotes) throw new ServiceError('Inspection notes are required.')
  commit({
    returns: data.returns.map((r) => (r.id === id ? { ...r, inspectionNotes } : r)),
    audit: [audit(user, 'returns', 'inspect', 'Return', id, `${row.number} inspected.`), ...data.audit],
  })
}

export function receiveReturn(
  id: string,
  input: { disposition: 'restock' | 'damaged' | 'quarantine'; inspectionNotes?: string } = { disposition: 'restock' },
) {
  const user = assertCan('returns', 'edit')
  const data = readDb()
  const row = data.returns.find((r) => r.id === id)
  if (!row) throw new ServiceError('Return not found.')
  assertTransition('return', row.status, 'received')
  const disposition = input.disposition
  const inspectionNotes = (input.inspectionNotes ?? row.inspectionNotes).trim() || row.inspectionNotes || 'Received without extra notes.'
  const book = new StockBook(data.balances, data.ledger)
  const loc = row.kind === 'customer' ? pickLoc(data, row.warehouseId) : recvLoc(data, row.warehouseId)
  const at = nowIso()
  row.lines.forEach((line) => {
    if (row.kind === 'customer') {
      book.receipt({
        productId: line.productId,
        warehouseId: row.warehouseId,
        locationId: loc.id,
        qty: line.qty,
        unitCost: line.unitPrice,
        at,
        movementType: 'SALES_RETURN',
        referenceType: 'RMA',
        referenceId: row.id,
        note: `${disposition} · ${row.number}`,
      })
      if (disposition === 'damaged') book.reclass(line.productId, row.warehouseId, loc.id, 'damaged', line.qty, at, `Return ${row.number} damaged`)
      if (disposition === 'quarantine') book.reclass(line.productId, row.warehouseId, loc.id, 'quarantined', line.qty, at, `Return ${row.number} quarantine`)
    } else {
      book.issue({
        productId: line.productId,
        warehouseId: row.warehouseId,
        locationId: loc.id,
        qty: line.qty,
        at,
        movementType: 'PURCHASE_RETURN',
        referenceType: 'RMA',
        referenceId: row.id,
        note: `Return to supplier ${row.number}`,
      })
    }
  })
  commit({
    balances: book.balances,
    ledger: book.ledger,
    returns: data.returns.map((r) =>
      r.id === id ? { ...r, status: 'received' as const, disposition, inspectionNotes } : r,
    ),
    audit: [
      audit(user, 'returns', 'receive', 'Return', id, `${row.number} posted · disposition ${disposition}.`),
      ...data.audit,
    ],
    notifications: [
      notify('Return posted', `${row.number} · ${disposition}.`, 'returns', `/app/returns/${id}`, 'success'),
      ...data.notifications,
    ],
  })
}

export function simulateReturnRefund(id: string) {
  const user = assertCan('returns', 'edit')
  const data = readDb()
  const row = data.returns.find((r) => r.id === id)
  if (!row) throw new ServiceError('Return not found.')
  if (row.status !== 'received' && row.status !== 'closed') throw new ServiceError('Receive the return before simulating a refund.')
  if (row.kind !== 'customer') throw new ServiceError('Refunds apply to customer returns.')
  if (row.refundStatus !== 'none') throw new ServiceError('Refund already recorded.')
  commit({
    returns: data.returns.map((r) => (r.id === id ? { ...r, refundStatus: 'simulated' as const } : r)),
    audit: [audit(user, 'returns', 'refund', 'Return', id, `${row.number} refund recorded.`), ...data.audit],
    notifications: [notify('Refund recorded', `${row.number} credit memo issued.`, 'returns', `/app/returns/${id}`, 'info'), ...data.notifications],
  })
}

export function simulateReturnReplacement(id: string) {
  const user = assertCan('returns', 'edit')
  const data = readDb()
  const row = data.returns.find((r) => r.id === id)
  if (!row) throw new ServiceError('Return not found.')
  if (row.status !== 'received' && row.status !== 'closed') throw new ServiceError('Receive the return before simulating a replacement.')
  if (row.kind !== 'customer') throw new ServiceError('Replacements apply to customer returns.')
  if (row.replacementSimulated) throw new ServiceError('Replacement already issued.')
  commit({
    returns: data.returns.map((r) => (r.id === id ? { ...r, replacementSimulated: true } : r)),
    audit: [audit(user, 'returns', 'replacement', 'Return', id, `${row.number} replacement issued.`), ...data.audit],
    notifications: [
      notify('Replacement issued', `${row.number} replacement shipment flagged.`, 'returns', `/app/returns/${id}`, 'info'),
      ...data.notifications,
    ],
  })
}

export function closeReturn(id: string) {
  const user = assertCan('returns', 'edit')
  const data = readDb()
  const row = data.returns.find((r) => r.id === id)
  if (!row) throw new ServiceError('Return not found.')
  assertTransition('return', row.status, 'closed')
  commit({
    returns: data.returns.map((r) => (r.id === id ? { ...r, status: 'closed' } : r)),
    audit: [audit(user, 'returns', 'close', 'Return', id, `${row.number} closed.`), ...data.audit],
  })
}

export function recordScan(code: string, mode: string = 'lookup') {
  const user = assertCan('barcode', 'create')
  const data = readDb()
  const trimmed = code.trim()
  if (!trimmed) throw new ServiceError('Enter a code to scan.')
  const product = data.products.find(
    (p) =>
      !p.deletedAt &&
      (p.barcode === trimmed || p.sku.toLowerCase() === trimmed.toLowerCase() || p.qrPayload === trimmed),
  )
  const location = data.locations.find((l) => l.code.toLowerCase() === trimmed.toLowerCase())
  const result = product
    ? `Matched ${product.sku} · ${product.name}`
    : location
      ? `Location ${location.code}`
      : 'No match in the catalog'
  const event = {
    id: createId('scn'),
    at: nowIso(),
    userId: user.id,
    code: trimmed,
    result: mode !== 'lookup' ? `${result} · mode ${mode}` : result,
    productId: product?.id ?? null,
    locationId: location?.id ?? null,
  }
  commit({
    scans: [event, ...data.scans],
    audit: [audit(user, 'barcode', 'scan', 'Scan', event.id, `${event.result}`), ...data.audit],
  })
  return event
}

export function markNotificationRead(id: string) {
  const user = assertCan('notifications', 'edit')
  const data = readDb()
  commit({
    notifications: data.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    audit: [audit(user, 'notifications', 'read', 'Notification', id, 'Marked read.'), ...data.audit].slice(0, 400),
  })
}

export function markAllNotificationsRead() {
  const user = assertCan('notifications', 'edit')
  const data = readDb()
  commit({
    notifications: data.notifications.map((n) => ({ ...n, read: true })),
    audit: [audit(user, 'notifications', 'read', 'Notification', 'all', 'Marked all notifications read.'), ...data.audit],
  })
}

export function dismissNotification(id: string) {
  const user = assertCan('notifications', 'delete')
  const data = readDb()
  commit({
    notifications: data.notifications.filter((n) => n.id !== id),
    audit: [audit(user, 'notifications', 'dismiss', 'Notification', id, 'Dismissed a notification.'), ...data.audit],
  })
}

export function inviteUser(input: {
  name: string
  email: string
  password: string
  roleKey: User['roleKey']
  phone: string
  department?: string
  title?: string
  warehouseIds?: string[]
  activate?: boolean
}) {
  const user = assertCan('users', 'create')
  const data = readDb()
  const email = input.email.trim().toLowerCase()
  if (data.users.some((u) => u.email.toLowerCase() === email && !u.deletedAt)) throw new ServiceError('That email is already on the team.')
  const rule = validatePassword(input.password)
  if (rule) throw new ServiceError(rule)
  const at = nowIso()
  const activate = input.activate !== false
  const row: User = {
    id: createId('usr'),
    email,
    password: input.password,
    name: input.name.trim(),
    roleKey: input.roleKey,
    roleName: ROLE_LABEL[input.roleKey],
    title: input.title?.trim() || ROLE_LABEL[input.roleKey],
    phone: input.phone.trim(),
    department: input.department?.trim() || 'Operations',
    warehouseIds: input.warehouseIds?.length ? input.warehouseIds : data.warehouses.map((w) => w.id),
    mfaEnabled: true,
    status: activate ? 'active' : 'invited',
    lastLoginAt: null,
    passwordUpdatedAt: at,
    createdAt: at,
    updatedAt: at,
    deletedAt: null,
  }
  commit({
    users: [row, ...data.users],
    audit: [
      audit(user, 'users', 'create', 'User', row.id, `Created ${row.email} as ${row.roleName} (${row.status}).`, {
        newValues: { ...row, password: '[set]' },
      }),
      ...data.audit,
    ],
    notifications: [
      notify(
        activate ? 'User ready to sign in' : 'Teammate invited',
        `${row.name} · ${row.email} · ${row.roleName}`,
        'users',
        `/app/users/${row.id}`,
        'success',
        'system',
      ),
      ...data.notifications,
    ],
  })
  return row.id
}

export function updateUser(
  id: string,
  patch: Partial<Pick<User, 'name' | 'email' | 'phone' | 'department' | 'title' | 'roleKey' | 'warehouseIds' | 'mfaEnabled'>>,
) {
  const actor = assertCan('users', 'edit')
  const data = readDb()
  const existing = data.users.find((u) => u.id === id && !u.deletedAt)
  if (!existing) throw new ServiceError('User not found.')
  const nextEmail = patch.email?.trim().toLowerCase()
  if (nextEmail && nextEmail !== existing.email) {
    if (data.users.some((u) => u.id !== id && !u.deletedAt && u.email.toLowerCase() === nextEmail)) {
      throw new ServiceError('That email is already assigned to another user.')
    }
  }
  const next: User = {
    ...existing,
    ...patch,
    email: nextEmail ?? existing.email,
    roleKey: patch.roleKey ?? existing.roleKey,
    roleName: patch.roleKey ? ROLE_LABEL[patch.roleKey] : existing.roleName,
    updatedAt: nowIso(),
  }
  commit({
    users: data.users.map((u) => (u.id === id ? next : u)),
    audit: [
      audit(actor, 'users', 'update', 'User', id, `Updated profile for ${next.email}.`, {
        previousValues: { ...existing, password: '[hidden]' },
        newValues: { ...next, password: '[hidden]' },
      }),
      ...data.audit,
    ],
  })
}

export function setUserPassword(id: string, password: string) {
  const actor = assertCan('users', 'edit')
  const rule = validatePassword(password)
  if (rule) throw new ServiceError(rule)
  const data = readDb()
  const existing = data.users.find((u) => u.id === id && !u.deletedAt)
  if (!existing) throw new ServiceError('User not found.')
  const at = nowIso()
  commit({
    users: data.users.map((u) =>
      u.id === id
        ? {
            ...u,
            password,
            passwordUpdatedAt: at,
            status: u.status === 'invited' ? 'active' : u.status,
            updatedAt: at,
          }
        : u,
    ),
    audit: [audit(actor, 'users', 'password_set', 'User', id, `Password set for ${existing.email} by ${actor.email}.`), ...data.audit],
    notifications: [
      notify('Credentials updated', `${existing.name} can sign in with the new password.`, 'users', `/app/users/${id}`, 'success', 'system'),
      ...data.notifications,
    ],
  })
  useAuthStore.getState().clearRememberedDevice(id)
}

export function setUserStatus(id: string, status: User['status']) {
  const user = assertCan('users', 'edit')
  if (id === user.id && status !== 'active') throw new ServiceError('You cannot deactivate your own session.')
  const data = readDb()
  const target = data.users.find((u) => u.id === id)
  if (!target) throw new ServiceError('User not found.')
  commit({
    users: data.users.map((u) => (u.id === id ? { ...u, status, updatedAt: nowIso() } : u)),
    audit: [
      audit(user, 'users', 'status', 'User', id, `Status set to ${status}.`, {
        previousValues: { status: target.status },
        newValues: { status },
      }),
      ...data.audit,
    ],
    notifications: [
      notify(
        status === 'active' ? 'User activated' : 'User deactivated',
        `${target.name} is now ${status}.`,
        'users',
        `/app/users/${id}`,
        status === 'active' ? 'success' : 'warning',
        'system',
      ),
      ...data.notifications,
    ],
  })
}

export function bulkSetUserStatus(ids: string[], status: User['status']) {
  ids.forEach((id) => setUserStatus(id, status))
}

/** Admin issues a one-time reset link for a user (same token store as forgot-password). */
export function adminIssuePasswordReset(userId: string) {
  const actor = assertCan('users', 'edit')
  const data = readDb()
  const target = data.users.find((u) => u.id === userId && !u.deletedAt)
  if (!target) throw new ServiceError('User not found.')
  if (target.status === 'inactive') throw new ServiceError('Activate the user before issuing a reset.')
  const token = useAuthStore.getState().issuePasswordReset({ userId: target.id, email: target.email })
  commit({
    audit: [
      audit(actor, 'users', 'password_reset_issue', 'User', userId, `Admin issued password reset for ${target.email}.`),
      ...data.audit,
    ],
    notifications: [
      notify(
        'Reset link issued',
        `Open reset for ${target.email} (30 min).`,
        'users',
        `/reset-password?token=${token.token}`,
        'info',
        'system',
      ),
      ...data.notifications,
    ],
  })
  return { token: token.token, email: target.email, expiresAt: token.expiresAt }
}

/** @deprecated Prefer setUserPassword / adminIssuePasswordReset */
export function simulatePasswordReset(userId: string) {
  return adminIssuePasswordReset(userId)
}

export function listSimulatedSessions() {
  const data = readDb()
  const auth = useAuthStore.getState()
  return data.users
    .filter((u) => u.status === 'active' && !u.deletedAt)
    .slice(0, 12)
    .map((u) => ({
      userId: u.id,
      name: u.name,
      email: u.email,
      roleName: u.roleName,
      lastLoginAt: u.lastLoginAt,
      activeNow: auth.session?.userId === u.id && auth.session.mfaVerified,
      remembered: auth.rememberedDevices.some((d) => d.userId === u.id),
    }))
}

export function forceLogoutSimulation(userId: string) {
  const actor = assertCan('users', 'edit')
  const data = readDb()
  const target = data.users.find((u) => u.id === userId)
  if (!target) throw new ServiceError('User not found.')
  useAuthStore.getState().clearRememberedDevice(userId)
  if (useAuthStore.getState().session?.userId === userId) {
    useAuthStore.getState().logout()
  }
  commit({
    audit: [audit(actor, 'users', 'force_logout', 'User', userId, `Forced logout for ${target.email}.`), ...data.audit],
  })
}

export function saveNotificationPreferences(prefs: NotificationPrefs) {
  const user = assertCan('notifications', 'edit')
  const previous = useSettingsStore.getState().notificationPrefs
  useSettingsStore.getState().setNotificationPrefs(prefs)
  const data = readDb()
  commit({
    audit: [
      audit(user, 'notifications', 'preferences', 'Settings', 'notificationPrefs', 'Updated notification preferences.', {
        previousValues: previous,
        newValues: prefs,
      }),
      ...data.audit,
    ],
  })
}

export type { NotificationKind, RoleKey }

export interface WarehouseInput {
  name: string
  code: string
  city: string
  state: string
  stateCode: string
  pin: string
  address1: string
  phone?: string
  type?: import('@/types').WarehouseType
  capacityUnits?: number
  managerUserId?: string | null
  isDefault?: boolean
  gstin?: string
  status?: 'active' | 'inactive'
}

export function createWarehouse(input: WarehouseInput) {
  const user = assertCan('warehouses', 'create')
  const data = readDb()
  if (data.warehouses.some((w) => w.code.toLowerCase() === input.code.toLowerCase() && !w.deletedAt)) {
    throw new ServiceError('Warehouse code already exists.')
  }
  const at = nowIso()
  const id = createId('wh')
  const code = input.code.trim().toUpperCase()
  const zoneId = createId('zn')
  const locId = createId('loc')
  const isDefault = Boolean(input.isDefault)
  commit({
    warehouses: [
      {
        id,
        code,
        name: input.name.trim(),
        type: input.type ?? 'regional',
        gstin: input.gstin?.trim() || data.company.gstin,
        address1: input.address1,
        city: input.city,
        state: input.state,
        stateCode: input.stateCode.toUpperCase(),
        pin: input.pin,
        phone: input.phone?.trim() || data.company.phone,
        capacityUnits: input.capacityUnits ?? 5000,
        managerUserId: input.managerUserId ?? null,
        isDefault,
        status: input.status ?? 'active',
        createdAt: at,
        updatedAt: at,
        deletedAt: null,
      },
      ...(isDefault ? data.warehouses.map((w) => ({ ...w, isDefault: false })) : data.warehouses),
    ],
    zones: [...data.zones, { id: zoneId, warehouseId: id, code: 'PCK', name: 'Pick face', kind: 'pick' as const }],
    locations: [
      ...data.locations,
      {
        id: locId,
        warehouseId: id,
        zoneId,
        code: `${code}-PCK-A01`,
        name: 'Pick face A01',
        aisle: 'A',
        rack: '1',
        shelf: '1',
        bin: '01',
        capacityUnits: 250,
        status: 'active' as const,
      },
    ],
    audit: [audit(user, 'warehouses', 'create', 'Warehouse', id, `Opened ${input.name}.`), ...data.audit],
  })
  if (isDefault) useSettingsStore.getState().setWarehouseId(id)
  return id
}

export function updateWarehouse(id: string, input: WarehouseInput) {
  const user = assertCan('warehouses', 'edit')
  const data = readDb()
  const current = data.warehouses.find((w) => w.id === id && !w.deletedAt)
  if (!current) throw new ServiceError('Warehouse not found.')
  const code = input.code.trim().toUpperCase()
  if (data.warehouses.some((w) => w.id !== id && w.code.toLowerCase() === code.toLowerCase() && !w.deletedAt)) {
    throw new ServiceError('Warehouse code already exists.')
  }
  const isDefault = Boolean(input.isDefault)
  const next = {
    ...current,
    code,
    name: input.name.trim(),
    type: input.type ?? current.type,
    gstin: input.gstin?.trim() || current.gstin,
    address1: input.address1,
    city: input.city,
    state: input.state,
    stateCode: input.stateCode.toUpperCase(),
    pin: input.pin,
    phone: input.phone?.trim() || current.phone,
    capacityUnits: input.capacityUnits ?? current.capacityUnits,
    managerUserId: input.managerUserId !== undefined ? input.managerUserId : current.managerUserId,
    isDefault: isDefault || current.isDefault,
    status: input.status ?? current.status,
    updatedAt: nowIso(),
  }
  commit({
    warehouses: data.warehouses.map((w) => {
      if (w.id === id) return next
      if (isDefault) return { ...w, isDefault: false }
      return w
    }),
    audit: [audit(user, 'warehouses', 'update', 'Warehouse', id, `Updated ${next.name}.`, { previousValues: current, newValues: next }), ...data.audit],
  })
  if (isDefault) useSettingsStore.getState().setWarehouseId(id)
}

export function setWarehouseStatus(id: string, status: 'active' | 'inactive') {
  const user = assertCan('warehouses', 'edit')
  const data = readDb()
  const current = data.warehouses.find((w) => w.id === id && !w.deletedAt)
  if (!current) throw new ServiceError('Warehouse not found.')
  if (status === 'inactive' && current.isDefault) throw new ServiceError('Set another default warehouse before deactivating this one.')
  commit({
    warehouses: data.warehouses.map((w) => (w.id === id ? { ...w, status, updatedAt: nowIso() } : w)),
    audit: [audit(user, 'warehouses', 'status', 'Warehouse', id, `Status set to ${status}.`), ...data.audit],
  })
}

export function createZone(input: { warehouseId: string; code: string; name: string; kind: 'receiving' | 'bulk' | 'pick' }) {
  const user = assertCan('warehouses', 'create')
  const data = readDb()
  if (!data.warehouses.some((w) => w.id === input.warehouseId && !w.deletedAt)) throw new ServiceError('Warehouse not found.')
  const code = input.code.trim().toUpperCase()
  if (data.zones.some((z) => z.warehouseId === input.warehouseId && z.code === code)) throw new ServiceError('Zone code already exists in this warehouse.')
  const row = { id: createId('zn'), warehouseId: input.warehouseId, code, name: input.name.trim(), kind: input.kind }
  commit({
    zones: [...data.zones, row],
    audit: [audit(user, 'warehouses', 'create', 'Zone', row.id, `Zone ${row.code} added.`), ...data.audit],
  })
  return row.id
}

export function createLocation(input: {
  warehouseId: string
  zoneId: string
  code: string
  name: string
  aisle: string
  rack: string
  shelf: string
  bin: string
  capacityUnits: number
}) {
  const user = assertCan('warehouses', 'create')
  const data = readDb()
  if (!data.zones.some((z) => z.id === input.zoneId && z.warehouseId === input.warehouseId)) throw new ServiceError('Zone not found in warehouse.')
  const code = input.code.trim().toUpperCase()
  if (data.locations.some((l) => l.warehouseId === input.warehouseId && l.code.toLowerCase() === code.toLowerCase())) {
    throw new ServiceError('Location code already exists in this warehouse.')
  }
  const row = {
    id: createId('loc'),
    warehouseId: input.warehouseId,
    zoneId: input.zoneId,
    code,
    name: input.name.trim(),
    aisle: input.aisle.trim() || 'A',
    rack: input.rack.trim() || '1',
    shelf: input.shelf.trim() || '1',
    bin: input.bin.trim() || '01',
    capacityUnits: input.capacityUnits || 200,
    status: 'active' as const,
  }
  commit({
    locations: [...data.locations, row],
    audit: [audit(user, 'warehouses', 'create', 'Location', row.id, `Location ${row.code} added.`), ...data.audit],
  })
  return row.id
}

export function updateLocation(
  id: string,
  patch: Partial<{ name: string; status: 'active' | 'blocked'; capacityUnits: number; aisle: string; rack: string; shelf: string; bin: string }>,
) {
  const user = assertCan('warehouses', 'edit')
  const data = readDb()
  if (!data.locations.some((l) => l.id === id)) throw new ServiceError('Location not found.')
  commit({
    locations: data.locations.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    audit: [audit(user, 'warehouses', 'update', 'Location', id, `Location updated.`), ...data.audit],
  })
}

/** Within-warehouse putaway / bin move simulation. */
export function moveLocationStock(input: {
  productId: string
  warehouseId: string
  fromLocationId: string
  toLocationId: string
  qty: number
}) {
  const user = assertCan('inventory', 'edit')
  const data = readDb()
  if (input.fromLocationId === input.toLocationId) throw new ServiceError('Choose a different destination bin.')
  const from = data.locations.find((l) => l.id === input.fromLocationId)
  const to = data.locations.find((l) => l.id === input.toLocationId)
  if (!from || !to || from.warehouseId !== input.warehouseId || to.warehouseId !== input.warehouseId) {
    throw new ServiceError('Both locations must belong to the same warehouse.')
  }
  const book = new StockBook(data.balances, data.ledger)
  const source = book.find(input.productId, input.warehouseId, input.fromLocationId)
  if (!source || calculateAvailable(source) < input.qty) throw new ServiceError('Insufficient available quantity at source bin.')
  const at = nowIso()
  book.issue({
    productId: input.productId,
    warehouseId: input.warehouseId,
    locationId: input.fromLocationId,
    qty: input.qty,
    at,
    movementType: 'TRANSFER_OUT',
    referenceType: 'PUTAWAY',
    referenceId: `${input.fromLocationId}->${input.toLocationId}`,
    note: `Putaway to ${to.code}`,
  })
  book.receipt({
    productId: input.productId,
    warehouseId: input.warehouseId,
    locationId: input.toLocationId,
    qty: input.qty,
    unitCost: source.unitCost,
    at,
    movementType: 'TRANSFER_IN',
    referenceType: 'PUTAWAY',
    referenceId: `${input.fromLocationId}->${input.toLocationId}`,
    note: `Putaway from ${from.code}`,
  })
  commit({
    balances: book.balances,
    ledger: book.ledger,
    audit: [audit(user, 'warehouses', 'putaway', 'Location', to.id, `Moved ${input.qty} of product within ${input.warehouseId}.`), ...data.audit],
  })
}

export function convertRequisition(id: string) {
  const user = assertCan('procurement', 'create')
  const data = readDb()
  const pr = data.requisitions.find((r) => r.id === id)
  if (!pr) throw new ServiceError('Requisition not found.')
  if (pr.status === 'converted') throw new ServiceError('Already converted.')
  const supplier = data.suppliers.find((s) => !s.deletedAt)
  if (!supplier) throw new ServiceError('Add a supplier first.')
  const same = intra(data, supplier.stateCode)
  const lines = pr.lines.map((line) => priceLine(requireProduct(data, line.productId), line.qty, requireProduct(data, line.productId).purchasePrice, same))
  const { number, sequences } = allocate(data, 'PO')
  const poId = createId('po')
  const at = nowIso()
  commit({
    sequences,
    purchaseOrders: [
      {
        id: poId,
        number,
        supplierId: supplier.id,
        warehouseId: pr.warehouseId,
        status: 'draft',
        orderDate: at,
        expectedDate: pr.neededBy,
        notes: `Converted from ${pr.number}. ${pr.notes}`,
        lines,
        ...sumLines(lines),
        createdAt: at,
        updatedAt: at,
      },
      ...data.purchaseOrders,
    ],
    requisitions: data.requisitions.map((r) => (r.id === id ? { ...r, status: 'converted' as const, purchaseOrderId: poId } : r)),
    audit: [audit(user, 'procurement', 'convert', 'Requisition', id, `${pr.number} converted to ${number}.`), ...data.audit],
  })
  return poId
}

export function createCategory(name: string, code: string, parentId: string | null = null) {
  const user = assertCan('products', 'create')
  const data = readDb()
  if (parentId && !data.categories.some((c) => c.id === parentId && !c.deletedAt)) throw new ServiceError('Parent category not found.')
  const row = { id: createId('cat'), name: name.trim(), code: code.trim().toUpperCase(), parentId, deletedAt: null }
  commit({ categories: [row, ...data.categories], audit: [audit(user, 'products', 'create', 'Category', row.id, `Category ${row.name} added.`), ...data.audit] })
}

export function createBrand(name: string) {
  const user = assertCan('products', 'create')
  const data = readDb()
  const row = { id: createId('brd'), name: name.trim(), deletedAt: null }
  commit({ brands: [row, ...data.brands], audit: [audit(user, 'products', 'create', 'Brand', row.id, `Brand ${row.name} added.`), ...data.audit] })
}

export function createUom(code: string, name: string) {
  const user = assertCan('products', 'create')
  const data = readDb()
  const row = { id: createId('uom'), code: code.trim().toUpperCase(), name: name.trim(), deletedAt: null }
  commit({ uoms: [row, ...data.uoms], audit: [audit(user, 'products', 'create', 'Uom', row.id, `Unit ${row.code} added.`), ...data.audit] })
}

export function createCycleCount(warehouseId: string) {
  const user = assertCan('inventory', 'create')
  const data = readDb()
  if (!data.warehouses.some((w) => w.id === warehouseId)) throw new ServiceError('Choose a warehouse.')
  const { number, sequences } = allocate(data, 'CC')
  const bals = data.balances.filter((b) => b.warehouseId === warehouseId && !b.batchId && b.onHand > 0)
  const lines =
    bals.length > 0
      ? bals.slice(0, 40).map((bal) => ({
          id: createId('ccl'),
          productId: bal.productId,
          locationId: bal.locationId,
          systemQty: bal.onHand,
          countedQty: null as number | null,
        }))
      : data.products
          .filter((p) => !p.deletedAt)
          .slice(0, 8)
          .map((product) => {
            const loc = pickLoc(data, warehouseId)
            return { id: createId('ccl'), productId: product.id, locationId: loc.id, systemQty: 0, countedQty: null as number | null }
          })
  const id = createId('cc')
  commit({
    sequences,
    cycleCounts: [{ id, number, warehouseId, status: 'open', createdAt: nowIso(), postedAt: null, lines }, ...data.cycleCounts],
    audit: [audit(user, 'inventory', 'create', 'CycleCount', id, `${number} opened with ${lines.length} lines.`), ...data.audit],
  })
  return id
}

export function stockNoteAvailable(productId: string, warehouseId: string, locationId: string) {
  const data = readDb()
  const bal = data.balances.find((b) => b.productId === productId && b.warehouseId === warehouseId && b.locationId === locationId && !b.batchId)
  return bal ? availableOf(bal) : 0
}
