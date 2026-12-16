import { z } from 'zod'
import {
  emailSchema,
  gstinSchema,
  hsnSchema,
  idSchema,
  isoDateSchema,
  moneyInrSchema,
  percentSchema,
  phoneInSchema,
  pinSchema,
  qtyNonNegSchema,
  qtySchema,
  skuSchema,
} from '@/lib/validators/common'

export const userSchema = z.object({
  id: idSchema,
  email: emailSchema,
  name: z.string().min(2).max(80),
  roleKey: z.string(),
  roleName: z.string(),
  title: z.string(),
  phone: phoneInSchema.or(z.string().min(8)),
  department: z.string(),
  warehouseIds: z.array(idSchema),
  mfaEnabled: z.boolean(),
  status: z.enum(['active', 'inactive', 'invited']),
  lastLoginAt: z.string().nullable(),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  deletedAt: z.string().nullable(),
})

export const categorySchema = z.object({
  id: idSchema,
  name: z.string().min(2).max(80),
  code: z.string().min(2).max(16),
  parentId: idSchema.nullable(),
  deletedAt: z.string().nullable(),
})

export const brandSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(80),
  deletedAt: z.string().nullable(),
})

export const uomSchema = z.object({
  id: idSchema,
  code: z.string().min(1).max(12),
  name: z.string().min(1).max(40),
  deletedAt: z.string().nullable(),
})

export const productSchema = z.object({
  id: idSchema,
  sku: skuSchema,
  name: z.string().min(2).max(120),
  description: z.string(),
  categoryId: idSchema,
  brandId: idSchema,
  uomId: idSchema,
  barcode: z.string(),
  qrPayload: z.string(),
  hsnCode: hsnSchema.or(z.string().min(4)),
  gstRate: percentSchema,
  tracking: z.enum(['none', 'batch', 'serial', 'batch_serial']),
  trackExpiry: z.boolean(),
  purchasePrice: moneyInrSchema,
  salePrice: moneyInrSchema,
  mrp: moneyInrSchema,
  reorderLevel: qtyNonNegSchema,
  reorderQty: qtyNonNegSchema,
  minStock: qtyNonNegSchema,
  maxStock: qtyNonNegSchema,
  imageUrls: z.array(z.string()),
  supplierIds: z.array(idSchema),
  preferredSupplierId: idSchema.nullable(),
  status: z.enum(['active', 'inactive', 'discontinued']),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  deletedAt: z.string().nullable(),
})

export const productVariantSchema = z.object({
  id: idSchema,
  productId: idSchema,
  sku: skuSchema,
  name: z.string().min(1),
  attributes: z.record(z.string()),
  status: z.enum(['active', 'inactive']),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  deletedAt: z.string().nullable(),
})

export const partySchema = z.object({
  id: idSchema,
  code: z.string().min(1),
  name: z.string().min(2),
  gstin: z.string(),
  pan: z.string(),
  email: emailSchema.or(z.string().email()),
  phone: z.string(),
  contactName: z.string(),
  address1: z.string(),
  address2: z.string().default(''),
  city: z.string(),
  state: z.string(),
  stateCode: z.string().min(2).max(3),
  pin: pinSchema.or(z.string().min(6)),
  paymentTerms: z.string(),
  creditLimit: moneyInrSchema.default(0),
  category: z.string().default('General'),
  documents: z
    .array(
      z.object({
        id: idSchema,
        name: z.string(),
        type: z.string(),
        uploadedAt: isoDateSchema,
      }),
    )
    .default([]),
  status: z.enum(['active', 'inactive']),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  deletedAt: z.string().nullable(),
})

export const warehouseSchema = z.object({
  id: idSchema,
  code: z.string().min(1),
  name: z.string().min(2),
  gstin: gstinSchema.or(z.string()),
  address1: z.string(),
  city: z.string(),
  state: z.string(),
  stateCode: z.string(),
  pin: z.string(),
  phone: z.string(),
  status: z.enum(['active', 'inactive']),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
  deletedAt: z.string().nullable(),
})

export const zoneSchema = z.object({
  id: idSchema,
  warehouseId: idSchema,
  code: z.string(),
  name: z.string(),
  kind: z.enum(['receiving', 'bulk', 'pick']),
})

export const locationSchema = z.object({
  id: idSchema,
  warehouseId: idSchema,
  zoneId: idSchema,
  code: z.string(),
  name: z.string(),
  aisle: z.string(),
  rack: z.string(),
  bin: z.string(),
  status: z.enum(['active', 'blocked']),
})

