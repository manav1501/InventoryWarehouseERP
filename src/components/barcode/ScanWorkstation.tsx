import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Field, SelectInput, TextInput } from '@/components/ui/field'
import { useOptionalCameraScan } from '@/hooks/useOptionalCameraScan'
import { formatQty } from '@/lib/money'
import { run } from '@/lib/run'
import {
  lookupCode,
  scanNavigateTarget,
  scanResultLabel,
  type LookupHit,
  type ScanMode,
} from '@/lib/barcode/lookup'
import { recordScan } from '@/lib/services/operations'
import { nameOf } from '@/lib/selectors'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

const MODES: { id: ScanMode; label: string; blurb: string }[] = [
  { id: 'lookup', label: 'Lookup', blurb: 'SKU, stock, or location' },
  { id: 'receive', label: 'Receiving', blurb: 'Prefill PO receive flow' },
  { id: 'pick', label: 'Picking', blurb: 'Confirm sales SKU' },
  { id: 'transfer', label: 'Transfer', blurb: 'Highlight transfer lines' },
  { id: 'adjust', label: 'Adjustment', blurb: 'Open stock adjust form' },
]

export function ScanWorkstation({
  initialMode = 'lookup',
  compact,
  onHit,
}: {
  initialMode?: ScanMode
  compact?: boolean
  onHit?: (hit: LookupHit, mode: ScanMode) => void
}) {
  const data = useDomainStore((s) => s.data)
  const warehouseId = useSettingsStore((s) => s.warehouseId)
  const [mode, setMode] = useState<ScanMode>(initialMode)
  const [code, setCode] = useState('')
  const [hit, setHit] = useState<LookupHit | null>(null)
  const [lastMessage, setLastMessage] = useState('Scan a SKU, barcode, QR payload, or location code.')

  const applyCode = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    let message = ''
    const ok = run(() => {
      const event = recordScan(trimmed, mode)
      message = event.result
    })
    const next = lookupCode(useDomainStore.getState().data, trimmed, warehouseId)
    setLastMessage(ok ? message : scanResultLabel(next))
    setHit(next)
    setCode(trimmed)
    onHit?.(next, mode)
  }

  const camera = useOptionalCameraScan((value) => applyCode(value))

  const nav = useMemo(() => (hit ? scanNavigateTarget(mode, hit) : null), [hit, mode])

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {!compact ? (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={
                mode === m.id
                  ? 'rounded-[12px] bg-secondary/12 px-3 py-2.5 text-left text-sm text-secondary shadow-[var(--sf-shadow-sm)] ring-1 ring-secondary/25'
                  : 'rounded-[12px] border border-border/80 bg-card/60 px-3 py-2.5 text-left text-sm text-secondary-text transition hover:bg-muted/70 hover:text-foreground'
              }
            >
              <span className="font-semibold">{m.label}</span>
              <span className="mt-0.5 block text-xs opacity-80">{m.blurb}</span>
            </button>
          ))}
        </div>
      ) : (
        <Field label="Scan mode">
          <SelectInput value={mode} onChange={(e) => setMode(e.target.value as ScanMode)}>
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </SelectInput>
        </Field>
      )}

      <form
        className="space-y-3 rounded-[14px] border border-border/80 bg-card/50 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          applyCode(code)
        }}
      >
        <Field label="Manual code (always available)">
          <TextInput
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoFocus
            placeholder="SKU, barcode, or location code"
            className="mono"
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Scan</Button>
          {camera.supported ? (
            <Button type="button" variant="outline" onClick={() => (camera.active ? camera.stop() : camera.start())}>
              {camera.active ? 'Stop camera' : 'Use camera'}
            </Button>
          ) : (
            <p className="self-center text-xs text-muted-foreground">Camera scan unavailable — manual entry only.</p>
          )}
        </div>
        {camera.error ? <p className="text-sm text-[color:var(--color-danger)]">{camera.error}</p> : null}
        {camera.active ? (
          <video ref={camera.videoRef} className="mt-2 max-h-48 w-full rounded-[10px] bg-black object-cover" muted playsInline />
        ) : null}
        <p className="text-sm text-secondary-text" role="status">
          {lastMessage}
        </p>
      </form>

      {hit && hit.kind === 'product' ? (
        <div className="rounded-[14px] border border-border/80 bg-card/50 p-4 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Product hit</p>
          <p className="mono mt-1 text-xs font-medium">{hit.product.sku}</p>
          <p className="font-medium">{hit.product.name}</p>
          <p className="mt-2 text-muted-foreground">
            On hand {formatQty(hit.onHand)} · Available {formatQty(hit.available)}
          </p>
          {hit.warehouseBreakdown.length > 0 ? (
            <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
              {hit.warehouseBreakdown.map((w) => (
                <li key={w.warehouseId}>
                  {nameOf(data.warehouses, w.warehouseId)} · OH {formatQty(w.onHand)} / Avail {formatQty(w.available)}
                </li>
              ))}
            </ul>
          ) : null}
          {nav ? (
            <Button asChild className="mt-3" size="sm">
              <Link to={nav.path}>{nav.label}</Link>
            </Button>
          ) : null}
        </div>
      ) : null}

      {hit && hit.kind === 'location' ? (
        <div className="rounded-[14px] border border-border/80 bg-card/50 p-4 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Location hit</p>
          <p className="mono mt-1 text-xs font-medium">{hit.location.code}</p>
          <p className="font-medium">{hit.location.name}</p>
          <p className="mt-2 text-muted-foreground">{hit.stockLines.length} SKU position(s) at this bin</p>
          <ul className="mt-2 max-h-40 space-y-1 overflow-auto text-xs">
            {hit.stockLines.slice(0, 12).map((line) => {
              const p = data.products.find((x) => x.id === line.productId)
              return (
                <li key={line.productId}>
                  {p?.sku ?? line.productId} · OH {formatQty(line.onHand)}
                </li>
              )
            })}
          </ul>
          {nav ? (
            <Button asChild className="mt-3" size="sm">
              <Link to={nav.path}>{nav.label}</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
