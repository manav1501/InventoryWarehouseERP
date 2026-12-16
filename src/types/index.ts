export const SEED_VERSION = 11

export type RoleKey =
  | 'admin'
  | 'warehouse_manager'
  | 'inventory_manager'
  | 'procurement_manager'
  | 'sales_manager'
  | 'finance_manager'
  | 'operations_manager'
  | 'auditor'
  | 'warehouse_staff'

export type ModuleKey =
  | 'dashboard'
  | 'products'
  | 'inventory'
  | 'warehouses'
  | 'transfers'
  | 'procurement'
  | 'suppliers'
  | 'sales'
  | 'customers'
  | 'barcode'
  | 'batch_serial'
  | 'returns'
  | 'finance'
  | 'reports'
  | 'notifications'
  | 'users'
  | 'audit'
  | 'settings'

export type PermissionVerb =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'approve'
  | 'export'
  | 'manage_settings'

export type TrackingMode = 'none' | 'batch' | 'serial' | 'batch_serial'

export type PoStatus =
  | 'draft'
  | 'submitted'
  | 'approved'
  | 'ordered'
  | 'rejected'
  | 'partially_received'
  | 'received'
  | 'closed'
  | 'cancelled'

export type SoStatus =
  | 'draft'
  | 'confirmed'
  | 'reserved'
  | 'picking'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'closed'
  | 'cancelled'

export type TransferStatus =
  | 'draft'
  | 'requested'
  | 'approved'
  | 'rejected'
  | 'in_transit'
  | 'partially_received'
  | 'received'
  | 'discrepancy'
  | 'cancelled'

export type ReturnStatus = 'requested' | 'approved' | 'rejected' | 'received' | 'closed'
export type ReturnKind = 'customer' | 'supplier'

