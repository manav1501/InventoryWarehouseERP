import { Command } from 'cmdk'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { can } from '@/config/permissions'
import { NAV } from '@/config/navigation'
import { useCurrentUser } from '@/hooks/useSession'
import { globalSearch } from '@/lib/search/globalSearch'
import { useDomainStore } from '@/stores/domainStore'

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const user = useCurrentUser()
  const data = useDomainStore((s) => s.data)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) {
      setQuery('')
      return
    }
    const t = window.setTimeout(() => inputRef.current?.focus(), 10)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onOpenChange(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  const hits = useMemo(() => {
    if (!user) return []
    return globalSearch(data, user.roleKey, query)
  }, [query, data, user])

  if (!open) return null

  const go = (to: string) => {
    onOpenChange(false)
    navigate(to)
  }

  return (
    <div
      className="sf-overlay-enter fixed inset-0 z-[70] bg-[rgb(11_31_58/0.48)] p-4"
      role="presentation"
      onMouseDown={() => onOpenChange(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="sf-dialog-enter mx-auto mt-[12vh] max-w-xl overflow-hidden rounded-[14px] border border-border bg-card shadow-[0_24px_80px_rgb(11_31_58/0.28)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <Command label="Command palette" shouldFilter>
          <Command.Input
            ref={inputRef}
            value={query}
            onValueChange={setQuery}
            placeholder="Jump, search SKU, PO, warehouse, customer…"
            className="h-12 w-full border-b border-border bg-transparent px-4 text-sm outline-none focus-visible:ring-0"
            aria-label="Command palette search"
          />
          <Command.List className="max-h-80 overflow-auto p-2">
            <Command.Empty className="px-3 py-6 text-sm text-muted-foreground">No matches in your role.</Command.Empty>
            <Command.Group heading="Navigate" className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {NAV.filter((item) => user && can(user.roleKey, item.module, 'view')).map((item) => (
                <Command.Item
                  key={item.to}
                  value={item.label}
                  onSelect={() => go(item.to)}
                  className="cursor-pointer rounded-md px-3 py-2 text-sm aria-selected:bg-muted"
                >
                  {item.label}
                </Command.Item>
              ))}
            </Command.Group>
            {user && can(user.roleKey, 'products', 'create') ? (
              <Command.Group heading="Create">
                <Command.Item value="create product" onSelect={() => go('/app/products/new')} className="cursor-pointer rounded-md px-3 py-2 text-sm aria-selected:bg-muted">
                  New product
                </Command.Item>
              </Command.Group>
            ) : null}
            {user && can(user.roleKey, 'procurement', 'create') ? (
              <Command.Group heading="Procurement">
                <Command.Item value="create purchase order" onSelect={() => go('/app/procurement/orders/new')} className="cursor-pointer rounded-md px-3 py-2 text-sm aria-selected:bg-muted">
                  New purchase order
                </Command.Item>
              </Command.Group>
            ) : null}
            {user && can(user.roleKey, 'sales', 'create') ? (
              <Command.Group heading="Sales">
                <Command.Item value="create sales order" onSelect={() => go('/app/sales/orders/new')} className="cursor-pointer rounded-md px-3 py-2 text-sm aria-selected:bg-muted">
                  New sales order
                </Command.Item>
              </Command.Group>
            ) : null}
            {user && can(user.roleKey, 'transfers', 'create') ? (
              <Command.Group heading="Transfers">
                <Command.Item value="create transfer" onSelect={() => go('/app/transfers/new')} className="cursor-pointer rounded-md px-3 py-2 text-sm aria-selected:bg-muted">
                  New transfer
                </Command.Item>
              </Command.Group>
            ) : null}
            {hits.length ? (
              <Command.Group heading="Records">
                {hits.map((hit) => (
                  <Command.Item
                    key={`${hit.group}-${hit.id}`}
                    value={`${hit.label} ${hit.hint} ${hit.group}`}
                    onSelect={() => go(hit.to)}
                    className="cursor-pointer rounded-md px-3 py-2 text-sm aria-selected:bg-muted"
                  >
                    <span className="mono text-xs">{hit.label}</span>
                    <span className="ml-2 text-muted-foreground">{hit.hint}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            ) : null}
          </Command.List>
        </Command>
        <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          <kbd className="rounded border border-border px-1">↑↓</kbd> navigate · <kbd className="rounded border border-border px-1">Enter</kbd> open ·{' '}
          <kbd className="rounded border border-border px-1">Esc</kbd> close
        </p>
      </div>
    </div>
  )
}
