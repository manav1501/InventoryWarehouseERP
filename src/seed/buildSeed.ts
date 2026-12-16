import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/config/demoAccounts'
import { ROLE_LABEL } from '@/config/permissions'
import { StockBook } from '@/lib/inventory/book'
import { availableOf, round2 } from '@/lib/money'
import type {
  Adjustment,
  AuditEntry,
  Batch,
  Customer,
  CycleCount,
  DocLine,
  DomainData,
  GoodsReceipt,
  Invoice,
  Location,
  Notification,
  Payment,
  Product,
  ProductVariant,
  PurchaseOrder,
  Requisition,
  ReturnDoc,
  SalesOrder,
  Serial,
  Shipment,
  StockReservation,
  Supplier,
  TaxConfig,
  Transfer,
  TransferLine,
  Uom,
  Warehouse,
  Zone,
} from '@/types'
import { SEED_VERSION } from '@/types'

const NOW = '2026-12-15T04:30:00.000Z'

function iso(daysAgo: number, hour = 6) {
  const d = new Date(Date.UTC(2026, 11, 15, hour, 20, 0))
  d.setUTCDate(d.getUTCDate() - daysAgo)
  return d.toISOString()
}

function num(prefix: string, n: number) {
  return `${prefix}-2026-${String(n).padStart(5, '0')}`
}

function gstin(stateNum: string, n: number) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const pan = `SF${letters[n % 26]}${letters[(n * 3) % 26]}${letters[(n * 7) % 26]}`
  const digits = String(1000 + (n % 9000)).padStart(4, '0')
  return `${stateNum}${pan}${digits}${letters[(n * 5) % 26]}1Z${letters[(n * 11) % 26]}`
}

function makeLine(id: string, product: Product, qty: number, unitPrice: number, intra: boolean, received = 0, shipped = 0): DocLine {
  const taxable = round2(qty * unitPrice)
  const tax = round2((taxable * product.gstRate) / 100)
  const cgst = intra ? round2(tax / 2) : 0
  const sgst = intra ? round2(tax - cgst) : 0
  const igst = intra ? 0 : tax
  return {
    id,
    productId: product.id,
    qty,
    unitPrice,
    gstRate: product.gstRate,
    cgst,
    sgst,
    igst,
    lineTotal: round2(taxable + tax),
    receivedQty: received,
    shippedQty: shipped,
  }
}

function totals(lines: DocLine[]) {
  const subtotal = round2(lines.reduce((s, l) => s + round2(l.qty * l.unitPrice), 0))
  const taxTotal = round2(lines.reduce((s, l) => s + l.cgst + l.sgst + l.igst, 0))
  return { subtotal, taxTotal, grandTotal: round2(subtotal + taxTotal) }
}

const FAMILIES: [string, string, string, number, string, string[]][] = [
  ['Fasteners', 'FST', '73181500', 18, 'PCS', ['Hex Bolt M8 Zinc', 'Hex Nut M10 SS304', 'Plain Washer M12', 'Spring Washer M8', 'Socket Cap Screw M6', 'Anchor Bolt M12x120', 'Threaded Rod M10', 'Wing Nut M8', 'Coach Screw 50mm']],
  ['Electrical Accessories', 'ELC', '85389000', 18, 'PCS', ['MCB 16A SP', 'Distribution Board 8-way', 'Industrial Plug 16A', 'Ceiling Rose', 'Switch Socket 6A', 'Cable Gland PG16', 'Terminal Block 10A', 'Contactor 18A', 'Indicator Lamp 24V']],
  ['Packaging', 'PKG', '39232100', 18, 'ROLL', ['Stretch Wrap 500mm', 'BOPP Tape 48mm', 'Corrugated Box 5-ply', 'Bubble Roll 100m', 'Strapping Band 12mm', 'Pallet Hood', 'Void Fill Paper', 'Mailer Bag 12x16', 'Edge Protector']],
  ['Safety PPE', 'PPE', '65061000', 18, 'PCS', ['Safety Helmet Yellow', 'Nitrile Gloves Box', 'Safety Shoes Size 8', 'Ear Plug Corded', 'Goggle Anti-fog', 'Reflective Jacket L', 'Dust Mask FFP2', 'Face Shield Clear', 'Harness Double Lanyard']],
  ['Hand Tools', 'HND', '82054000', 18, 'PCS', ['Combination Spanner 12mm', 'Ball Pein Hammer 500g', 'Adjustable Wrench 12in', 'Screwdriver Set 6pc', 'Nose Pliers 8in', 'Measuring Tape 5m', 'Allen Key Set Metric', 'Utility Knife', 'Pipe Wrench 14in']],
  ['Power Tools', 'PWR', '84672900', 18, 'PCS', ['Impact Drill 13mm', 'Angle Grinder 100mm', 'Rotary Hammer 26mm', 'Circular Saw 7in', 'Heat Gun 2000W', 'Orbital Sander', 'Cordless Driver 18V', 'Jigsaw 650W', 'Bench Grinder 150mm']],
  ['Plumbing', 'PLB', '74122000', 18, 'PCS', ['CPVC Elbow 1in', 'Ball Valve 25mm', 'PTFE Tape 12mm', 'Sink Mixer Wall', 'PVC Pipe 1in 3m', 'Union Brass 3/4', 'Health Faucet', 'Float Valve 1in', 'Pipe Clamp 32mm']],
  ['Adhesives', 'ADH', '35061000', 18, 'KG', ['Epoxy 1kg', 'PVC Solvent 500ml', 'Anaerobic Threadlocker', 'Silicone Sealant Clear', 'PVA Wood Glue 1kg', 'Instant Adhesive 20g', 'Masking Compound', 'Contact Adhesive 1L', 'Hot Melt Stick']],
  ['Lighting', 'LGT', '94051100', 12, 'PCS', ['LED Tube 20W', 'High Bay 100W', 'Panel Light 36W', 'Flood Light 50W', 'Bulkhead Oval', 'Street Light 40W', 'Emergency Light', 'Downlighter 12W', 'Batten 22W']],
  ['Cables & Wiring', 'CBL', '85444900', 18, 'MTR', ['Copper Wire 2.5sqmm', 'Flexible Cable 1.5sqmm', 'Armoured Cable 4C', 'LAN Cat6 Box', 'Welding Cable 16sqmm', 'Coax RG6', 'Flat Cable 3C', 'Control Cable 12C', 'Solar DC Cable 4sqmm']],
  ['Bearings', 'BRG', '84821000', 18, 'PCS', ['Deep Groove 6204', 'Taper Roller 30205', 'Pillow Block UCP205', 'Needle Bearing HK', 'Thrust Ball 51105', 'Spherical 22210', 'Linear Bush LM12', 'Needle Cage K20', 'Adapter Sleeve H305']],
  ['Hydraulics', 'HYD', '84122100', 18, 'PCS', ['Hydraulic Hose 1/2in', 'Quick Coupler ISO', 'Gear Pump 8cc', 'Cylinder 50x200', 'Pressure Gauge 100bar', 'Filter Element 10um', 'Seal Kit Piston', 'Flow Control Valve', 'Breather Filler']],
  ['Office Consumables', 'OFC', '48201000', 12, 'BOX', ['A4 Copier Ream', 'Ball Pen Blue Box', 'File Folder Legal', 'Sticky Notes Pad', 'Toner TN Compatible', 'Stapler Pins', 'Whiteboard Marker', 'Register 200p', 'Lamination Pouch']],
  ['FMCG Sample', 'FMC', '34022000', 18, 'PCS', ['Dishwash Liquid 1L', 'Floor Cleaner 5L', 'Handwash 250ml', 'Glass Cleaner 500ml', 'Tissue Carton', 'Garbage Bag Roll', 'Air Freshener', 'Scrub Pad Pack', 'Laundry Bar']],
  ['Janitorial', 'JAN', '96039000', 18, 'PCS', ['Mop Set Cotton', 'Lobby Dustpan', 'Microfibre Cloth 10', 'Bucket Wringer 20L', 'Toilet Brush', 'Broom Soft', 'Spray Bottle 500ml', 'Caddy Blue', 'Wet Floor Sign']],
  ['HVAC Spares', 'HVC', '84159000', 18, 'PCS', ['Blower Motor 1/4hp', 'Capacitor 45uF', 'Thermostat Digital', 'Filter 20x20', 'Contactor 40A', 'Drain Pump Mini', 'Copper Tube 1/2', 'Insulation Tube', 'Fan Blade 18in']],
  ['Automotive Spares', 'AUT', '87089900', 28, 'PCS', ['Oil Filter Spin-on', 'Brake Pad Set', 'Wiper Blade 22in', 'Spark Plug Iridium', 'Coolant 1L', 'Belt V-ribbed', 'Horn 12V', 'Bulb H4', 'Air Filter Panel']],
  ['Labels & Barcodes', 'LBL', '48211000', 12, 'ROLL', ['Thermal Label 50x25', 'Barcode Ribbon Wax', 'Asset Tag Polyester', 'Shelf Label 70x35', 'Hazard Label Roll', 'Carton Label A6', 'Void Tape Security', 'QR Sticker Sheet', 'Pallet Label 100x150']],
]

