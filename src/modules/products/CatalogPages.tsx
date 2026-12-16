import { zodResolver } from '@hookform/resolvers/zod'
import type { ColumnDef } from '@tanstack/react-table'
import { useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import QRCode from 'react-qr-code'
import { Link, useNavigate, useParams } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { z } from 'zod'
import { BackLink, EmptyState, Kpi, Money, PageHeader, Panel, SectionHeading, StatusBadge } from '@/components/common/chrome'
import { cn } from '@/lib/cn'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { PermissionGate } from '@/components/common/PermissionGate'
import { DataTable } from '@/components/tables/DataTable'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/primitives'
import { Field, SelectInput, TextArea, TextInput } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { exportTable } from '@/lib/export/exportData'
import { formatQty } from '@/lib/money'
import { run } from '@/lib/run'
import {
  archiveProducts,
  bulkUpdateProducts,
  createBrand,
  createCategory,
  createProduct,
  createUom,
  duplicateProduct,
  importProductsFromRows,
  suggestProductBarcode,
  suggestProductSku,
  updateProduct,
  upsertProductVariant,
  type ProductInput,
} from '@/lib/services/operations'
import { availableQty, nameOf } from '@/lib/selectors'
import { useDomainStore } from '@/stores/domainStore'
import type { Brand, Category, Product, Uom } from '@/types'

const catalogNav = [
  { id: 'products', label: 'Products', to: '/app/products' },
  { id: 'categories', label: 'Categories', to: '/app/categories' },
  { id: 'brands', label: 'Brands', to: '/app/brands' },
  { id: 'uom', label: 'UOM', to: '/app/uom' },
] as const

function CatalogNav({ active }: { active: (typeof catalogNav)[number]['id'] }) {
  return (
    <nav
      aria-label="Catalog sections"
      className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2"
    >
      {catalogNav.map((item) => {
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

function productCountBy(
  products: Product[],
  key: 'categoryId' | 'brandId' | 'uomId',
  id: string,
) {
  return products.filter((p) => !p.deletedAt && p[key] === id).length
}

const schema = z
  .object({
    name: z.string().min(2, 'Name is required'),
    sku: z.string().min(3, 'SKU is required'),
    description: z.string().min(2),
    categoryId: z.string().min(1),
    brandId: z.string().min(1),
    uomId: z.string().min(1),
    barcode: z.string().min(8),
    hsnCode: z.string().min(4),
    gstRate: z.coerce.number().min(0).max(100),
    tracking: z.enum(['none', 'batch', 'serial', 'batch_serial']),
    trackExpiry: z.boolean(),
    purchasePrice: z.coerce.number().nonnegative(),
    salePrice: z.coerce.number().nonnegative(),
    mrp: z.coerce.number().nonnegative(),
    reorderLevel: z.coerce.number().nonnegative(),
    reorderQty: z.coerce.number().nonnegative(),
    minStock: z.coerce.number().nonnegative(),
    maxStock: z.coerce.number().nonnegative(),
    preferredSupplierId: z.string().optional(),
    status: z.enum(['active', 'inactive', 'discontinued']),
  })
  .refine((v) => v.maxStock >= v.minStock, { message: 'Max stock must be ≥ min stock', path: ['maxStock'] })

type FormValues = z.infer<typeof schema>

function ProductForm({ mode }: { mode: 'create' | 'edit' }) {
  const { productId } = useParams()
  const navigate = useNavigate()
  const data = useDomainStore((s) => s.data)
  const existing = data.products.find((p) => p.id === productId)
  const [images, setImages] = useState<string[]>(existing?.imageUrls ?? [])
  const [supplierIds, setSupplierIds] = useState<string[]>(existing?.supplierIds ?? [])
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: existing
      ? {
          name: existing.name,
          sku: existing.sku,
          description: existing.description,
          categoryId: existing.categoryId,
          brandId: existing.brandId,
          uomId: existing.uomId,
          barcode: existing.barcode,
          hsnCode: existing.hsnCode,
          gstRate: existing.gstRate,
          tracking: existing.tracking,
          trackExpiry: existing.trackExpiry,
          purchasePrice: existing.purchasePrice,
          salePrice: existing.salePrice,
          mrp: existing.mrp,
          reorderLevel: existing.reorderLevel,
          reorderQty: existing.reorderQty,
          minStock: existing.minStock,
          maxStock: existing.maxStock,
          preferredSupplierId: existing.preferredSupplierId ?? '',
          status: existing.status,
        }
      : {
          name: '',
          sku: suggestProductSku(),
          description: '',
          categoryId: data.categories[0]?.id ?? '',
          brandId: data.brands[0]?.id ?? '',
          uomId: data.uoms[0]?.id ?? '',
          barcode: suggestProductBarcode(),
          hsnCode: '73181500',
          gstRate: 18,
          tracking: 'none',
          trackExpiry: false,
          purchasePrice: 100,
          salePrice: 128,
          mrp: 140,
          reorderLevel: 18,
          reorderQty: 40,
          minStock: 10,
          maxStock: 200,
          preferredSupplierId: data.suppliers[0]?.id ?? '',
          status: 'active',
        },
  })

  if (mode === 'edit' && !existing) return <p>Product not found.</p>

  const toInput = (values: FormValues): ProductInput => ({
    ...values,
    preferredSupplierId: values.preferredSupplierId || null,
    supplierIds: supplierIds.length ? supplierIds : values.preferredSupplierId ? [values.preferredSupplierId] : [],
    imageUrls: images,
  })

  return (
    <div className="w-full max-w-3xl">
      <BackLink to="/app/products">Back to catalog</BackLink>
      <PageHeader
        title={mode === 'create' ? 'New SKU' : existing?.sku ?? 'Edit SKU'}
        description="INR pricing, GST/HSN, tracking flags, supplier mapping and local image upload."
      />
      <form
        className="grid gap-4 sf-surface p-5 md:grid-cols-2"
        onSubmit={form.handleSubmit((values) => {
          const input = toInput(values)
          if (mode === 'create') {
            let id = ''
            const ok = run(() => {
              id = createProduct(input).id
            }, 'Product created')
            if (ok) navigate(`/app/products/${id}`)
          } else if (existing) {
            const ok = run(() => updateProduct(existing.id, input), 'Product updated')
            if (ok) navigate(`/app/products/${existing.id}`)
          }
        })}
      >
        <Field label="Name" error={form.formState.errors.name?.message}>
          <TextInput {...form.register('name')} />
        </Field>
        <Field label="SKU" error={form.formState.errors.sku?.message}>
          <div className="flex gap-2">
            <TextInput className="mono" {...form.register('sku')} />
            {mode === 'create' ? (
              <Button type="button" variant="outline" onClick={() => form.setValue('sku', suggestProductSku())}>
                Auto
              </Button>
            ) : null}
          </div>
        </Field>
        <Field label="Category">
          <SelectInput {...form.register('categoryId')}>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Brand">
          <SelectInput {...form.register('brandId')}>
            {data.brands.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Unit">
          <SelectInput {...form.register('uomId')}>
            {data.uoms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Status">
          <SelectInput {...form.register('status')}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="discontinued">Discontinued</option>
          </SelectInput>
        </Field>
        <Field label="Tracking">
          <SelectInput {...form.register('tracking')}>
            <option value="none">None</option>
            <option value="batch">Batch</option>
            <option value="serial">Serial</option>
            <option value="batch_serial">Batch and serial</option>
          </SelectInput>
        </Field>
        <label className="flex items-center gap-2 self-end text-sm">
          <Checkbox checked={form.watch('trackExpiry')} onCheckedChange={(v) => form.setValue('trackExpiry', v)} />
          Expiry tracking
        </label>
        <Field label="Barcode">
          <div className="flex gap-2">
            <TextInput className="mono" {...form.register('barcode')} />
            {mode === 'create' ? (
              <Button type="button" variant="outline" onClick={() => form.setValue('barcode', suggestProductBarcode())}>
                Auto
              </Button>
            ) : null}
          </div>
        </Field>
        <Field label="HSN">
          <TextInput className="mono" {...form.register('hsnCode')} />
        </Field>
        <Field label="GST %">
          <TextInput type="number" {...form.register('gstRate')} />
        </Field>
        <Field label="Preferred supplier">
          <SelectInput {...form.register('preferredSupplierId')}>
            <option value="">None</option>
            {data.suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Purchase / cost">
          <TextInput type="number" step="0.01" {...form.register('purchasePrice')} />
        </Field>
        <Field label="Selling price">
          <TextInput type="number" step="0.01" {...form.register('salePrice')} />
        </Field>
        <Field label="MRP">
          <TextInput type="number" step="0.01" {...form.register('mrp')} />
        </Field>
        <Field label="Reorder level">
          <TextInput type="number" {...form.register('reorderLevel')} />
        </Field>
        <Field label="Reorder qty">
          <TextInput type="number" {...form.register('reorderQty')} />
        </Field>
        <Field label="Min stock">
          <TextInput type="number" {...form.register('minStock')} />
        </Field>
        <Field label="Max stock" error={form.formState.errors.maxStock?.message}>
          <TextInput type="number" {...form.register('maxStock')} />
        </Field>
        <div className="md:col-span-2">
          <Field label="Description">
            <TextArea {...form.register('description')} />
          </Field>
        </div>
        <div className="md:col-span-2 space-y-2">
          <p className="text-xs font-medium text-secondary-text">Supplier mapping</p>
          <div className="grid max-h-36 gap-1 overflow-auto rounded-[10px] border border-border p-2 sm:grid-cols-2">
            {data.suppliers.slice(0, 24).map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-xs">
                <Checkbox
                  checked={supplierIds.includes(s.id)}
                  onCheckedChange={(v) =>
                    setSupplierIds((prev) => (v ? [...prev, s.id] : prev.filter((id) => id !== s.id)))
                  }
                />
                {s.name}
              </label>
            ))}
          </div>
        </div>
        <div className="md:col-span-2 space-y-2">
          <p className="text-xs font-medium text-secondary-text">Product images (local)</p>
          <div className="flex flex-wrap gap-2">
            {images.map((src) => (
              <div key={src.slice(0, 32)} className="relative">
                <img src={src} alt="" className="h-16 w-16 rounded-md border border-border object-cover" />
                <button
                  type="button"
                  className="absolute -right-1 -top-1 rounded-full bg-danger px-1 text-[10px] text-white"
                  onClick={() => setImages((prev) => prev.filter((x) => x !== src))}
                >
                  ×
                </button>
              </div>
            ))}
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
                  reader.onload = () => setImages((prev) => [...prev, String(reader.result)].slice(0, 6))
                  reader.readAsDataURL(file)
                }
                input.click()
              }}
            >
              Upload image
            </Button>
          </div>
        </div>
        <div className="md:col-span-2 flex gap-2">
          <Button type="submit">{mode === 'create' ? 'Create SKU' : 'Save changes'}</Button>
          <Button type="button" variant="outline" onClick={() => navigate('/app/products')}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}

export function ProductsPage() {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [categoryId, setCategoryId] = useState('all')
  const [brandId, setBrandId] = useState('all')
  const [status, setStatus] = useState('all')
  const [bulkOpen, setBulkOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkStatus, setBulkStatus] = useState<Product['status']>('active')

  const liveProducts = useMemo(() => data.products.filter((p) => !p.deletedAt), [data.products])

  const stats = useMemo(() => {
    const active = liveProducts.filter((p) => p.status === 'active').length
    const inactive = liveProducts.filter((p) => p.status !== 'active').length
    const lowStock = liveProducts.filter((p) => availableQty(data.balances, p.id) <= p.reorderLevel).length
    const tracked = liveProducts.filter((p) => p.tracking !== 'none').length
    return { total: liveProducts.length, active, inactive, lowStock, tracked }
  }, [liveProducts, data.balances])

  const rows = useMemo(
    () =>
      liveProducts.filter(
        (p) =>
          (categoryId === 'all' || p.categoryId === categoryId) &&
          (brandId === 'all' || p.brandId === brandId) &&
          (status === 'all' || p.status === status),
      ),
    [liveProducts, categoryId, brandId, status],
  )

  const columns = useMemo<ColumnDef<Product, unknown>[]>(
    () => [
      {
        accessorKey: 'sku',
        header: 'SKU',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="mono text-xs font-semibold">{row.original.sku}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{row.original.barcode}</p>
          </div>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Product',
        cell: ({ row }) => (
          <div className="min-w-0 max-w-[240px]">
            <p className="truncate font-medium">{row.original.name}</p>
            <p className="mt-0.5 text-[11px] capitalize text-muted-foreground">
              {row.original.tracking.replaceAll('_', ' ')}
              {row.original.trackExpiry ? ' · expiry' : ''}
            </p>
          </div>
        ),
      },
      { id: 'category', header: 'Category', accessorFn: (p) => nameOf(data.categories, p.categoryId) },
      { id: 'brand', header: 'Brand', accessorFn: (p) => nameOf(data.brands, p.brandId) },
      {
        id: 'available',
        header: 'Available',
        accessorFn: (p) => availableQty(data.balances, p.id),
        cell: ({ row }) => {
          const qty = availableQty(data.balances, row.original.id)
          const low = qty <= row.original.reorderLevel
          return (
            <span className={cn('tabular font-medium', low && 'text-warning')}>
              {formatQty(qty)}
            </span>
          )
        },
      },
      {
        accessorKey: 'salePrice',
        header: 'Sale',
        cell: ({ row }) => <Money value={row.original.salePrice} />,
      },
      {
        id: 'gst',
        header: 'GST',
        accessorFn: (p) => p.gstRate,
        cell: ({ row }) => <span className="tabular text-secondary-text">{row.original.gstRate}%</span>,
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [data.balances, data.categories, data.brands],
  )

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Master SKU catalog with GST/HSN, tracking flags, supplier links, and live warehouse availability."
        actions={
          <div className="flex flex-wrap gap-2">
            <PermissionGate module="products" verb="create">
              <Button onClick={() => navigate('/app/products/new')}>New SKU</Button>
            </PermissionGate>
            <PermissionGate module="products" verb="create">
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                Import
              </Button>
            </PermissionGate>
            <PermissionGate module="products" verb="export">
              <Button
                variant="outline"
                onClick={() =>
                  exportTable(
                    'products-catalog',
                    rows.map((p) => ({
                      SKU: p.sku,
                      Name: p.name,
                      Category: nameOf(data.categories, p.categoryId),
                      Brand: nameOf(data.brands, p.brandId),
                      Cost: p.purchasePrice,
                      Sale: p.salePrice,
                      MRP: p.mrp,
                      GST: p.gstRate,
                      HSN: p.hsnCode,
                      Status: p.status,
                      Available: availableQty(data.balances, p.id),
                    })),
                    'xlsx',
                  )
                }
              >
                Export
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <CatalogNav active="products" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Active SKUs" value={String(stats.active)} hint={`${stats.total} in catalog`} tone="good" />
        <Kpi
          label="Low stock"
          value={String(stats.lowStock)}
          hint="At or below reorder level"
          tone={stats.lowStock ? 'warn' : 'good'}
        />
        <Kpi label="Tracked SKUs" value={String(stats.tracked)} hint="Batch / serial enabled" />
        <Kpi label="Inactive / other" value={String(stats.inactive)} hint="Inactive or discontinued" />
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          const buf = await file.arrayBuffer()
          const book = XLSX.read(buf, { type: 'array' })
          const sheet = book.Sheets[book.SheetNames[0]!]
          const json = XLSX.utils.sheet_to_json<Record<string, string | number>>(sheet)
          let message = 'Import complete'
          run(() => {
            const result = importProductsFromRows(json)
            message = `Imported ${result.created} SKU(s)${result.errors.length ? ` · ${result.errors.length} row error(s)` : ''}`
            if (!result.created) throw new Error(result.errors[0] ?? 'No rows imported')
          }, message)
        }}
      />

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(r) => r.id}
        searchPlaceholder="Search SKU, name or barcode"
        emptyTitle="No products match"
        emptyBody="Adjust filters or import a catalog file to populate SKUs."
        onRowClick={(r) => navigate(`/app/products/${r.id}`)}
        canExport={!!user && can(user.roleKey, 'products', 'export')}
        exportName="products"
        toExport={(p) => ({
          SKU: p.sku,
          Name: p.name,
          Category: nameOf(data.categories, p.categoryId),
          Brand: nameOf(data.brands, p.brandId),
          Available: availableQty(data.balances, p.id),
          Sale: p.salePrice,
          GST: p.gstRate,
          Status: p.status,
        })}
        selectable
        toolbar={
          <>
            <SelectInput
              className="w-auto min-w-[9.5rem]"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              aria-label="Filter category"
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
            <SelectInput
              className="w-auto min-w-[8.5rem]"
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              aria-label="Filter brand"
            >
              <option value="all">All brands</option>
              {data.brands
                .filter((b) => !b.deletedAt)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
            </SelectInput>
            <SelectInput
              className="w-auto min-w-[8rem]"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="discontinued">Discontinued</option>
            </SelectInput>
          </>
        }
        bulkActions={(ids) => (
          <>
            <PermissionGate module="products" verb="edit">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedIds(ids)
                  setBulkOpen(true)
                }}
              >
                Bulk status
              </Button>
            </PermissionGate>
            <PermissionGate module="products" verb="delete">
              <Button size="sm" variant="danger" onClick={() => run(() => archiveProducts(ids), 'Archived')}>
                Archive
              </Button>
            </PermissionGate>
          </>
        )}
      />

      <Modal open={bulkOpen} onOpenChange={setBulkOpen} title="Bulk update status">
        <div className="sf-stack-tight">
          <p className="text-sm text-secondary-text">
            Apply a new status to <span className="font-semibold text-foreground">{selectedIds.length}</span> selected SKU(s).
          </p>
          <Field label="New status">
            <SelectInput value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value as Product['status'])}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="discontinued">Discontinued</option>
            </SelectInput>
          </Field>
          <Button
            onClick={() => {
              const ok = run(() => bulkUpdateProducts(selectedIds, { status: bulkStatus }), 'Bulk updated')
              if (ok) setBulkOpen(false)
            }}
          >
            Apply status
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export function ProductCreatePage() {
  return <ProductForm mode="create" />
}
export function ProductEditPage() {
  return <ProductForm mode="edit" />
}

export function ProductDetailPage() {
  const { productId } = useParams()
  const data = useDomainStore((s) => s.data)
  const navigate = useNavigate()
  const product = data.products.find((p) => p.id === productId)
  const [dupOpen, setDupOpen] = useState(false)
  const [variantOpen, setVariantOpen] = useState(false)
  const [variantName, setVariantName] = useState('')
  const [variantSku, setVariantSku] = useState('')
  const [variantAttr, setVariantAttr] = useState('pack=standard')
  if (!product) return <p>Product not found.</p>
  const balances = data.balances.filter((b) => b.productId === product.id)
  const variants = data.variants.filter((v) => v.productId === product.id && !v.deletedAt)
  const audits = data.audit.filter((a) => a.entityId === product.id).slice(0, 8)
  const preferred = data.suppliers.find((s) => s.id === product.preferredSupplierId)

  return (
    <div className="sf-stack">
      <BackLink to="/app/products">Catalog</BackLink>
      <PageHeader
        eyebrow={product.sku}
        title={product.name}
        description={product.description}
        actions={
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={product.status} />
            <PermissionGate module="products" verb="edit">
              <Button asChild>
                <Link to={`/app/products/${product.id}/edit`}>Edit</Link>
              </Button>
            </PermissionGate>
            <PermissionGate module="products" verb="create">
              <Button variant="outline" onClick={() => setDupOpen(true)}>
                Duplicate
              </Button>
            </PermissionGate>
          </div>
        }
      />
      <div className="grid gap-3 md:grid-cols-4">
        <Stat label="Available" value={formatQty(availableQty(balances))} />
        <Stat label="Sale / MRP" value={<><Money value={product.salePrice} /> · <Money value={product.mrp} /></>} />
        <Stat label="GST / HSN" value={`${product.gstRate}% · ${product.hsnCode}`} />
        <Stat label="Tracking" value={`${product.tracking}${product.trackExpiry ? ' · expiry' : ''}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
        <div className="sf-stack">
          <section className="sf-surface p-4">
            <h2 className="mb-2 font-semibold">Warehouse stock</h2>
            <div className="overflow-hidden rounded-[10px] border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted text-left text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Warehouse</th>
                    <th className="px-3 py-2">Location</th>
                    <th className="px-3 py-2 text-right">On hand</th>
                    <th className="px-3 py-2 text-right">Reserved</th>
                    <th className="px-3 py-2 text-right">Available</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.map((b) => (
                    <tr key={b.id} className="border-t border-border">
                      <td className="px-3 py-2">{nameOf(data.warehouses, b.warehouseId)}</td>
                      <td className="mono px-3 py-2 text-xs">{data.locations.find((l) => l.id === b.locationId)?.code}</td>
                      <td className="px-3 py-2 text-right tabular">{formatQty(b.onHand)}</td>
                      <td className="px-3 py-2 text-right tabular">{formatQty(b.reserved)}</td>
                      <td className="px-3 py-2 text-right tabular">{formatQty(b.onHand - b.reserved - b.damaged - b.quarantined)}</td>
                    </tr>
                  ))}
                  {!balances.length ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-sm text-muted-foreground">
                        No balances yet for this SKU.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </section>

          <section className="sf-surface p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-semibold">Variants</h2>
              <PermissionGate module="products" verb="edit">
                <Button size="sm" variant="outline" onClick={() => setVariantOpen(true)}>
                  Add variant
                </Button>
              </PermissionGate>
            </div>
            <ul className="space-y-2 text-sm">
              {variants.map((v) => (
                <li key={v.id} className="flex justify-between gap-3 rounded-md border border-border px-3 py-2">
                  <span>
                    <span className="mono text-xs">{v.sku}</span> · {v.name}
                  </span>
                  <span className="text-xs text-muted-foreground">{Object.entries(v.attributes).map(([k, val]) => `${k}=${val}`).join(', ')}</span>
                </li>
              ))}
              {!variants.length ? <li className="text-sm text-muted-foreground">No variants yet.</li> : null}
            </ul>
          </section>

          <section className="sf-surface p-4">
            <h2 className="mb-2 font-semibold">Suppliers</h2>
            <p className="text-sm text-secondary-text">Preferred: {preferred?.name ?? 'None mapped'}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {product.supplierIds.map((id) => (
                <li key={id}>
                  <Link className="text-secondary" to={`/app/suppliers/${id}`}>
                    {nameOf(data.suppliers, id)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="sf-surface p-4">
            <h2 className="mb-2 font-semibold">Recent audit</h2>
            <ul className="space-y-2 text-xs text-secondary-text">
              {audits.map((a) => (
                <li key={a.id}>
                  {a.summary} · {a.userName}
                </li>
              ))}
              {!audits.length ? <li>No product-specific audit rows yet.</li> : null}
            </ul>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="sf-surface p-4 text-center">
            <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">QR</p>
            <div className="mx-auto inline-block rounded-md bg-white p-2">
              <QRCode value={product.qrPayload} size={128} />
            </div>
            <p className="mono mt-2 break-all text-[10px] text-muted-foreground">{product.qrPayload}</p>
          </div>
          <div className="sf-surface p-4">
            <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Barcode</p>
            <p className="mono text-lg font-semibold tracking-[0.2em]">{product.barcode}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Reorder {product.reorderLevel} / qty {product.reorderQty} · min {product.minStock} · max {product.maxStock}
            </p>
          </div>
          {product.imageUrls.length ? (
            <div className="sf-surface p-4">
              <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Images</p>
              <div className="flex flex-wrap gap-2">
                {product.imageUrls.map((src) => (
                  <img key={src.slice(0, 24)} src={src} alt="" className="h-16 w-16 rounded-md object-cover" />
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>

      <ConfirmDialog
        open={dupOpen}
        onOpenChange={setDupOpen}
        title="Duplicate product?"
        description="Creates an inactive copy with a new SKU and barcode."
        confirmLabel="Duplicate"
        onConfirm={() => {
          let id = ''
          const ok = run(() => {
            id = duplicateProduct(product.id).id
          }, 'Duplicated')
          if (ok) navigate(`/app/products/${id}`)
        }}
      />
      <Modal open={variantOpen} onOpenChange={setVariantOpen} title="Add variant">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            const attrs = Object.fromEntries(
              variantAttr
                .split(',')
                .map((p) => p.trim())
                .filter(Boolean)
                .map((p) => {
                  const [k, ...rest] = p.split('=')
                  return [k!.trim(), rest.join('=').trim() || '']
                }),
            )
            const ok = run(
              () =>
                upsertProductVariant({
                  productId: product.id,
                  sku: variantSku || `${product.sku}-V`,
                  name: variantName || 'Variant',
                  attributes: attrs,
                }),
              'Variant saved',
            )
            if (ok) setVariantOpen(false)
          }}
        >
          <Field label="Name">
            <TextInput value={variantName} onChange={(e) => setVariantName(e.target.value)} />
          </Field>
          <Field label="SKU">
            <TextInput className="mono" value={variantSku} onChange={(e) => setVariantSku(e.target.value)} />
          </Field>
          <Field label="Attributes (key=value, comma-separated)">
            <TextInput value={variantAttr} onChange={(e) => setVariantAttr(e.target.value)} />
          </Field>
          <Button type="submit">Save variant</Button>
        </form>
      </Modal>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <article className="sf-surface p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
    </article>
  )
}

export function CategoriesPage() {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [parentId, setParentId] = useState('')

  const categories = useMemo(() => data.categories.filter((c) => !c.deletedAt), [data.categories])
  const products = useMemo(() => data.products.filter((p) => !p.deletedAt), [data.products])

  const rows = useMemo(() => {
    const roots = categories.filter((c) => !c.parentId).sort((a, b) => a.name.localeCompare(b.name))
    const children = categories.filter((c) => c.parentId).sort((a, b) => a.name.localeCompare(b.name))
    const ordered: Category[] = []
    for (const root of roots) {
      ordered.push(root)
      ordered.push(...children.filter((c) => c.parentId === root.id))
    }
    ordered.push(...children.filter((c) => !roots.some((r) => r.id === c.parentId)))
    return ordered
  }, [categories])

  const stats = useMemo(() => {
    const roots = categories.filter((c) => !c.parentId).length
    const nested = categories.length - roots
    const linked = new Set(products.map((p) => p.categoryId)).size
    return { total: categories.length, roots, nested, linked }
  }, [categories, products])

  const columns = useMemo<ColumnDef<Category, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => <span className="mono text-xs font-semibold">{row.original.code}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Category',
        cell: ({ row }) => (
          <div className={cn('min-w-0', row.original.parentId && 'pl-4')}>
            <p className="font-medium">
              {row.original.parentId ? <span className="mr-1.5 text-muted-foreground">↳</span> : null}
              {row.original.name}
            </p>
            {row.original.parentId ? (
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                under {nameOf(categories, row.original.parentId)}
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] text-muted-foreground">Root family</p>
            )}
          </div>
        ),
      },
      {
        id: 'level',
        header: 'Level',
        accessorFn: (c) => (c.parentId ? 'Nested' : 'Root'),
        cell: ({ row }) => (
          <span
            className={cn(
              'inline-flex rounded-[8px] px-2.5 py-1 text-[11px] font-semibold',
              row.original.parentId
                ? 'bg-muted text-secondary-text'
                : 'bg-secondary/12 text-secondary',
            )}
          >
            {row.original.parentId ? 'Nested' : 'Root'}
          </span>
        ),
      },
      {
        id: 'skus',
        header: 'SKUs',
        accessorFn: (c) => productCountBy(products, 'categoryId', c.id),
        cell: ({ row }) => (
          <span className="tabular font-medium">{productCountBy(products, 'categoryId', row.original.id)}</span>
        ),
      },
    ],
    [categories, products],
  )

  const resetForm = () => {
    setName('')
    setCode('')
    setParentId('')
  }

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Catalog"
        title="Categories"
        description="Organize the product tree with root families and nested subcategories used across purchasing and stock."
        actions={
          user && can(user.roleKey, 'products', 'create') ? (
            <Button
              onClick={() => {
                resetForm()
                setOpen(true)
              }}
            >
              Add category
            </Button>
          ) : null
        }
      />

      <CatalogNav active="categories" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Categories" value={String(stats.total)} hint="Active taxonomy nodes" />
        <Kpi label="Root families" value={String(stats.roots)} hint="Top-level groups" tone="good" />
        <Kpi label="Nested" value={String(stats.nested)} hint="Under a parent" />
        <Kpi label="In use" value={String(stats.linked)} hint="Linked to at least one SKU" />
      </div>

      {!rows.length ? (
        <Panel large>
          <EmptyState
            title="No categories yet"
            body="Create a root family first, then nest subcategories for finer catalog control."
            action={
              user && can(user.roleKey, 'products', 'create') ? (
                <Button onClick={() => setOpen(true)}>Add category</Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search category name or code"
          emptyTitle="No categories match"
          emptyBody="Try a different search term."
          canExport={!!user && can(user.roleKey, 'products', 'export')}
          exportName="categories"
          toExport={(c) => ({
            Code: c.code,
            Name: c.name,
            Parent: c.parentId ? nameOf(categories, c.parentId) : '',
            Level: c.parentId ? 'Nested' : 'Root',
            SKUs: productCountBy(products, 'categoryId', c.id),
          })}
        />
      )}

      <Modal
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) resetForm()
        }}
        title="Add category"
      >
        <form
          className="sf-stack-tight"
          onSubmit={(e) => {
            e.preventDefault()
            const ok = run(() => createCategory(name, code, parentId || null), 'Category added')
            if (ok) {
              resetForm()
              setOpen(false)
            }
          }}
        >
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Field label="Code">
            <TextInput className="mono" value={code} onChange={(e) => setCode(e.target.value)} required />
          </Field>
          <Field label="Parent (optional)">
            <SelectInput value={parentId} onChange={(e) => setParentId(e.target.value)}>
              <option value="">None — root family</option>
              {categories
                .filter((c) => !c.parentId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </SelectInput>
          </Field>
          <Button type="submit">Save category</Button>
        </form>
      </Modal>
    </div>
  )
}

export function BrandsPage() {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')

  const brands = useMemo(
    () => data.brands.filter((b) => !b.deletedAt).sort((a, b) => a.name.localeCompare(b.name)),
    [data.brands],
  )
  const products = useMemo(() => data.products.filter((p) => !p.deletedAt), [data.products])

  const stats = useMemo(() => {
    const linked = new Set(products.map((p) => p.brandId)).size
    const withStock = brands.filter((b) =>
      products.some((p) => p.brandId === b.id && availableQty(data.balances, p.id) > 0),
    ).length
    const top =
      brands
        .map((b) => ({ id: b.id, count: productCountBy(products, 'brandId', b.id) }))
        .sort((a, b) => b.count - a.count)[0]?.count ?? 0
    return { total: brands.length, linked, withStock, top }
  }, [brands, products, data.balances])

  const columns = useMemo<ColumnDef<Brand, unknown>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Brand',
        cell: ({ row }) => {
          const count = productCountBy(products, 'brandId', row.original.id)
          return (
            <div className="min-w-0">
              <p className="font-medium">{row.original.name}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {count ? `${count} SKU${count === 1 ? '' : 's'} linked` : 'No SKUs yet'}
              </p>
            </div>
          )
        },
      },
      {
        id: 'skus',
        header: 'SKUs',
        accessorFn: (b) => productCountBy(products, 'brandId', b.id),
        cell: ({ row }) => (
          <span className="tabular font-medium">{productCountBy(products, 'brandId', row.original.id)}</span>
        ),
      },
      {
        id: 'active',
        header: 'Active',
        accessorFn: (b) => products.filter((p) => p.brandId === b.id && p.status === 'active').length,
        cell: ({ row }) => (
          <span className="tabular text-secondary-text">
            {products.filter((p) => p.brandId === row.original.id && p.status === 'active').length}
          </span>
        ),
      },
      {
        id: 'coverage',
        header: 'Coverage',
        accessorFn: (b) => productCountBy(products, 'brandId', b.id),
        cell: ({ row }) => {
          const count = productCountBy(products, 'brandId', row.original.id)
          const pct = products.length ? Math.round((count / products.length) * 100) : 0
          return (
            <div className="flex min-w-[120px] items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-secondary" style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
              <span className="tabular text-[11px] text-muted-foreground">{pct}%</span>
            </div>
          )
        },
      },
    ],
    [products],
  )

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Catalog"
        title="Brands"
        description="Manufacturer and private-label brands mapped to SKUs for filtering, reporting, and supplier alignment."
        actions={
          user && can(user.roleKey, 'products', 'create') ? (
            <Button
              onClick={() => {
                setName('')
                setOpen(true)
              }}
            >
              Add brand
            </Button>
          ) : null
        }
      />

      <CatalogNav active="brands" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Brands" value={String(stats.total)} hint="Active brand masters" />
        <Kpi label="In use" value={String(stats.linked)} hint="Assigned to catalog SKUs" tone="good" />
        <Kpi label="With stock" value={String(stats.withStock)} hint="At least one available unit" />
        <Kpi label="Largest brand" value={String(stats.top)} hint="SKUs on the top brand" />
      </div>

      {!brands.length ? (
        <Panel large>
          <EmptyState
            title="No brands yet"
            body="Add brand masters so new SKUs can inherit consistent labeling and filters."
            action={
              user && can(user.roleKey, 'products', 'create') ? (
                <Button onClick={() => setOpen(true)}>Add brand</Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <>
          <Panel padded={false} large className="overflow-hidden">
            <div className="sf-surface-pad border-b border-border/80">
              <SectionHeading title="Brand roster" hint="Sorted A–Z with live SKU coverage from the catalog." />
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {brands.map((b) => {
                const count = productCountBy(products, 'brandId', b.id)
                const active = products.filter((p) => p.brandId === b.id && p.status === 'active').length
                return (
                  <article
                    key={b.id}
                    className="sf-surface-hover flex flex-col gap-3 rounded-[14px] border border-border/90 bg-card/60 px-4 py-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-[12px] bg-secondary/12 text-sm font-semibold text-secondary">
                        {b.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span className="rounded-[8px] bg-muted px-2 py-1 text-[11px] font-semibold tabular text-secondary-text">
                        {count} SKU{count === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold tracking-tight">{b.name}</h3>
                      <p className="mt-1 text-xs text-secondary-text">{active} active · {count - active} other</p>
                    </div>
                  </article>
                )
              })}
            </div>
          </Panel>

          <DataTable
            data={brands}
            columns={columns}
            getRowId={(r) => r.id}
            searchPlaceholder="Search brands"
            emptyTitle="No brands match"
            emptyBody="Try a different search term."
            canExport={!!user && can(user.roleKey, 'products', 'export')}
            exportName="brands"
            toExport={(b) => ({
              Name: b.name,
              SKUs: productCountBy(products, 'brandId', b.id),
              Active: products.filter((p) => p.brandId === b.id && p.status === 'active').length,
            })}
          />
        </>
      )}

      <Modal
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setName('')
        }}
        title="Add brand"
      >
        <form
          className="sf-stack-tight"
          onSubmit={(e) => {
            e.preventDefault()
            const ok = run(() => createBrand(name), 'Brand added')
            if (ok) {
              setName('')
              setOpen(false)
            }
          }}
        >
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
          </Field>
          <Button type="submit">Save brand</Button>
        </form>
      </Modal>
    </div>
  )
}

export function UomPage() {
  const data = useDomainStore((s) => s.data)
  const user = useCurrentUser()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [name, setName] = useState('')

  const uoms = useMemo(
    () => data.uoms.filter((u) => !u.deletedAt).sort((a, b) => a.code.localeCompare(b.code)),
    [data.uoms],
  )
  const products = useMemo(() => data.products.filter((p) => !p.deletedAt), [data.products])

  const stats = useMemo(() => {
    const linked = new Set(products.map((p) => p.uomId)).size
    const unused = uoms.filter((u) => !products.some((p) => p.uomId === u.id)).length
    const primary =
      uoms
        .map((u) => ({ code: u.code, count: productCountBy(products, 'uomId', u.id) }))
        .sort((a, b) => b.count - a.count)[0]
    return { total: uoms.length, linked, unused, primary: primary?.code ?? '—' }
  }, [uoms, products])

  const columns = useMemo<ColumnDef<Uom, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ row }) => (
          <span className="inline-flex rounded-[8px] border border-border bg-muted/50 px-2.5 py-1 mono text-xs font-semibold">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: 'name',
        header: 'Unit name',
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        id: 'skus',
        header: 'SKUs',
        accessorFn: (u) => productCountBy(products, 'uomId', u.id),
        cell: ({ row }) => (
          <span className="tabular font-medium">{productCountBy(products, 'uomId', row.original.id)}</span>
        ),
      },
      {
        id: 'usage',
        header: 'Usage',
        accessorFn: (u) => productCountBy(products, 'uomId', u.id),
        cell: ({ row }) => {
          const count = productCountBy(products, 'uomId', row.original.id)
          if (!count) {
            return <span className="text-[11px] font-semibold text-muted-foreground">Unused</span>
          }
          const pct = products.length ? Math.round((count / products.length) * 100) : 0
          return (
            <div className="flex min-w-[120px] items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(pct, 100)}%` }} />
              </div>
              <span className="tabular text-[11px] text-muted-foreground">{pct}%</span>
            </div>
          )
        },
      },
    ],
    [products],
  )

  const resetForm = () => {
    setCode('')
    setName('')
  }

  return (
    <div className="sf-stack">
      <PageHeader
        eyebrow="Catalog"
        title="Units of measure"
        description="Base units for stock, purchasing, and sales quantities. Keep codes short and consistent across warehouses."
        actions={
          user && can(user.roleKey, 'products', 'create') ? (
            <Button
              onClick={() => {
                resetForm()
                setOpen(true)
              }}
            >
              Add unit
            </Button>
          ) : null
        }
      />

      <CatalogNav active="uom" />

      <div className="grid gap-[var(--sf-stack-tight)] sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Units" value={String(stats.total)} hint="Defined UOM masters" />
        <Kpi label="In use" value={String(stats.linked)} hint="Assigned to catalog SKUs" tone="good" />
        <Kpi label="Unused" value={String(stats.unused)} hint="Not linked to any SKU" tone={stats.unused ? 'warn' : undefined} />
        <Kpi label="Most used" value={stats.primary} hint="Highest SKU count" />
      </div>

      {!uoms.length ? (
        <Panel large>
          <EmptyState
            title="No units defined"
            body="Add base units like PCS, BOX, or KG before creating SKUs."
            action={
              user && can(user.roleKey, 'products', 'create') ? (
                <Button onClick={() => setOpen(true)}>Add unit</Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <DataTable
          data={uoms}
          columns={columns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search unit code or name"
          emptyTitle="No units match"
          emptyBody="Try a different search term."
          canExport={!!user && can(user.roleKey, 'products', 'export')}
          exportName="uom"
          toExport={(u) => ({
            Code: u.code,
            Name: u.name,
            SKUs: productCountBy(products, 'uomId', u.id),
          })}
        />
      )}

      <Modal
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) resetForm()
        }}
        title="Add unit"
      >
        <form
          className="sf-stack-tight"
          onSubmit={(e) => {
            e.preventDefault()
            const ok = run(() => createUom(code, name), 'Unit added')
            if (ok) {
              resetForm()
              setOpen(false)
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Code">
              <TextInput className="mono" value={code} onChange={(e) => setCode(e.target.value)} required />
            </Field>
            <Field label="Name">
              <TextInput value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
          </div>
          <Button type="submit">Save unit</Button>
        </form>
      </Modal>
    </div>
  )
}