export const balanceSchema = z.object({
  id: idSchema,
  productId: idSchema,
  warehouseId: idSchema,
  locationId: idSchema,
  batchId: idSchema.nullable(),
  onHand: qtyNonNegSchema,
  reserved: qtyNonNegSchema,
  damaged: qtyNonNegSchema,
  quarantined: qtyNonNegSchema,
  unitCost: moneyInrSchema,
})

export const stockReservationSchema = z.object({
  id: idSchema,
  productId: idSchema,
  warehouseId: idSchema,
  locationId: idSchema,
  batchId: idSchema.nullable(),
  qty: qtySchema,
  referenceType: z.enum(['SO', 'TR', 'ADJ']),
  referenceId: idSchema,
  status: z.enum(['open', 'released', 'consumed']),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
})

export const ledgerEntrySchema = z.object({
  id: idSchema,
  at: isoDateSchema,
  productId: idSchema,
  warehouseId: idSchema,
  locationId: idSchema,
  batchId: idSchema.nullable(),
  movementType: z.string(),
  qty: z.number(),
  unitCost: moneyInrSchema,
  referenceType: z.string(),
  referenceId: z.string(),
  note: z.string(),
})

export const docLineSchema = z.object({
  id: idSchema,
  productId: idSchema,
  qty: qtySchema,
  unitPrice: moneyInrSchema,
  gstRate: percentSchema,
  cgst: moneyInrSchema,
  sgst: moneyInrSchema,
  igst: moneyInrSchema,
  lineTotal: moneyInrSchema,
  receivedQty: qtyNonNegSchema,
  shippedQty: qtyNonNegSchema,
})

export const purchaseOrderSchema = z.object({
  id: idSchema,
  number: z.string(),
  supplierId: idSchema,
  warehouseId: idSchema,
  status: z.enum(['draft', 'submitted', 'approved', 'ordered', 'rejected', 'partially_received', 'received', 'closed', 'cancelled']),
  orderDate: z.string(),
  expectedDate: z.string(),
  notes: z.string(),
  lines: z.array(docLineSchema).min(1),
  subtotal: moneyInrSchema,
  taxTotal: moneyInrSchema,
  grandTotal: moneyInrSchema,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
})

export const salesOrderSchema = z.object({
  id: idSchema,
  number: z.string(),
  customerId: idSchema,
  warehouseId: idSchema,
  status: z.enum(['draft', 'confirmed', 'reserved', 'picking', 'packed', 'shipped', 'delivered', 'closed', 'cancelled']),
  orderDate: z.string(),
  promisedDate: z.string(),
  notes: z.string(),
  lines: z.array(docLineSchema).min(1),
  subtotal: moneyInrSchema,
  taxTotal: moneyInrSchema,
  grandTotal: moneyInrSchema,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
})

export const transferLineSchema = z.object({
  id: idSchema,
  productId: idSchema,
  qty: qtySchema,
  inTransitQty: qtyNonNegSchema,
  receivedQty: qtyNonNegSchema,
  unitCost: moneyInrSchema,
})

export const transferSchema = z.object({
  id: idSchema,
  number: z.string(),
  fromWarehouseId: idSchema,
  toWarehouseId: idSchema,
  fromLocationId: idSchema,
  toLocationId: idSchema,
  status: z.enum(['draft', 'requested', 'approved', 'rejected', 'in_transit', 'partially_received', 'received', 'discrepancy', 'cancelled']),
  requestedAt: z.string(),
  notes: z.string(),
  discrepancy: z.enum(['none', 'short', 'damage', 'over']).default('none'),
  discrepancyNotes: z.string().default(''),
  lines: z.array(transferLineSchema).min(1),
  updatedAt: isoDateSchema,
})

export const goodsReceiptSchema = z.object({
  id: idSchema,
  number: z.string(),
  purchaseOrderId: idSchema,
  warehouseId: idSchema,
  locationId: idSchema,
  status: z.literal('posted'),
  receivedAt: z.string(),
  lines: z.array(z.object({ id: idSchema, productId: idSchema, qty: qtySchema, unitCost: moneyInrSchema })),
})

