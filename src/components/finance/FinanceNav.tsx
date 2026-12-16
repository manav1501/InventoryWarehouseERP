import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export const financeNav = [
  { id: 'overview', label: 'Overview', to: '/app/finance' },
  { id: 'invoices', label: 'Invoices', to: '/app/finance/invoices' },
  { id: 'payments', label: 'Payments', to: '/app/finance/payments' },
  { id: 'valuation', label: 'Valuation', to: '/app/finance/valuation' },
  { id: 'cost', label: 'Cost history', to: '/app/finance/cost-history' },
  { id: 'tax', label: 'GST', to: '/app/finance/tax' },
  { id: 'aging', label: 'Aging', to: '/app/finance/aging' },
] as const

export type FinanceNavId = (typeof financeNav)[number]['id']

export function FinanceNav({ active }: { active: FinanceNavId }) {
  return (
    <nav aria-label="Finance sections" className="sf-surface flex flex-wrap gap-1 p-1.5 sm:p-2">
      {financeNav.map((item) => {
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