const BRANDS = ['Tata', 'Bosch', '3M', 'Pidilite', 'Havells', 'Polycab', 'SKF', 'Godrej', 'Asian Paints', 'Supreme', 'Finolex', 'Stanley']

const UOMS: [string, string][] = [
  ['PCS', 'Each'],
  ['BOX', 'Box'],
  ['KG', 'Kilogram'],
  ['MTR', 'Metre'],
  ['SET', 'Set'],
  ['ROLL', 'Roll'],
  ['LTR', 'Litre'],
  ['PAIR', 'Pair'],
]

const WH_DEFS = [
  ['wh_mum', 'MUM', 'Mumbai Central DC', 'Andheri East, MIDC', 'Mumbai', 'Maharashtra', 'MH', '27', '400069'],
  ['wh_pun', 'PUN', 'Pune Fulfillment', 'Hinjewadi Phase 1', 'Pune', 'Maharashtra', 'MH', '27', '411057'],
  ['wh_blr', 'BLR', 'Bengaluru South', 'Bommasandra Industrial Area', 'Bengaluru', 'Karnataka', 'KA', '29', '560099'],
  ['wh_del', 'DEL', 'Delhi NCR Hub', 'Okhla Industrial Estate', 'New Delhi', 'Delhi', 'DL', '07', '110020'],
  ['wh_hyd', 'HYD', 'Hyderabad Bonded', 'Jeedimetla', 'Hyderabad', 'Telangana', 'TS', '36', '500055'],
  ['wh_che', 'CHE', 'Chennai Spares', 'Ambattur Industrial Estate', 'Chennai', 'Tamil Nadu', 'TN', '33', '600058'],
] as const

const SUPPLIER_NAMES = [
  'Bharat Components Pvt Ltd', 'Deccan Packagings', 'Shakti Electricals', 'Eastern Polymers', 'Konkan Fasteners', 'Malabar Cables',
  'Narmada Hydraulics', 'Peenya Bearings Co', 'Okhla Industrial Supply', 'Ambattur Spares', 'Godavari Adhesives', 'Sahyadri Safety Gear',
  'Indus Lighting Works', 'Western Tools Mart', 'Ganga Polymers', 'Coromandel Electricals', 'Vidarbha Packaging', 'Thane Precision Parts',
  'Whitefield Components', 'Gurugram Industrial Co', 'Secunderabad Bearings', 'Coimbatore Pumps & Spares', 'Jaipur Hand Tools', 'Howrah Metal Works',
]

const CUSTOMER_NAMES = [
  'Acme Retail India', 'Nova Hospitals Chain', 'GreenCart Grocers', 'Metro Hardware Co', 'Lotus Facilities', 'Sagar Hotels Group',
  'Deccan Auto Service', 'BlueLeaf Pharmacies', 'Harbour Engineering', 'Pune Municipal Workshops', 'Kaveri Textiles', 'Northstar Schools',
  'Amber Warehousing', 'Coral Clinics', 'Summit Infra Projects', 'Riverbend Resorts', 'Pixel Print House', 'Orchid Malls',
  'Helios Solar EPC', 'Banyan Co-working', 'Copperpot Kitchens', 'Aster Diagnostics', 'Frontier Rail Catering', 'Monsoon Agri Inputs',
  'Lakeview Apartments Assoc.', 'Quartz Data Centres', 'Saffron Foods Pvt Ltd', 'Ironbridge Fabricators', 'Palm Court Hotels', 'Nimbus Airlines Catering',
  'Teak & Co Furniture', 'UrbanGrid Utilities', 'Crescent Pharma', 'Maple Schools Trust', 'Redclay Ceramics', 'Silverline Logistics',
]

const CITIES = [
  ['Mumbai', 'Maharashtra', 'MH', '27', '400069'],
  ['Pune', 'Maharashtra', 'MH', '27', '411014'],
  ['Bengaluru', 'Karnataka', 'KA', '29', '560058'],
  ['New Delhi', 'Delhi', 'DL', '07', '110020'],
  ['Hyderabad', 'Telangana', 'TS', '36', '500032'],
  ['Chennai', 'Tamil Nadu', 'TN', '33', '600032'],
  ['Ahmedabad', 'Gujarat', 'GJ', '24', '380015'],
  ['Kolkata', 'West Bengal', 'WB', '19', '700091'],
  ['Jaipur', 'Rajasthan', 'RJ', '08', '302017'],
  ['Indore', 'Madhya Pradesh', 'MP', '23', '452010'],
] as const

function party(id: string, code: string, name: string, n: number, kind: 'supplier' | 'customer'): Supplier {
  const city = CITIES[n % CITIES.length]!
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18)
  return {
    id,
    code,
    name,
    gstin: gstin(city[3], n + (kind === 'customer' ? 40 : 0)),
    pan: gstin(city[3], n).slice(2, 12),
    email: `${kind === 'supplier' ? 'ops' : 'accounts'}@${slug}.co.in`,
    phone: `9${String(800000000 + n * 137).slice(0, 9)}`,
    contactName: ['R. Patil', 'S. Iyer', 'A. Khan', 'P. Reddy', 'N. Joshi', 'K. Das'][n % 6]!,
    address1: `${20 + (n % 80)} ${['MIDC Road', 'Ring Road', 'SG Highway', 'Peenya', 'Okhla Phase', 'Ambattur Estate'][n % 6]}`,
    city: city[0],
    state: city[1],
    stateCode: city[2],
    pin: city[4],
    paymentTerms: n % 2 === 0 ? 'Net 30' : 'Net 15',
    address2: n % 3 === 0 ? `Warehouse gate ${1 + (n % 4)}` : '',
    creditLimit: kind === 'supplier' ? 250000 + n * 35000 : 150000 + n * 20000,
    category: kind === 'customer' ? (['Retail', 'Wholesale', 'OEM', 'Distributor'] as const)[n % 4]! : (['OEM', 'Trader', 'Importer'] as const)[n % 3]!,
    documents:
      kind === 'supplier'
        ? [
            {
              id: `${id}_doc_gst`,
              name: 'GST_Certificate.pdf',
              type: 'application/pdf',
              uploadedAt: iso(180 - (n % 20)),
            },
            {
              id: `${id}_doc_msme`,
              name: 'MSME_Udyam.pdf',
              type: 'application/pdf',
              uploadedAt: iso(150 - (n % 15)),
            },
          ]
        : [],
    status: 'active',
    createdAt: iso(200 - (n % 40)),
    updatedAt: iso(12),
    deletedAt: null,
  }
}

function audit(partial: Omit<AuditEntry, 'id' | 'userId' | 'userName'> & { id: string }): AuditEntry {
  return { userId: 'usr_admin', userName: 'Aanya Shah', ...partial }
}

function note(
  partial: Omit<Notification, 'id' | 'read' | 'userId' | 'kind'> & { id: string; kind?: Notification['kind'] },
): Notification {
  return { read: false, userId: null, ...partial, kind: partial.kind ?? 'system' }
}