export interface User {
  id: string
  email: string
  /** Sign-in credential stored with the local company workspace. */
  password: string
  name: string
  roleKey: RoleKey
  roleName: string
  title: string
  phone: string
  department: string
  warehouseIds: string[]
  mfaEnabled: boolean
  status: 'active' | 'inactive' | 'invited'
  lastLoginAt: string | null
  /** ISO time of last successful password change / admin set. */
  passwordUpdatedAt: string | null
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface PasswordResetToken {
  token: string
  userId: string
  email: string
  expiresAt: string
  usedAt: string | null
  createdAt: string
}

export interface Category {
  id: string
  name: string
  code: string
  parentId: string | null
  deletedAt: string | null
}

export interface Brand {
  id: string
  name: string
  deletedAt: string | null
}

export interface Uom {
  id: string
  code: string
  name: string
  deletedAt: string | null
}

export interface Product {
  id: string
  sku: string
  name: string
  description: string
  categoryId: string
  brandId: string
  uomId: string
  barcode: string
  qrPayload: string
  hsnCode: string
  gstRate: number
  tracking: TrackingMode
  trackExpiry: boolean
  purchasePrice: number
  salePrice: number
  mrp: number
  reorderLevel: number
  reorderQty: number
  minStock: number
  maxStock: number
  imageUrls: string[]
  supplierIds: string[]
  preferredSupplierId: string | null
  status: 'active' | 'inactive' | 'discontinued'
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

/** Optional catalog variant (size/colour). Seed may be empty; schema supports Phase G model. */
export interface ProductVariant {
  id: string
  productId: string
  sku: string
  name: string
  attributes: Record<string, string>
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface StockReservation {
  id: string
  productId: string
  warehouseId: string
  locationId: string
  batchId: string | null
  qty: number
  referenceType: 'SO' | 'TR' | 'ADJ'
  referenceId: string
  status: 'open' | 'released' | 'consumed'
  createdAt: string
  updatedAt: string
}

export interface TaxConfig {
  id: string
  name: string
  gstRates: number[]
  defaultIntraState: boolean
  companyStateCode: string
  createdAt: string
  updatedAt: string
}

export interface PartyDocument {
  id: string
  name: string
  type: string
  uploadedAt: string
}

export interface Party {
  id: string
  code: string
  name: string
  gstin: string
  pan: string
  email: string
  phone: string
  contactName: string
  address1: string
  /** Optional shipping / alternate address line for Indian demos. */
  address2: string
  city: string
  state: string
  stateCode: string
  pin: string
  paymentTerms: string
  /** Credit limit in INR (0 = not set). */
  creditLimit: number
  /** Customer/supplier segment e.g. Retail, Wholesale, OEM. */
  category: string
  documents: PartyDocument[]
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export type Supplier = Party
export type Customer = Party

export type WarehouseType = 'main' | 'regional' | 'fulfillment' | 'bonded' | 'spare'

export interface Warehouse {
  id: string
  code: string
  name: string
  type: WarehouseType
  gstin: string
  address1: string
  city: string
  state: string
  stateCode: string
  pin: string
  phone: string
  capacityUnits: number
  managerUserId: string | null
  isDefault: boolean
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface Zone {
  id: string
  warehouseId: string
  code: string
  name: string
  kind: 'receiving' | 'bulk' | 'pick'
}

export interface Location {
  id: string
  warehouseId: string
  zoneId: string
  code: string
  name: string
  aisle: string
  rack: string
  shelf: string
  bin: string
  capacityUnits: number
  status: 'active' | 'blocked'
}

export interface Balance {
  id: string
  productId: string
  warehouseId: string
  locationId: string
  batchId: string | null
  onHand: number
  reserved: number
  damaged: number
  quarantined: number
  unitCost: number
}

export type MovementType =
  | 'OPENING_BALANCE'
  | 'PURCHASE_RECEIPT'
  | 'PURCHASE_RETURN'
  | 'SALES_ISSUE'
  | 'SALES_RETURN'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'ADJUSTMENT'
  | 'CYCLE_COUNT'
  | 'DAMAGE'
  | 'QUARANTINE'
  | 'RELEASE_QUARANTINE'
  | 'SCRAP'

export interface LedgerEntry {
  id: string
  at: string
  productId: string
  warehouseId: string
  locationId: string
  batchId: string | null
  movementType: MovementType
  qty: number
  unitCost: number
  referenceType: string
  referenceId: string
  note: string
}

export interface DocLine {
  id: string
  productId: string
  qty: number
  unitPrice: number
  gstRate: number
  cgst: number
  sgst: number
  igst: number
  lineTotal: number
  receivedQty: number
  shippedQty: number
}

export interface PurchaseOrder {
  id: string
  number: string
  supplierId: string
  warehouseId: string
  status: PoStatus
  orderDate: string
  expectedDate: string
  notes: string
  lines: DocLine[]
  subtotal: number
  taxTotal: number
  grandTotal: number
  createdAt: string
  updatedAt: string
}

export interface Requisition {
  id: string
  number: string
  warehouseId: string
  status: 'draft' | 'submitted' | 'converted' | 'cancelled'
  neededBy: string
  notes: string
  lines: { id: string; productId: string; qty: number }[]
  purchaseOrderId: string | null
  createdAt: string
}

export interface GoodsReceipt {
  id: string
  number: string
  purchaseOrderId: string
  warehouseId: string
  locationId: string
  status: 'posted'
  receivedAt: string
  notes: string
  discrepancy: 'none' | 'short' | 'over' | 'damage'
  lines: { id: string; productId: string; qty: number; unitCost: number }[]
}

export interface SalesOrder {
  id: string
  number: string
  customerId: string
  warehouseId: string
  status: SoStatus
  orderDate: string
  promisedDate: string
  notes: string
  lines: DocLine[]
  subtotal: number
  taxTotal: number
  grandTotal: number
  createdAt: string
  updatedAt: string
}

export interface ShipmentEvent {
  id: string
  at: string
  label: string
  location: string
}

export interface Shipment {
  id: string
  number: string
  salesOrderId: string
  warehouseId: string
  status: 'shipped' | 'delivered'
  shippedAt: string
  carrier: string
  awb: string
  events: ShipmentEvent[]
  lines: { id: string; productId: string; qty: number }[]
}

export interface TransferLine {
  id: string
  productId: string
  qty: number
  inTransitQty: number
  receivedQty: number
  unitCost: number
}

export interface Transfer {
  id: string
  number: string
  fromWarehouseId: string
  toWarehouseId: string
  fromLocationId: string
  toLocationId: string
  status: TransferStatus
  requestedAt: string
  notes: string
  /** Transit loss / damage handling. */
  discrepancy: 'none' | 'short' | 'damage' | 'over'
  discrepancyNotes: string
  lines: TransferLine[]
  updatedAt: string
}

export interface AdjustmentLine {
  id: string
  productId: string
  locationId: string
  qtyDelta: number
  reason: string
}

export interface Adjustment {
  id: string
  number: string
  warehouseId: string
  status: 'draft' | 'posted'
  reason: string
  createdAt: string
  postedAt: string | null
  lines: AdjustmentLine[]
}

export interface CycleCountLine {
  id: string
  productId: string
  locationId: string
  systemQty: number
  countedQty: number | null
}

export interface CycleCount {
  id: string
  number: string
  warehouseId: string
  status: 'open' | 'posted'
  createdAt: string
  postedAt: string | null
  lines: CycleCountLine[]
}

export type BatchStatus = 'released' | 'quarantine' | 'expired' | 'recalled' | 'consumed'
export type SerialStatus = 'in_stock' | 'reserved' | 'shipped' | 'returned' | 'damaged' | 'quarantine' | 'recalled'
export type ReturnDisposition = 'restock' | 'damaged' | 'quarantine'

export interface Batch {
  id: string
  productId: string
  code: string
  manufacturedOn: string
  expiresOn: string
  qty: number
  warehouseId: string
  locationId: string | null
  supplierBatchRef: string
  status: BatchStatus
}

export interface SerialHistoryEntry {
  id: string
  at: string
  label: string
  referenceType: string
  referenceId: string
}

export interface Serial {
  id: string
  productId: string
  serial: string
  warehouseId: string
  status: SerialStatus
  history: SerialHistoryEntry[]
}

export interface ReturnDoc {
  id: string
  number: string
  kind: ReturnKind
  status: ReturnStatus
  partyId: string
  warehouseId: string
  referenceType: 'SO' | 'PO'
  referenceId: string
  reason: string
  inspectionNotes: string
  disposition: ReturnDisposition | null
  refundStatus: 'none' | 'simulated' | 'credited'
  replacementSimulated: boolean
  createdAt: string
  lines: { id: string; productId: string; qty: number; unitPrice: number; batchId?: string | null; serialIds?: string[] }[]
}

export interface Invoice {
  id: string
  number: string
  kind: 'sales' | 'purchase'
  partyId: string
  referenceType: 'SO' | 'PO'
  referenceId: string
  status: 'open' | 'partial' | 'paid' | 'void'
  issuedOn: string
  dueOn: string
  taxable: number
  cgst: number
  sgst: number
  igst: number
  total: number
  paid: number
}

export interface Payment {
  id: string
  number: string
  invoiceId: string
  amount: number
  mode: 'NEFT' | 'RTGS' | 'UPI' | 'Cheque'
  paidOn: string
  reference: string
}

export type NotificationKind =
  | 'low_stock'
  | 'out_of_stock'
  | 'expiry'
  | 'pending_approval'
  | 'po_alert'
  | 'so_alert'
  | 'transfer_alert'
  | 'receiving'
  | 'system'

export interface Notification {
  id: string
  title: string
  body: string
  module: ModuleKey
  href: string
  tone: 'info' | 'success' | 'warning' | 'danger'
  kind: NotificationKind
  read: boolean
  createdAt: string
  userId: string | null
}

export interface AuditEntry {
  id: string
  at: string
  userId: string | null
  userName: string
  action: string
  module: ModuleKey
  entityType: string
  entityId: string
  summary: string
  previousValues?: string | null
  newValues?: string | null
}

export interface ScanEvent {
  id: string
  at: string
  userId: string | null
  code: string
  result: string
  productId: string | null
  locationId: string | null
}

export interface Company {
  legalName: string
  tradeName: string
  gstin: string
  pan: string
  address1: string
  city: string
  state: string
  stateCode: string
  pin: string
  phone: string
  email: string
  fyLabel: string
}

export interface Sequences {
  PO: number
  SO: number
  TR: number
  GRN: number
  PR: number
  INV: number
  PAY: number
  ADJ: number
  RMA: number
  CC: number
  SHP: number
}

export interface DomainData {
  meta: { seedVersion: number; seededAt: string; companyNote: string }
  company: Company
  taxConfig: TaxConfig
  users: User[]
  categories: Category[]
  brands: Brand[]
  uoms: Uom[]
  products: Product[]
  variants: ProductVariant[]
  suppliers: Supplier[]
  customers: Customer[]
  warehouses: Warehouse[]
  zones: Zone[]
  locations: Location[]
  balances: Balance[]
  reservations: StockReservation[]
  ledger: LedgerEntry[]
  requisitions: Requisition[]
  purchaseOrders: PurchaseOrder[]
  goodsReceipts: GoodsReceipt[]
  salesOrders: SalesOrder[]
  shipments: Shipment[]
  transfers: Transfer[]
  adjustments: Adjustment[]
  cycleCounts: CycleCount[]
  batches: Batch[]
  serials: Serial[]
  returns: ReturnDoc[]
  invoices: Invoice[]
  payments: Payment[]
  notifications: Notification[]
  audit: AuditEntry[]
  scans: ScanEvent[]
  sequences: Sequences
}

export interface Session {
  userId: string
  token: string
  mfaVerified: boolean
  expiresAt: string
  createdAt: string
  /** True when this session skipped OTP because of a remembered device. */
  rememberedDevice?: boolean
  /** Lightweight post-login profile wizard completed for this browser session chain. */
  profileComplete?: boolean
}
