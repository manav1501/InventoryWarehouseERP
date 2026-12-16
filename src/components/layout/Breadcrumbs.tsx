import { ChevronRight } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { NAV } from '@/config/navigation'

export function Breadcrumbs() {
  const { pathname } = useLocation()
  const crumbs: { label: string; to?: string }[] = [{ label: 'STOCKFLOW', to: '/app' }]

  if (pathname === '/app') {
    crumbs.push({ label: 'Overview' })
  } else {
    const parent = NAV.find(
      (item) =>
        item.to !== '/app' &&
        (pathname === item.to ||
          pathname.startsWith(`${item.to}/`) ||
          item.children?.some((c) => pathname === c.to || pathname.startsWith(`${c.to}/`))),
    )
    if (parent) {
      crumbs.push({ label: parent.label, to: parent.to })
      const child = parent.children?.find((c) => pathname === c.to || (c.to !== parent.to && pathname.startsWith(`${c.to}/`)))
      if (child && child.to !== parent.to) crumbs.push({ label: child.label })
      else if (pathname !== parent.to) {
        const tail = pathname.split('/').filter(Boolean).pop()
        if (tail && !['new', 'edit', 'invite'].includes(tail) && !tail.startsWith('prd_') && !tail.includes('_')) {
          crumbs.push({ label: tail.replaceAll('-', ' ') })
        } else if (tail === 'new') crumbs.push({ label: 'New' })
        else if (tail === 'edit') crumbs.push({ label: 'Edit' })
        else if (pathname.split('/').length > parent.to.split('/').length) crumbs.push({ label: 'Detail' })
      }
    }
  }

  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1 text-xs text-muted-foreground lg:flex">
      {crumbs.map((crumb, i) => (
        <span key={`${crumb.label}-${i}`} className="inline-flex min-w-0 items-center gap-1">
          {i > 0 ? <ChevronRight size={12} className="shrink-0 opacity-50" aria-hidden /> : null}
          {crumb.to && i < crumbs.length - 1 ? (
            <Link to={crumb.to} className="truncate hover:text-foreground">
              {crumb.label}
            </Link>
          ) : (
            <span className="truncate font-medium text-foreground">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}