export function buildSeed(): DomainData {
  const uoms: Uom[] = UOMS.map(([code, name]) => ({ id: `uom_${code.toLowerCase()}`, code, name, deletedAt: null }))
  const uomByCode = Object.fromEntries(uoms.map((u) => [u.code, u.id]))

  const categories = FAMILIES.map((f, i) => ({
    id: `cat_${String(i + 1).padStart(2, '0')}`,
    name: f[0],
    code: f[1],
    parentId: null,
    deletedAt: null,
  }))

  const brands = BRANDS.map((name, i) => ({ id: `brd_${String(i + 1).padStart(2, '0')}`, name, deletedAt: null }))

  const products: Product[] = []
  FAMILIES.forEach((family, fi) => {
    family[5].forEach((name, ni) => {
      const i = products.length
      if (i >= 160) return
      const tracking = i % 11 === 0 && i % 13 === 0 ? 'batch_serial' : i % 11 === 0 ? 'batch' : i % 13 === 0 ? 'serial' : 'none'
      const purchasePrice = round2(48 + ((i * 37) % 2400))
      const salePrice = round2(purchasePrice * (1.22 + (i % 5) * 0.04))
      const preferred = `sup_${String((i % 20) + 1).padStart(2, '0')}`
      products.push({
        id: `prd_${String(i + 1).padStart(4, '0')}`,
        sku: `SF-${family[1]}-${String(i + 1).padStart(4, '0')}`,
        name,
        description: `${name} · ${family[0]} for STOCKFLOW operations. HSN ${family[2]}.`,
        categoryId: categories[fi]!.id,
        brandId: brands[(fi + ni) % brands.length]!.id,
        uomId: uomByCode[family[4]] ?? uoms[0]!.id,
        barcode: `890${String(1000000000 + i).slice(0, 10)}`,
        qrPayload: `stockflow://sku/SF-${family[1]}-${String(i + 1).padStart(4, '0')}`,
        hsnCode: family[2],
        gstRate: family[3],
        tracking,
        trackExpiry: tracking === 'batch' || tracking === 'batch_serial',
        purchasePrice,
        salePrice,
        mrp: round2(salePrice * 1.08),
        reorderLevel: 18,
        reorderQty: 40,
        minStock: 10,
        maxStock: 220,
        imageUrls: [],
        supplierIds: [preferred],
        preferredSupplierId: preferred,
        status: i % 47 === 0 ? 'inactive' : 'active',
        createdAt: iso(180 - (i % 60)),
        updatedAt: iso(i % 15),
        deletedAt: null,
      })
    })
  })

  const warehouseTypes = ['main', 'fulfillment', 'regional', 'regional', 'bonded', 'spare'] as const
  const warehouses: Warehouse[] = WH_DEFS.map((w, i) => ({
    id: w[0],
    code: w[1],
    name: w[2],
    type: warehouseTypes[i] ?? 'regional',
    gstin: w[0] === 'wh_mum' ? '27AABCU9603R1ZM' : gstin(w[7], w[1].charCodeAt(0)),
    address1: w[3],
    city: w[4],
    state: w[5],
    stateCode: w[6],
    pin: w[8],
    phone: '02248931000',
    capacityUnits: 8000 + i * 1200,
    managerUserId: i === 0 ? 'usr_warehouse_manager' : i === 1 ? 'usr_warehouse_staff' : 'usr_operations_manager',
    isDefault: w[0] === 'wh_mum',
    status: 'active',
    createdAt: iso(400),
    updatedAt: iso(3),
    deletedAt: null,
  }))

  const zones: Zone[] = []
  const locations: Location[] = []
  const pickOf: Record<string, string> = {}
  const recvOf: Record<string, string> = {}
  warehouses.forEach((wh) => {
    ;([
      ['receiving', 'RCV', 'Receiving'],
      ['bulk', 'BLK', 'Bulk reserve'],
      ['pick', 'PCK', 'Pick face'],
    ] as const).forEach(([kind, code, label], zi) => {
      const zoneId = `zn_${wh.code.toLowerCase()}_${code.toLowerCase()}`
      zones.push({ id: zoneId, warehouseId: wh.id, code, name: label, kind })
      for (let b = 1; b <= 3; b += 1) {
        const locId = `loc_${wh.code.toLowerCase()}_${code.toLowerCase()}_${b}`
        locations.push({
          id: locId,
          warehouseId: wh.id,
          zoneId,
          code: `${wh.code}-${code}-A0${b}`,
          name: `${label} A0${b}`,
          aisle: 'A',
          rack: String(zi + 1),
          shelf: String(((b - 1) % 3) + 1),
          bin: `0${b}`,
          capacityUnits: kind === 'bulk' ? 800 : kind === 'receiving' ? 400 : 250,
          status: 'active',
        })
        if (kind === 'pick' && b === 1) pickOf[wh.id] = locId
        if (kind === 'receiving' && b === 1) recvOf[wh.id] = locId
      }
    })
  })

  const suppliers: Supplier[] = SUPPLIER_NAMES.map((name, i) => party(`sup_${String(i + 1).padStart(2, '0')}`, `SUP-${String(i + 1).padStart(3, '0')}`, name, i + 1, 'supplier'))
  const customers: Customer[] = CUSTOMER_NAMES.map((name, i) => party(`cus_${String(i + 1).padStart(2, '0')}`, `CUS-${String(i + 1).padStart(3, '0')}`, name, i + 3, 'customer'))

  const whIds = warehouses.map((w) => w.id)
  const users = DEMO_ACCOUNTS.map((a, i) => ({
    id: a.roleKey === 'admin' ? 'usr_admin' : `usr_${a.roleKey}`,
    email: a.email,
    password: DEMO_PASSWORD,
    name: a.name,
    roleKey: a.roleKey,
    roleName: ROLE_LABEL[a.roleKey],
    title: a.title,
    phone: a.phone,
    department:
      a.roleKey === 'admin'
        ? 'Executive'
        : a.roleKey.includes('warehouse') || a.roleKey === 'warehouse_staff'
          ? 'Warehouse'
          : a.roleKey.includes('sales')
            ? 'Sales'
            : a.roleKey.includes('procurement')
              ? 'Procurement'
              : a.roleKey.includes('finance')
                ? 'Finance'
                : a.roleKey.includes('inventory')
                  ? 'Inventory'
                  : a.roleKey === 'auditor'
                    ? 'Compliance'
                    : 'Operations',
    warehouseIds: a.roleKey === 'warehouse_staff' ? ['wh_mum'] : whIds,
    mfaEnabled: true,
    status: 'active' as const,
    lastLoginAt: i === 0 ? iso(1, 8) : iso(3 + i),
    passwordUpdatedAt: iso(120),
    createdAt: iso(120),
    updatedAt: iso(2),
    deletedAt: null,
  }))

  const book = new StockBook()
  products.forEach((product, i) => {
    const wh = warehouses[i % warehouses.length]!
    const second = warehouses[(i + 2) % warehouses.length]!
    const opening = i % 17 === 0 ? 0 : i % 9 === 0 ? 6 : 28 + ((i * 11) % 150)
    if (opening > 0) {
      book.receipt({
        productId: product.id,
        warehouseId: wh.id,
        locationId: pickOf[wh.id]!,
        qty: opening,
        unitCost: product.purchasePrice,
        at: iso(120 - (i % 30)),
        movementType: 'OPENING_BALANCE',
        referenceType: 'OPENING',
        referenceId: 'seed',
        note: 'Opening balance',
      })
    }
    if (i % 3 === 0 && opening > 20) {
      book.receipt({
        productId: product.id,
        warehouseId: second.id,
        locationId: pickOf[second.id]!,
        qty: 12 + (i % 18),
        unitCost: product.purchasePrice,
        at: iso(90),
        movementType: 'OPENING_BALANCE',
        referenceType: 'OPENING',
        referenceId: 'seed',
        note: 'Secondary opening balance',
      })
    }
  })

  const auditLog: AuditEntry[] = []
  const notifications: Notification[] = []
  const pushAudit = (id: string, action: string, module: AuditEntry['module'], entityType: string, entityId: string, summary: string, at: string) => {
    auditLog.push(audit({ id, at, action, module, entityType, entityId, summary }))
  }

  const purchaseOrders: PurchaseOrder[] = []
  const goodsReceipts: GoodsReceipt[] = []
  const poPlan = [
    ...Array.from({ length: 8 }, () => 'closed' as const),
    ...Array.from({ length: 6 }, () => 'received' as const),
    ...Array.from({ length: 5 }, () => 'partially_received' as const),
    ...Array.from({ length: 4 }, () => 'ordered' as const),
    ...Array.from({ length: 3 }, () => 'approved' as const),
    ...Array.from({ length: 3 }, () => 'submitted' as const),
    ...Array.from({ length: 2 }, () => 'draft' as const),
    ...Array.from({ length: 2 }, () => 'rejected' as const),
    ...Array.from({ length: 3 }, () => 'cancelled' as const),
  ]

  poPlan.forEach((status, i) => {
    const supplier = suppliers[i % suppliers.length]!
    const wh = warehouses[i % warehouses.length]!
    const intra = supplier.stateCode === 'MH'
    const lineProducts = [0, 1, 2].map((k) => products[(i * 3 + k) % products.length]!)
    const qty = 16 + (i % 12)
    const lines = lineProducts.map((product, li) => {
      const lineQty = qty - li * 2
      const received =
        status === 'received' || status === 'closed'
          ? lineQty
          : status === 'partially_received'
            ? Math.max(4, Math.floor(lineQty * 0.45))
            : 0
      return makeLine(`pol_${i}_${li}`, product, lineQty, product.purchasePrice, intra, received, 0)
    })
    const poId = `po_${String(i + 1).padStart(3, '0')}`
    const money = totals(lines)
    const orderDate = iso(70 - (i % 40))
    purchaseOrders.push({
      id: poId,
      number: num('PO', i + 1),
      supplierId: supplier.id,
      warehouseId: wh.id,
      status,
      orderDate,
      expectedDate: iso(Math.max(0, 40 - (i % 40))),
      notes: status === 'cancelled' ? 'Cancelled before dispatch.' : status === 'rejected' ? 'Rejected — pricing mismatch.' : 'Purchase order.',
      lines,
      ...money,
      createdAt: orderDate,
      updatedAt: iso(i % 10),
    })
    pushAudit(`aud_po_${i}`, 'create', 'procurement', 'PurchaseOrder', poId, `${num('PO', i + 1)} ${status.replaceAll('_', ' ')}`, orderDate)

    if (status === 'received' || status === 'closed' || status === 'partially_received') {
      const passes = status === 'partially_received' ? 2 : 1
      lines.forEach((line) => {
        const each = Math.floor(line.receivedQty / passes)
        const remainder = line.receivedQty - each * passes
        for (let p = 0; p < passes; p += 1) {
          const q = each + (p === passes - 1 ? remainder : 0)
          if (q <= 0) continue
          const grnIndex = goodsReceipts.length + 1
          const grnId = `grn_${String(grnIndex).padStart(3, '0')}`
          book.receipt({
            productId: line.productId,
            warehouseId: wh.id,
            locationId: recvOf[wh.id]!,
            qty: q,
            unitCost: line.unitPrice,
            at: iso(30 - (i % 20), 7 + p),
            movementType: 'PURCHASE_RECEIPT',
            referenceType: 'GRN',
            referenceId: grnId,
            note: `Receipt against ${num('PO', i + 1)}`,
          })
          goodsReceipts.push({
            id: grnId,
            number: num('GRN', grnIndex),
            purchaseOrderId: poId,
            warehouseId: wh.id,
            locationId: recvOf[wh.id]!,
            status: 'posted',
            receivedAt: iso(30 - (i % 20), 7 + p),
            notes: i % 7 === 0 ? 'Short ship noted on packing list.' : '',
            discrepancy: i % 7 === 0 ? 'short' : i % 11 === 0 ? 'damage' : 'none',
            lines: [{ id: `grnl_${grnIndex}`, productId: line.productId, qty: q, unitCost: line.unitPrice }],
          })
        }
      })
    }
  })

  const adjustments: Adjustment[] = []
  for (let i = 0; i < 24; i += 1) {
    const product = products[(i * 5 + 2) % products.length]!
    const wh = warehouses[i % warehouses.length]!
    const loc = pickOf[wh.id]!
    const want = i % 2 === 0 ? 4 + (i % 5) : -(2 + (i % 3))
    const available = book.availableAt(product.id, wh.id, loc)
    const qtyDelta = want < 0 ? -Math.min(Math.abs(want), Math.floor(available)) : want
    const id = `adj_${String(i + 1).padStart(3, '0')}`
    if (qtyDelta !== 0) {
      book.delta({
        productId: product.id,
        warehouseId: wh.id,
        locationId: loc,
        qtyDelta,
        unitCost: product.purchasePrice,
        at: iso(20 - (i % 15)),
        movementType: 'ADJUSTMENT',
        referenceType: 'ADJ',
        referenceId: id,
        note: qtyDelta > 0 ? 'Found on recount' : 'Shrinkage write-off',
      })
    }
    adjustments.push({
      id,
      number: num('ADJ', i + 1),
      warehouseId: wh.id,
      status: 'posted',
      reason: qtyDelta >= 0 ? 'Recount gain' : 'Shrinkage',
      createdAt: iso(20 - (i % 15)),
      postedAt: iso(20 - (i % 15)),
      lines: [{ id: `adjl_${i}`, productId: product.id, locationId: loc, qtyDelta, reason: qtyDelta >= 0 ? 'Recount gain' : 'Shrinkage' }],
    })
    pushAudit(`aud_adj_${i}`, 'post', 'inventory', 'Adjustment', id, `${num('ADJ', i + 1)} posted`, iso(20 - (i % 15)))
  }

  const cycleCounts: CycleCount[] = []
  for (let i = 0; i < 10; i += 1) {
    const wh = warehouses[i % warehouses.length]!
    const loc = pickOf[wh.id]!
    const lines = [0, 1, 2].map((k) => {
      const product = products[(i * 7 + k) % products.length]!
      const bal = book.find(product.id, wh.id, loc, null)
      const systemQty = bal?.onHand ?? 0
      return { id: `ccl_${i}_${k}`, productId: product.id, locationId: loc, systemQty, countedQty: i < 4 ? null : systemQty }
    })
    cycleCounts.push({
      id: `cc_${String(i + 1).padStart(3, '0')}`,
      number: num('CC', i + 1),
      warehouseId: wh.id,
      status: i < 4 ? 'open' : 'posted',
      createdAt: iso(14 - i),
      postedAt: i < 4 ? null : iso(12 - i),
      lines,
    })
  }

  const transfers: Transfer[] = []
  const makeTransfer = (i: number, status: Transfer['status']) => {
    const from = warehouses[i % warehouses.length]!
    const to = warehouses[(i + 1) % warehouses.length]!
    const fromLoc = pickOf[from.id]!
    const toLoc = pickOf[to.id]!
    const candidates = book.balances.filter((b) => b.warehouseId === from.id && b.locationId === fromLoc && availableOf(b) >= 6)
    const picked = candidates.slice(0, 2)
    if (picked.length === 0) return
    const lines: TransferLine[] = picked.map((b, li) => {
      const qty = Math.min(8, Math.floor(availableOf(b)))
      return { id: `trl_${i}_${li}`, productId: b.productId, qty, inTransitQty: 0, receivedQty: 0, unitCost: b.unitCost }
    })
    const id = `tr_${String(transfers.length + 1).padStart(3, '0')}`
    const number = num('TR', transfers.length + 1)
    if (status === 'received' || status === 'in_transit' || status === 'partially_received') {
      lines.forEach((line) => {
        book.issue({
          productId: line.productId,
          warehouseId: from.id,
          locationId: fromLoc,
          qty: line.qty,
          at: iso(18 - (i % 10)),
          movementType: 'TRANSFER_OUT',
          referenceType: 'TR',
          referenceId: id,
          note: `Dispatch ${number}`,
        })
        if (status === 'in_transit') {
          line.inTransitQty = line.qty
          line.receivedQty = 0
        } else if (status === 'partially_received') {
          const recv = Math.max(1, Math.floor(line.qty / 2))
          line.receivedQty = recv
          line.inTransitQty = round2(line.qty - recv)
          book.receipt({
            productId: line.productId,
            warehouseId: to.id,
            locationId: toLoc,
            qty: recv,
            unitCost: line.unitCost,
            at: iso(16 - (i % 10)),
            movementType: 'TRANSFER_IN',
            referenceType: 'TR',
            referenceId: id,
            note: `Partial receive ${number}`,
          })
        } else {
          line.inTransitQty = 0
          line.receivedQty = line.qty
          book.receipt({
            productId: line.productId,
            warehouseId: to.id,
            locationId: toLoc,
            qty: line.qty,
            unitCost: line.unitCost,
            at: iso(16 - (i % 10)),
            movementType: 'TRANSFER_IN',
            referenceType: 'TR',
            referenceId: id,
            note: `Receive ${number}`,
          })
        }
      })
    }
    transfers.push({
      id,
      number,
      fromWarehouseId: from.id,
      toWarehouseId: to.id,
      fromLocationId: fromLoc,
      toLocationId: toLoc,
      status,
      requestedAt: iso(22 - (i % 12)),
      notes: 'Inter-warehouse replenishment.',
      discrepancy: 'none',
      discrepancyNotes: '',
      lines,
      updatedAt: iso(10),
    })
    pushAudit(`aud_tr_${transfers.length}`, status, 'transfers', 'Transfer', id, `${number} ${status.replaceAll('_', ' ')}`, iso(18))
  }

  for (let i = 0; i < 10; i += 1) makeTransfer(i, 'received')
  for (let i = 0; i < 5; i += 1) makeTransfer(i + 12, 'in_transit')
  for (let i = 0; i < 2; i += 1) makeTransfer(i + 20, 'partially_received')
  for (let i = 0; i < 3; i += 1) makeTransfer(i + 24, 'approved')
  for (let i = 0; i < 3; i += 1) makeTransfer(i + 28, 'requested')
  // One seeded discrepancy example (write-off already applied in notes only; status terminal)
  {
    const from = warehouses[0]!
    const to = warehouses[1]!
    const product = products[2]!
    const id = `tr_${String(transfers.length + 1).padStart(3, '0')}`
    transfers.push({
      id,
      number: num('TR', transfers.length + 1),
      fromWarehouseId: from.id,
      toWarehouseId: to.id,
      fromLocationId: pickOf[from.id]!,
      toLocationId: pickOf[to.id]!,
      status: 'discrepancy',
      requestedAt: iso(14),
      notes: 'Carton damage in transit.',
      discrepancy: 'damage',
      discrepancyNotes: '1 unit damaged — written off from in-transit.',
      lines: [{ id: `trl_disc_1`, productId: product.id, qty: 5, inTransitQty: 0, receivedQty: 4, unitCost: product.purchasePrice }],
      updatedAt: iso(8),
    })
  }
  let filler = 0
  while (transfers.length < 24) {
    const from = warehouses[filler % warehouses.length]!
    const to = warehouses[(filler + 1) % warehouses.length]!
    const id = `tr_${String(transfers.length + 1).padStart(3, '0')}`
    transfers.push({
      id,
      number: num('TR', transfers.length + 1),
      fromWarehouseId: from.id,
      toWarehouseId: to.id,
      fromLocationId: pickOf[from.id]!,
      toLocationId: pickOf[to.id]!,
      status: 'requested',
      requestedAt: iso(6),
      notes: 'Replenishment request.',
      discrepancy: 'none',
      discrepancyNotes: '',
      lines: [{ id: `trl_fill_${filler}`, productId: products[filler % products.length]!.id, qty: 2, inTransitQty: 0, receivedQty: 0, unitCost: products[filler % products.length]!.purchasePrice }],
      updatedAt: iso(4),
    })
    filler += 1
  }

  const salesOrders: SalesOrder[] = []
  const shipments: Shipment[] = []
  const soPlan: { status: SalesOrder['status']; ship?: 'shipped' | 'delivered' }[] = [
    ...Array.from({ length: 12 }, () => ({ status: 'closed' as const, ship: 'delivered' as const })),
    ...Array.from({ length: 10 }, () => ({ status: 'delivered' as const, ship: 'delivered' as const })),
    ...Array.from({ length: 8 }, () => ({ status: 'shipped' as const, ship: 'shipped' as const })),
    ...Array.from({ length: 5 }, () => ({ status: 'reserved' as const })),
    ...Array.from({ length: 3 }, () => ({ status: 'picking' as const })),
    ...Array.from({ length: 3 }, () => ({ status: 'packed' as const })),
    ...Array.from({ length: 3 }, () => ({ status: 'confirmed' as const })),
    ...Array.from({ length: 3 }, () => ({ status: 'draft' as const })),
    ...Array.from({ length: 3 }, () => ({ status: 'cancelled' as const })),
  ]

  soPlan.forEach((plan, i) => {
    const customer = customers[i % customers.length]!
    const wh = warehouses[i % warehouses.length]!
    const loc = pickOf[wh.id]!
    const intra = customer.stateCode === 'MH'
    const pool = book.balances.filter((b) => b.warehouseId === wh.id && b.locationId === loc && (b.batchId ?? null) === null && availableOf(b) >= 2)
    const chosen = pool.slice(0, 2)
    if ((plan.ship || plan.status === 'reserved' || plan.status === 'picking' || plan.status === 'packed') && chosen.length === 0) return
    const lineSrc = (chosen.length ? chosen : book.balances.filter((b) => availableOf(b) >= 0).slice(0, 2)).slice(0, 2)
    if (lineSrc.length === 0) return
    const id = `so_${String(salesOrders.length + 1).padStart(3, '0')}`
    const number = num('SO', salesOrders.length + 1)
    const lines: DocLine[] = []
    lineSrc.forEach((b, li) => {
      const product = products.find((p) => p.id === b.productId)!
      let qty = Math.min(4, Math.floor(availableOf(book.find(product.id, wh.id, loc, null) ?? b)))
      if (!plan.ship && plan.status !== 'reserved' && plan.status !== 'picking' && plan.status !== 'packed') qty = 3
      if (qty <= 0 && (plan.ship || plan.status === 'reserved' || plan.status === 'picking' || plan.status === 'packed')) return
      const useQty = Math.max(qty, plan.ship ? 0 : 1)
      if (useQty <= 0) return
      if (plan.ship) {
        const live = book.availableAt(product.id, wh.id, loc)
        if (live < useQty) return
        book.reserve(product.id, wh.id, loc, useQty)
        book.ship({
          productId: product.id,
          warehouseId: wh.id,
          locationId: loc,
          qty: useQty,
          at: iso(12 - (i % 8)),
          referenceType: 'SO',
          referenceId: id,
          note: `Ship ${number}`,
        })
      } else if (plan.status === 'reserved' || plan.status === 'picking' || plan.status === 'packed') {
        const live = book.availableAt(product.id, wh.id, loc)
        if (live < useQty) return
        book.reserve(product.id, wh.id, loc, useQty)
      }
      lines.push(makeLine(`sol_${salesOrders.length}_${li}`, product, useQty, product.salePrice, intra, 0, plan.ship ? useQty : 0))
    })
    if (lines.length === 0) return
    const orderDate = iso(28 - (i % 20))
    salesOrders.push({
      id,
      number,
      customerId: customer.id,
      warehouseId: wh.id,
      status: plan.status,
      orderDate,
      promisedDate: iso(Math.max(0, 8 - (i % 10))),
      notes: 'Sales order.',
      lines,
      ...totals(lines),
      createdAt: orderDate,
      updatedAt: iso(4),
    })
    pushAudit(`aud_so_row_${salesOrders.length}`, plan.status, 'sales', 'SalesOrder', id, `${number} ${plan.status}`, orderDate)
    if (plan.ship) {
      const shpIndex = shipments.length + 1
      const shippedAt = iso(11 - (i % 8))
      const carriers = ['Delhivery', 'Blue Dart', 'DTDC', 'Xpressbees'] as const
      const carrier = carriers[i % carriers.length]!
      const awb = `AWB${900000 + shpIndex}`
      shipments.push({
        id: `shp_${String(shpIndex).padStart(3, '0')}`,
        number: num('SHP', shpIndex),
        salesOrderId: id,
        warehouseId: wh.id,
        status: plan.ship,
        shippedAt,
        carrier,
        awb,
        events: [
          { id: `se_${shpIndex}_1`, at: shippedAt, label: 'Picked up', location: wh.city },
          { id: `se_${shpIndex}_2`, at: iso(10 - (i % 8)), label: 'In transit', location: 'Hub sortation' },
          ...(plan.ship === 'delivered'
            ? [{ id: `se_${shpIndex}_3`, at: iso(9 - (i % 8)), label: 'Delivered', location: customer.city }]
            : []),
        ],
        lines: lines.map((l, li) => ({ id: `shpl_${shpIndex}_${li}`, productId: l.productId, qty: l.qty })),
      })
    }
  })

  let soFill = 0
  while (salesOrders.length < 48) {
    const customer = customers[soFill % customers.length]!
    const wh = warehouses[soFill % warehouses.length]!
    const product = products[soFill % products.length]!
    const intra = customer.stateCode === 'MH'
    const id = `so_${String(salesOrders.length + 1).padStart(3, '0')}`
    const lines = [makeLine(`sol_fill_${soFill}`, product, 2, product.salePrice, intra, 0, 0)]
    salesOrders.push({
      id,
      number: num('SO', salesOrders.length + 1),
      customerId: customer.id,
      warehouseId: wh.id,
      status: 'draft',
      orderDate: iso(6),
      promisedDate: iso(-4),
      notes: 'Draft held for pricing.',
      lines,
      ...totals(lines),
      createdAt: iso(6),
      updatedAt: iso(2),
    })
    soFill += 1
  }

  const returns: ReturnDoc[] = []
  for (let i = 0; i < 18; i += 1) {
    const kind = i % 2 === 0 ? 'customer' : 'supplier'
    const wh = warehouses[i % warehouses.length]!
    const loc = kind === 'customer' ? pickOf[wh.id]! : recvOf[wh.id]!
    const product = products[(i * 4 + 3) % products.length]!
    const id = `rma_${String(i + 1).padStart(3, '0')}`
    const status = i < 4 ? 'requested' : i < 8 ? 'approved' : i < 16 ? 'received' : 'closed'
    const dispositions = ['restock', 'damaged', 'quarantine'] as const
    const disposition = status === 'received' || status === 'closed' ? dispositions[i % 3]! : null
    if (status === 'received' || status === 'closed') {
      if (kind === 'customer') {
        book.receipt({
          productId: product.id,
          warehouseId: wh.id,
          locationId: loc,
          qty: 2,
          unitCost: product.purchasePrice,
          at: iso(8),
          movementType: 'SALES_RETURN',
          referenceType: 'RMA',
          referenceId: id,
          note: disposition === 'restock' ? 'Customer return restock' : `Customer return → ${disposition}`,
        })
        if (disposition === 'damaged') book.reclass(product.id, wh.id, loc, 'damaged', 2, iso(8), 'Return disposition damaged')
        if (disposition === 'quarantine') book.reclass(product.id, wh.id, loc, 'quarantined', 2, iso(8), 'Return disposition quarantine')
      } else if (book.availableAt(product.id, wh.id, loc) >= 2) {
        book.issue({
          productId: product.id,
          warehouseId: wh.id,
          locationId: loc,
          qty: 2,
          at: iso(8),
          movementType: 'PURCHASE_RETURN',
          referenceType: 'RMA',
          referenceId: id,
          note: 'Return to supplier',
        })
      }
    }
    returns.push({
      id,
      number: num('RMA', i + 1),
      kind,
      status,
      partyId: kind === 'customer' ? customers[i % customers.length]!.id : suppliers[i % suppliers.length]!.id,
      warehouseId: wh.id,
      referenceType: kind === 'customer' ? 'SO' : 'PO',
      referenceId: kind === 'customer' ? salesOrders[i % Math.max(salesOrders.length, 1)]?.id ?? 'so_001' : purchaseOrders[i % purchaseOrders.length]!.id,
      reason: kind === 'customer' ? (['Damaged in transit', 'Wrong item', 'Defective', 'Customer changed mind'] as const)[i % 4]! : 'Quality rejection',
      inspectionNotes: status === 'requested' ? '' : 'Visual QC completed.',
      disposition,
      refundStatus: status === 'closed' ? 'simulated' : 'none',
      replacementSimulated: status === 'closed' && i % 5 === 0,
      createdAt: iso(15 - (i % 10)),
      lines: [{ id: `rmal_${i}`, productId: product.id, qty: 2, unitPrice: kind === 'customer' ? product.salePrice : product.purchasePrice }],
    })
    pushAudit(`aud_rma_${i}`, status, 'returns', 'Return', id, `${num('RMA', i + 1)} ${status}`, iso(9))
  }

  book.balances
    .filter((b) => availableOf(b) >= 3 && (b.batchId ?? null) === null)
    .slice(0, 8)
    .forEach((b, i) => {
      const qty = i % 2 === 0 ? 1 : 2
      if (availableOf(b) < qty) return
      book.reclass(b.productId, b.warehouseId, b.locationId, i % 2 === 0 ? 'damaged' : 'quarantined', qty, iso(5), i % 2 === 0 ? 'Transit damage held on site' : 'QC hold')
    })

  const batches: Batch[] = []
  products
    .filter((p) => p.tracking === 'batch' || p.tracking === 'batch_serial')
    .forEach((product) => {
      const onHand = book.balances.filter((b) => b.productId === product.id).reduce((s, b) => s + b.onHand, 0)
      const parts = 3
      for (let n = 0; n < parts; n += 1) {
        const wh = warehouses[(batches.length + n) % warehouses.length]!
        const expiresOn = n === 0 ? iso(10) : n === 1 ? iso(-30) : iso(-200)
        const expired = new Date(expiresOn).getTime() < Date.now()
        batches.push({
          id: `bat_${String(batches.length + 1).padStart(3, '0')}`,
          productId: product.id,
          code: `LOT-${product.sku.slice(-4)}-${n + 1}`,
          manufacturedOn: iso(200 + n * 5),
          expiresOn,
          qty: round2(Math.max(1, onHand / parts)),
          warehouseId: wh.id,
          locationId: pickOf[wh.id] ?? null,
          supplierBatchRef: `SUP-LOT-${n + 1}`,
          status: n === 2 ? 'quarantine' : expired ? 'expired' : 'released',
        })
      }
    })

  const serials: Serial[] = []
  products
    .filter((p) => p.tracking === 'serial' || p.tracking === 'batch_serial')
    .forEach((product) => {
      const onHand = Math.round(book.balances.filter((b) => b.productId === product.id).reduce((s, b) => s + b.onHand, 0))
      const count = Math.max(4, Math.min(onHand, 8))
      for (let n = 0; n < count; n += 1) {
        const wh = warehouses[n % warehouses.length]!
        const status = n < Math.min(onHand, count) ? 'in_stock' : 'shipped'
        const at = iso(40 - n)
        serials.push({
          id: `ser_${String(serials.length + 1).padStart(4, '0')}`,
          productId: product.id,
          serial: `SN${product.sku.replace(/[^A-Z0-9]/g, '').slice(-6)}${String(n + 1).padStart(3, '0')}`,
          warehouseId: wh.id,
          status,
          history: [
            { id: `sh_${serials.length}_1`, at, label: 'Registered', referenceType: 'SEED', referenceId: product.id },
            ...(status === 'shipped'
              ? [{ id: `sh_${serials.length}_2`, at: iso(12 - n), label: 'Shipped', referenceType: 'SO', referenceId: 'so_seed' }]
              : []),
          ],
        })
      }
    })
  while (serials.length < 80) {
    const product = products[serials.length % products.length]!
    serials.push({
      id: `ser_${String(serials.length + 1).padStart(4, '0')}`,
      productId: product.id,
      serial: `SNX${String(serials.length + 1).padStart(6, '0')}`,
      warehouseId: warehouses[serials.length % warehouses.length]!.id,
      status: 'shipped',
      history: [{ id: `shx_${serials.length}`, at: iso(20), label: 'Shipped', referenceType: 'SO', referenceId: 'so_seed' }],
    })
  }

  const invoices: Invoice[] = []
  const payments: Payment[] = []
  salesOrders
    .filter((so) => so.status === 'delivered' || so.status === 'shipped')
    .forEach((so, i) => {
      const id = `inv_${String(invoices.length + 1).padStart(3, '0')}`
      const total = so.grandTotal
      const paid = i % 3 === 0 ? total : i % 3 === 1 ? round2(total * 0.4) : 0
      invoices.push({
        id,
        number: num('INV', invoices.length + 1),
        kind: 'sales',
        partyId: so.customerId,
        referenceType: 'SO',
        referenceId: so.id,
        status: paid >= total && total > 0 ? 'paid' : paid > 0 ? 'partial' : 'open',
        issuedOn: so.updatedAt,
        dueOn: iso(-20 + (i % 25)),
        taxable: so.subtotal,
        cgst: round2(so.lines.reduce((s, l) => s + l.cgst, 0)),
        sgst: round2(so.lines.reduce((s, l) => s + l.sgst, 0)),
        igst: round2(so.lines.reduce((s, l) => s + l.igst, 0)),
        total,
        paid,
      })
      if (paid > 0) {
        payments.push({
          id: `pay_${String(payments.length + 1).padStart(3, '0')}`,
          number: num('PAY', payments.length + 1),
          invoiceId: id,
          amount: paid,
          mode: (['NEFT', 'RTGS', 'UPI', 'Cheque'] as const)[i % 4]!,
          paidOn: iso(3),
          reference: `UTR${100000 + i}`,
        })
      }
    })

  purchaseOrders
    .filter((po) => po.status === 'received' || po.status === 'closed')
    .slice(0, 8)
    .forEach((po, i) => {
      invoices.push({
        id: `inv_${String(invoices.length + 1).padStart(3, '0')}`,
        number: num('INV', invoices.length + 1),
        kind: 'purchase',
        partyId: po.supplierId,
        referenceType: 'PO',
        referenceId: po.id,
        status: i % 2 === 0 ? 'open' : 'partial',
        issuedOn: po.updatedAt,
        dueOn: iso(-10),
        taxable: po.subtotal,
        cgst: round2(po.lines.reduce((s, l) => s + l.cgst, 0)),
        sgst: round2(po.lines.reduce((s, l) => s + l.sgst, 0)),
        igst: round2(po.lines.reduce((s, l) => s + l.igst, 0)),
        total: po.grandTotal,
        paid: i % 2 === 0 ? 0 : round2(po.grandTotal * 0.5),
      })
    })

  const requisitions: Requisition[] = Array.from({ length: 12 }, (_, i) => ({
    id: `pr_${String(i + 1).padStart(3, '0')}`,
    number: num('PR', i + 1),
    warehouseId: warehouses[i % warehouses.length]!.id,
    status: i < 4 ? 'converted' : i < 9 ? 'submitted' : 'draft',
    neededBy: iso(-7),
    notes: 'Replenishment request from pick face.',
    lines: [0, 1].map((k) => ({ id: `prl_${i}_${k}`, productId: products[(i * 2 + k) % products.length]!.id, qty: 20 + k * 5 })),
    purchaseOrderId: i < 4 ? purchaseOrders[i]!.id : null,
    createdAt: iso(16 - i),
  }))

  products.forEach((product) => {
    const onHand = book.balances.filter((b) => b.productId === product.id).reduce((s, b) => s + b.onHand, 0)
    const reserved = book.balances.filter((b) => b.productId === product.id).reduce((s, b) => s + b.reserved, 0)
    const damaged = book.balances.filter((b) => b.productId === product.id).reduce((s, b) => s + b.damaged, 0)
    const quarantined = book.balances.filter((b) => b.productId === product.id).reduce((s, b) => s + b.quarantined, 0)
    const available = onHand - reserved - damaged - quarantined
    if (available <= product.reorderLevel && notifications.length < 28) {
      notifications.push(
        note({
          id: `ntf_${String(notifications.length + 1).padStart(3, '0')}`,
          title: available <= 0 ? 'Stockout' : 'Below reorder level',
          body: `${product.sku} available ${round2(available)} against reorder ${product.reorderLevel}.`,
          module: 'inventory',
          href: `/app/products/${product.id}`,
          tone: available <= 0 ? 'danger' : 'warning',
          kind: available <= 0 ? 'out_of_stock' : 'low_stock',
          createdAt: iso(2),
        }),
      )
    }
  })

  transfers
    .filter((t) => t.status === 'in_transit')
    .forEach((t) => {
      notifications.push(
        note({
          id: `ntf_${String(notifications.length + 1).padStart(3, '0')}`,
          title: 'Transfer in transit',
          body: `${t.number} is on the move and not yet received.`,
          module: 'transfers',
          href: `/app/transfers/${t.id}`,
          tone: 'info',
          kind: 'transfer_alert',
          createdAt: iso(1),
        }),
      )
    })

  while (notifications.length < 28) {
    notifications.push(
      note({
        id: `ntf_${String(notifications.length + 1).padStart(3, '0')}`,
        title: 'Approval waiting',
        body: 'A purchase or transfer document is waiting on an approver.',
        module: 'procurement',
        href: '/app/procurement/orders',
        tone: 'warning',
        kind: 'pending_approval',
        createdAt: iso(notifications.length % 6),
      }),
    )
  }

  pushAudit('aud_seed', 'seed', 'settings', 'Dataset', 'seed', 'Dataset loaded for STOCKFLOW Private Limited.', NOW)
  while (auditLog.length < 80) {
    const po = purchaseOrders[auditLog.length % purchaseOrders.length]!
    pushAudit(`aud_fill_${auditLog.length}`, 'view', 'audit', 'PurchaseOrder', po.id, `Reviewed ${po.number} during period close.`, iso(auditLog.length % 12))
  }

  const taxConfig: TaxConfig = {
    id: 'tax_in_gst',
    name: 'India GST',
    gstRates: [0, 5, 12, 18, 28],
    defaultIntraState: true,
    companyStateCode: 'MH',
    createdAt: NOW,
    updatedAt: NOW,
  }

  const variants: ProductVariant[] = products.slice(0, 12).flatMap((p, i) => [
    {
      id: `var_${String(i * 2 + 1).padStart(3, '0')}`,
      productId: p.id,
      sku: `${p.sku}-STD`,
      name: `${p.name} · Standard`,
      attributes: { pack: 'standard' },
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    },
    {
      id: `var_${String(i * 2 + 2).padStart(3, '0')}`,
      productId: p.id,
      sku: `${p.sku}-BULK`,
      name: `${p.name} · Bulk`,
      attributes: { pack: 'bulk' },
      status: 'active',
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    },
  ])

  const reservations: StockReservation[] = salesOrders
    .filter((so) => so.status === 'reserved' || so.status === 'picking' || so.status === 'packed')
    .flatMap((so, idx) =>
      so.lines.slice(0, 1).map((line, li) => ({
        id: `rsv_${String(idx * 2 + li + 1).padStart(3, '0')}`,
        productId: line.productId,
        warehouseId: so.warehouseId,
        locationId: locations.find((l) => l.warehouseId === so.warehouseId)?.id ?? locations[0]!.id,
        batchId: null,
        qty: line.qty,
        referenceType: 'SO' as const,
        referenceId: so.id,
        status: 'open' as const,
        createdAt: so.createdAt,
        updatedAt: so.updatedAt,
      })),
    )

  const data: DomainData = {
    meta: {
      seedVersion: SEED_VERSION,
      seededAt: NOW,
      companyNote: 'STOCKFLOW Private Limited — multi-warehouse inventory operations.',
    },
    company: {
      legalName: 'STOCKFLOW Private Limited',
      tradeName: 'STOCKFLOW',
      gstin: '27AABCU9603R1ZM',
      pan: 'AABCU9603R',
      address1: 'Andheri East, MIDC',
      city: 'Mumbai',
      state: 'Maharashtra',
      stateCode: 'MH',
      pin: '400069',
      phone: '02248931000',
      email: 'hello@stockflow.demo',
      fyLabel: 'FY 2026–27',
    },
    taxConfig,
    users,
    categories,
    brands,
    uoms,
    products,
    variants,
    suppliers,
    customers,
    warehouses,
    zones,
    locations,
    balances: book.balances,
    reservations,
    ledger: book.ledger,
    requisitions,
    purchaseOrders,
    goodsReceipts,
    salesOrders,
    shipments,
    transfers,
    adjustments,
    cycleCounts,
    batches: batches.slice(0, Math.max(40, batches.length)),
    serials: serials.slice(0, Math.max(80, serials.length)),
    returns,
    invoices,
    payments,
    notifications,
    audit: auditLog,
    scans: [
      { id: 'scn_001', at: iso(1, 9), userId: 'usr_warehouse_staff', code: products[1]!.barcode, result: `Matched ${products[1]!.sku}`, productId: products[1]!.id, locationId: null },
      { id: 'scn_002', at: iso(1, 10), userId: 'usr_warehouse_staff', code: locations[2]!.code, result: `Location ${locations[2]!.code}`, productId: null, locationId: locations[2]!.id },
    ],
    sequences: {
      PO: purchaseOrders.length + 1,
      SO: salesOrders.length + 1,
      TR: transfers.length + 1,
      GRN: goodsReceipts.length + 1,
      PR: requisitions.length + 1,
      INV: invoices.length + 1,
      PAY: payments.length + 1,
      ADJ: adjustments.length + 1,
      RMA: returns.length + 1,
      CC: cycleCounts.length + 1,
      SHP: shipments.length + 1,
    },
  }

  assertSeed(data)
  return data
}

