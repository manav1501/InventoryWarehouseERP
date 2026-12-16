import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

function LogoMark({
  inverse = false,
  classic = false,
  size = 28,
}: {
  inverse?: boolean
  classic?: boolean
  size?: number
}) {
  const tile = inverse ? '#F8FAFC' : '#0B1F3A'
  const ink = inverse ? '#0B1F3A' : '#F8FAFC'
  if (classic) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill={tile} />
        <path d="M8 21.5 16 9l8 12.5H8Zm4.1-2.2h7.8L16 13.4 12.1 19.3Z" fill={ink} />
        <rect x="10" y="22" width="12" height="2.2" rx="1" fill="#2F6BFF" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="9" fill={tile} />
      <path
        d="M8.5 12.6 16 8.8l7.5 3.8v7.2L16 23.6l-7.5-3.8v-7.2Z"
        stroke={ink}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M11.2 16h8.2M17.2 13.4 20.8 16l-3.6 2.6"
        stroke="#2F6BFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Logo({
  inverse = false,
  compact = false,
  classic = false,
}: {
  inverse?: boolean
  compact?: boolean
  /** Yesterday landing mark + wordmark */
  classic?: boolean
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark inverse={inverse} classic={classic} />
      {compact ? null : classic ? (
        <span className="leading-none">
          <span className={cn('block text-[15px] font-semibold tracking-[0.14em]', inverse ? 'text-white' : 'text-foreground')}>
            STOCKFLOW
          </span>
          <span className={cn('mt-1 block text-[10px] uppercase tracking-[0.18em]', inverse ? 'text-white/60' : 'text-muted-foreground')}>
            ERP
          </span>
        </span>
      ) : (
        <span className="leading-none">
          <span
            className={cn(
              'block text-[15px] font-semibold tracking-[0.12em]',
              inverse ? 'text-white' : 'text-foreground',
            )}
          >
            STOCK<span className={inverse ? 'text-[#7BA3FF]' : 'text-secondary'}>FLOW</span>
          </span>
          <span
            className={cn(
              'mt-1 block text-[10px] font-medium uppercase tracking-[0.2em]',
              inverse ? 'text-white/55' : 'text-muted-foreground',
            )}
          >
            Inventory ERP
          </span>
        </span>
      )}
    </span>
  )
}

const tones = {
  neutral: 'bg-[#E8EEF5] text-[#3A4A5C] dark:bg-white/10 dark:text-slate-200',
  info: 'bg-[#E3ECFF] text-[#1E4FD6] dark:bg-[#2F6BFF]/15 dark:text-[#9DB7FF]',
  progress: 'bg-[#E0F2FE] text-[#0369A1] dark:bg-sky-400/15 dark:text-sky-200',
  success: 'bg-[#D1FAE5] text-[#047857] dark:bg-emerald-400/15 dark:text-emerald-200',
  warning: 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-400/15 dark:text-amber-200',
  danger: 'bg-[#FFE4E6] text-[#BE123C] dark:bg-rose-400/15 dark:text-rose-200',
  special: 'bg-[#F3E8FF] text-[#6B21A8] dark:bg-violet-400/15 dark:text-violet-200',
} as const

export type Tone = keyof typeof tones

export function toneFor(status: string): Tone {
  const key = status.toLowerCase()
  if (['received', 'delivered', 'paid', 'posted', 'active', 'released', 'closed', 'approved', 'ordered', 'confirmed', 'in_stock', 'ok'].includes(key)) return 'success'
  if (['in_transit', 'picking', 'packed', 'partially_received', 'partial', 'shipped', 'submitted', 'converted'].includes(key)) return 'progress'
  if (['requested', 'reserved', 'confirmed', 'open', 'invited', 'draft', 'low_stock', 'warning'].includes(key)) return key === 'draft' ? 'neutral' : 'warning'
  if (['rejected', 'cancelled', 'inactive', 'expired', 'void', 'out_of_stock', 'discrepancy', 'short', 'damage'].includes(key)) return 'danger'
  if (['quarantine', 'quarantined'].includes(key)) return 'special'
  return 'neutral'
}

export function StatusBadge({ status }: { status: string }) {
  const label = status.replaceAll('_', ' ')
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[11px] font-semibold capitalize', tones[toneFor(status)])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </span>
  )
}

export function Money({ value, className }: { value: number; className?: string }) {
  const text = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value || 0)
  return <span className={cn('tabular', className)}>{text}</span>
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <header className="sf-surface sf-surface--lg relative mb-0 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/45 to-transparent"
        aria-hidden
      />
      <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgb(47_107_255/0.12),transparent_70%)]" aria-hidden />
      <div className="sf-surface-pad relative flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          {eyebrow ? (
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-secondary shadow-[0_0_0_3px_rgb(47_107_255/0.18)]" aria-hidden />
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-1.5 text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] sm:text-[1.75rem]">{title}</h1>
          {description ? <p className="mt-2 max-w-3xl text-sm leading-relaxed text-secondary-text">{description}</p> : null}
        </div>
        {actions ? <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">{actions}</div> : null}
      </div>
    </header>
  )
}

/** Elevated content panel used across list/detail pages */
export function Panel({
  children,
  className,
  padded = true,
  large,
  hover,
}: {
  children: ReactNode
  className?: string
  padded?: boolean
  large?: boolean
  hover?: boolean
}) {
  return (
    <section className={cn('sf-surface', large && 'sf-surface--lg', padded && 'sf-surface-pad', hover && 'sf-surface-hover', className)}>
      {children}
    </section>
  )
}

export function SectionHeading({ title, hint, actions }: { title: string; hint?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="sf-section-title">{title}</h2>
        {hint ? <p className="sf-section-hint">{hint}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

/** Consistent KPI / metric card grid across modules */
export function KpiGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('sf-kpi-grid', className)}>{children}</div>
}

/** Vertical stack with standard section spacing */
export function Stack({ children, className, tight }: { children: ReactNode; className?: string; tight?: boolean }) {
  return <div className={cn(tight ? 'sf-stack-tight' : 'sf-stack', className)}>{children}</div>
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-20">
      <div className="grid h-16 w-16 place-items-center rounded-[18px] border border-border bg-muted/50 text-secondary shadow-[var(--sf-shadow-sm)]">
        <svg width="36" height="28" viewBox="0 0 88 56" aria-hidden className="text-secondary">
          <rect x="8" y="18" width="72" height="30" rx="6" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.35" />
          <path d="M14 34 L40 20 L74 34 L40 46 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M14 34 V40 L40 52 L74 40 V34" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M40 46 V52" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>
      <h2 className="mt-5 font-serif text-2xl tracking-tight">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-secondary-text">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

export function Kpi({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: 'good' | 'warn' | 'bad' }) {
  return (
    <article className="sf-surface sf-surface-hover relative flex h-full min-h-[7.5rem] flex-col overflow-hidden px-4 py-4">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#2F6BFF]/30 to-transparent" aria-hidden />
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-3 text-[1.35rem] font-semibold leading-none tracking-tight tabular sm:text-[1.5rem]',
          tone === 'bad' && 'text-danger',
          tone === 'warn' && 'text-warning',
          tone === 'good' && 'text-accent',
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-auto pt-3 text-xs leading-snug text-secondary-text">{hint}</p> : null}
    </article>
  )
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary transition hover:underline">
      <ArrowLeft size={14} aria-hidden />
      {children}
    </Link>
  )
}