export const adjustmentSchema = z.object({
  id: idSchema,
  number: z.string(),
  warehouseId: idSchema,
  status: z.enum(['draft', 'posted']),
  reason: z.string().min(1),
  createdAt: isoDateSchema,
  postedAt: z.string().nullable(),
  lines: z.array(
    z.object({
      id: idSchema,
      productId: idSchema,
      locationId: idSchema,
      qtyDelta: z.number(),
      reason: z.string(),
    }),
  ),
})

export const batchSchema = z.object({
  id: idSchema,
  productId: idSchema,
  code: z.string(),
  manufacturedOn: z.string(),
  expiresOn: z.string(),
  qty: qtyNonNegSchema,
  warehouseId: idSchema,
  locationId: idSchema.nullable().default(null),
  supplierBatchRef: z.string().default(''),
  status: z.enum(['released', 'quarantine', 'expired', 'recalled', 'consumed']),
})

export const serialSchema = z.object({
  id: idSchema,
  productId: idSchema,
  serial: z.string().min(1),
  warehouseId: idSchema,
  status: z.enum(['in_stock', 'reserved', 'shipped', 'returned', 'damaged', 'quarantine', 'recalled']),
  history: z
    .array(
      z.object({
        id: idSchema,
        at: isoDateSchema,
        label: z.string(),
        referenceType: z.string(),
        referenceId: z.string(),
      }),
    )
    .default([]),
})

export const returnSchema = z.object({
  id: idSchema,
  number: z.string(),
  kind: z.enum(['customer', 'supplier']),
  status: z.enum(['requested', 'approved', 'rejected', 'received', 'closed']),
  partyId: idSchema,
  warehouseId: idSchema,
  referenceType: z.enum(['SO', 'PO']),
  referenceId: idSchema,
  reason: z.string(),
  inspectionNotes: z.string().default(''),
  disposition: z.enum(['restock', 'damaged', 'quarantine']).nullable().default(null),
  refundStatus: z.enum(['none', 'simulated', 'credited']).default('none'),
  replacementSimulated: z.boolean().default(false),
  createdAt: isoDateSchema,
  lines: z.array(
    z.object({
      id: idSchema,
      productId: idSchema,
      qty: qtySchema,
      unitPrice: moneyInrSchema,
      batchId: idSchema.nullable().optional(),
      serialIds: z.array(z.string()).optional(),
    }),
  ),
})

export const invoiceSchema = z.object({
  id: idSchema,
  number: z.string(),
  kind: z.enum(['sales', 'purchase']),
  partyId: idSchema,
  referenceType: z.enum(['SO', 'PO']),
  referenceId: idSchema,
  status: z.enum(['open', 'partial', 'paid', 'void']),
  issuedOn: z.string(),
  dueOn: z.string(),
  taxable: moneyInrSchema,
  cgst: moneyInrSchema,
  sgst: moneyInrSchema,
  igst: moneyInrSchema,
  total: moneyInrSchema,
  paid: moneyInrSchema,
})

export const paymentSchema = z.object({
  id: idSchema,
  number: z.string(),
  invoiceId: idSchema,
  amount: moneyInrSchema,
  mode: z.enum(['NEFT', 'RTGS', 'UPI', 'Cheque']),
  paidOn: z.string(),
  reference: z.string(),
})

export const notificationSchema = z.object({
  id: idSchema,
  title: z.string(),
  body: z.string(),
  module: z.string(),
  href: z.string(),
  tone: z.enum(['info', 'success', 'warning', 'danger']),
  read: z.boolean(),
  createdAt: isoDateSchema,
  userId: idSchema.nullable(),
})

export const auditLogSchema = z.object({
  id: idSchema,
  at: isoDateSchema,
  userId: idSchema.nullable(),
  userName: z.string(),
  action: z.string(),
  module: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  summary: z.string(),
})

export const companyProfileSchema = z.object({
  legalName: z.string().min(2),
  tradeName: z.string().min(1),
  gstin: z.string(),
  pan: z.string(),
  address1: z.string(),
  city: z.string(),
  state: z.string(),
  stateCode: z.string(),
  pin: z.string(),
  phone: z.string(),
  email: emailSchema.or(z.string()),
  fyLabel: z.string(),
})

export const taxConfigSchema = z.object({
  id: idSchema,
  name: z.string(),
  gstRates: z.array(percentSchema),
  defaultIntraState: z.boolean(),
  companyStateCode: z.string(),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
})

export const supplierSchema = partySchema
export const customerSchema = partySchema