export function assertSeed(data: DomainData) {
  const mins: [string, number, number][] = [
    ['products', data.products.length, 150],
    ['categories', data.categories.length, 15],
    ['brands', data.brands.length, 8],
    ['uoms', data.uoms.length, 6],
    ['suppliers', data.suppliers.length, 20],
    ['customers', data.customers.length, 30],
    ['warehouses', data.warehouses.length, 5],
    ['zones', data.zones.length, 10],
    ['locations', data.locations.length, 30],
    ['balances', data.balances.length, 100],
    ['ledger', data.ledger.length, 200],
    ['purchaseOrders', data.purchaseOrders.length, 30],
    ['goodsReceipts', data.goodsReceipts.length, 20],
    ['salesOrders', data.salesOrders.length, 40],
    ['shipments', data.shipments.length, 20],
    ['transfers', data.transfers.length, 20],
    ['adjustments', data.adjustments.length, 24],
    ['batches', data.batches.length, 30],
    ['serials', data.serials.length, 50],
    ['returns', data.returns.length, 15],
    ['notifications', data.notifications.length, 20],
    ['audit', data.audit.length, 50],
    ['invoices', data.invoices.length, 15],
    ['requisitions', data.requisitions.length, 10],
    ['users', data.users.length, 9],
  ]
  mins.forEach(([label, actual, min]) => {
    if (actual < min) throw new Error(`Seed ${label} ${actual} is below minimum ${min}`)
  })
  data.balances.forEach((b) => {
    if (b.onHand < -0.001) throw new Error(`Negative on-hand ${b.id}`)
    if (b.reserved + b.damaged + b.quarantined - b.onHand > 0.05) throw new Error(`Bucket overflow ${b.id}`)
  })
  data.transfers.forEach((t) => {
    t.lines.forEach((line) => {
      if (t.status === 'in_transit' && (line.inTransitQty !== line.qty || line.receivedQty !== 0)) {
        throw new Error(`In-transit mismatch ${t.number}`)
      }
      if (t.status === 'received' && (line.inTransitQty !== 0 || line.receivedQty !== line.qty)) {
        throw new Error(`Received transfer mismatch ${t.number}`)
      }
    })
  })
  const productIds = new Set(data.products.map((p) => p.id))
  const warehouseIds = new Set(data.warehouses.map((w) => w.id))
  const locationIds = new Set(data.locations.map((l) => l.id))
  const zoneIds = new Set(data.zones.map((z) => z.id))
  const batchIds = new Set(data.batches.map((b) => b.id))
  const supplierIds = new Set(data.suppliers.map((s) => s.id))
  const customerIds = new Set(data.customers.map((c) => c.id))
  const userIds = new Set(data.users.map((u) => u.id))
  const poIds = new Set(data.purchaseOrders.map((p) => p.id))
  const soIds = new Set(data.salesOrders.map((s) => s.id))

  data.zones.forEach((z) => {
    if (!warehouseIds.has(z.warehouseId)) throw new Error(`Zone warehouse FK ${z.id}`)
  })
  data.locations.forEach((l) => {
    if (!warehouseIds.has(l.warehouseId)) throw new Error(`Location warehouse FK ${l.id}`)
    if (!zoneIds.has(l.zoneId)) throw new Error(`Location zone FK ${l.id}`)
  })
  data.balances.forEach((b) => {
    if (!productIds.has(b.productId)) throw new Error(`Balance product FK ${b.productId}`)
    if (!warehouseIds.has(b.warehouseId)) throw new Error(`Balance warehouse FK ${b.id}`)
    if (!locationIds.has(b.locationId)) throw new Error(`Balance location FK ${b.id}`)
    if (b.batchId && !batchIds.has(b.batchId)) throw new Error(`Balance batch FK ${b.id}`)
  })
  data.batches.forEach((b) => {
    if (!productIds.has(b.productId)) throw new Error(`Batch product FK ${b.id}`)
  })
  data.serials.forEach((s) => {
    if (!productIds.has(s.productId)) throw new Error(`Serial product FK ${s.id}`)
    if (!warehouseIds.has(s.warehouseId)) throw new Error(`Serial warehouse FK ${s.id}`)
  })
  data.purchaseOrders.forEach((po) => {
    if (!supplierIds.has(po.supplierId)) throw new Error(`PO supplier FK ${po.number}`)
    if (!warehouseIds.has(po.warehouseId)) throw new Error(`PO warehouse FK ${po.number}`)
    po.lines.forEach((line) => {
      if (!productIds.has(line.productId)) throw new Error(`PO line product FK ${po.number}`)
    })
  })
  data.goodsReceipts.forEach((grn) => {
    if (!poIds.has(grn.purchaseOrderId)) throw new Error(`GRN PO FK ${grn.number}`)
    if (!warehouseIds.has(grn.warehouseId)) throw new Error(`GRN warehouse FK ${grn.number}`)
    if (!locationIds.has(grn.locationId)) throw new Error(`GRN location FK ${grn.number}`)
  })
  data.salesOrders.forEach((so) => {
    if (!customerIds.has(so.customerId)) throw new Error(`SO customer FK ${so.number}`)
    if (!warehouseIds.has(so.warehouseId)) throw new Error(`SO warehouse FK ${so.number}`)
    so.lines.forEach((line) => {
      if (!productIds.has(line.productId)) throw new Error(`SO line product FK ${so.number}`)
    })
  })
  data.shipments.forEach((shp) => {
    if (!soIds.has(shp.salesOrderId)) throw new Error(`Shipment SO FK ${shp.number}`)
    if (!warehouseIds.has(shp.warehouseId)) throw new Error(`Shipment warehouse FK ${shp.number}`)
  })
  data.transfers.forEach((tr) => {
    if (!warehouseIds.has(tr.fromWarehouseId) || !warehouseIds.has(tr.toWarehouseId)) throw new Error(`Transfer warehouse FK ${tr.number}`)
    if (!locationIds.has(tr.fromLocationId) || !locationIds.has(tr.toLocationId)) throw new Error(`Transfer location FK ${tr.number}`)
    tr.lines.forEach((line) => {
      if (!productIds.has(line.productId)) throw new Error(`Transfer line product FK ${tr.number}`)
    })
  })
  data.returns.forEach((r) => {
    if (!warehouseIds.has(r.warehouseId)) throw new Error(`Return warehouse FK ${r.number}`)
    if (r.kind === 'customer' && !customerIds.has(r.partyId)) throw new Error(`Return customer FK ${r.number}`)
    if (r.kind === 'supplier' && !supplierIds.has(r.partyId)) throw new Error(`Return supplier FK ${r.number}`)
    r.lines.forEach((line) => {
      if (!productIds.has(line.productId)) throw new Error(`Return line product FK ${r.number}`)
    })
  })
  data.users.forEach((u) => {
    u.warehouseIds.forEach((wid) => {
      if (!warehouseIds.has(wid)) throw new Error(`User warehouse FK ${u.email}`)
    })
  })
  data.invoices.forEach((inv) => {
    if (inv.kind === 'purchase' && !supplierIds.has(inv.partyId)) throw new Error(`Invoice supplier FK ${inv.number}`)
    if (inv.kind === 'sales' && !customerIds.has(inv.partyId)) throw new Error(`Invoice customer FK ${inv.number}`)
  })
  data.audit.forEach((a) => {
    if (a.userId && !userIds.has(a.userId)) throw new Error(`Audit actor FK ${a.id}`)
  })
}
