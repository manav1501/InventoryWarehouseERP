import type { ReactNode } from 'react'
import { Tooltip as RechartsTooltip } from 'recharts'
import { cn } from '@/lib/cn'
import { formatInr, formatQty } from '@/lib/money'

export type ChartValueKind = 'currency' | 'qty' | 'percent' | 'number' | 'auto'

type TooltipPayloadItem = {
  name?: string | number
  value?: string | number | Array<string | number>
  color?: string
  dataKey?: string | number
  payload?: Record<string, unknown>
}

type ChartTooltipContentProps = {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
  valueKind?: ChartValueKind
  labelFormatter?: (label: string | number) => ReactNode
  nameFormatter?: (name: string) => string
  className?: string
}

function prettifyName(name: string) {
  return name.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function resolveKind(kind: ChartValueKind, name: string, dataKey?: string | number): ChartValueKind {
  if (kind !== 'auto') return kind
  const key = `${name} ${dataKey ?? ''}`.toLowerCase()
  if (/util|percent|%/.test(key)) return 'percent'
  if (/value|sales|purchase|revenue|spend|cost|amount|total|inr|gst|cgst|sgst|igst/.test(key)) return 'currency'
  if (/qty|sold|inbound|outbound|count|onhand|on.?hand|units/.test(key)) return 'qty'
  return 'number'
}

function formatValue(value: string | number | Array<string | number> | undefined, kind: ChartValueKind) {
  if (value == null) return '—'
  const raw = Array.isArray(value) ? value[0] : value
  const n = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(n)) return String(raw)
  if (kind === 'currency') return formatInr(n)
  if (kind === 'qty') return formatQty(n)
  if (kind === 'percent') return `${Math.round(n * 10) / 10}%`
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)
}

/** Custom recharts tooltip chrome — use via `<SfTooltip />` or `content={<ChartTooltipContent />}`. */
export function ChartTooltipContent({
  active,
  payload,
  label,
  valueKind = 'auto',
  labelFormatter,
  nameFormatter,
  className,
}: ChartTooltipContentProps) {
  if (!active || !payload?.length) return null

  const title = labelFormatter ? labelFormatter(label ?? '') : label != null && label !== '' ? String(label) : null

  return (
    <div
      className={cn(
        'sf-chart-tooltip min-w-[10.5rem] max-w-[16rem] rounded-[12px] border border-border/80 bg-[color-mix(in_srgb,var(--sf-surface)_94%,transparent)] px-3 py-2.5 shadow-[var(--sf-shadow-md)] backdrop-blur-md',
        className,
      )}
      role="status"
    >
      {title ? (
        <p className="mb-2 border-b border-border/70 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {title}
        </p>
      ) : null}
      <ul className="space-y-1.5">
        {payload.map((entry, i) => {
          const rawName = String(entry.name ?? entry.dataKey ?? 'Value')
          const name = nameFormatter ? nameFormatter(rawName) : prettifyName(rawName)
          const kind = resolveKind(valueKind, rawName, entry.dataKey)
          const color = entry.color ?? 'var(--color-secondary)'
          return (
            <li key={`${rawName}-${i}`} className="flex items-center justify-between gap-4 text-xs">
              <span className="inline-flex min-w-0 items-center gap-2 text-secondary-text">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} aria-hidden />
                <span className="truncate">{name}</span>
              </span>
              <span className="shrink-0 tabular font-semibold text-foreground">{formatValue(entry.value, kind)}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

type SfTooltipProps = {
  valueKind?: ChartValueKind
  labelFormatter?: (label: string | number) => ReactNode
  nameFormatter?: (name: string) => string
  /** Hide default cursor overlay when false */
  showCursor?: boolean
}

/** Drop-in advanced tooltip for Recharts charts. */
export function SfTooltip({ valueKind = 'auto', labelFormatter, nameFormatter, showCursor = true }: SfTooltipProps) {
  return (
    <RechartsTooltip
      cursor={
        showCursor
          ? {
              fill: 'rgb(47 107 255 / 0.08)',
              stroke: 'rgb(47 107 255 / 0.22)',
              strokeWidth: 1,
            }
          : false
      }
      wrapperStyle={{ outline: 'none', zIndex: 20 }}
      content={
        <ChartTooltipContent valueKind={valueKind} labelFormatter={labelFormatter} nameFormatter={nameFormatter} />
      }
    />
  )
}
