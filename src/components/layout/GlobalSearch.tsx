import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCurrentUser } from '@/hooks/useSession'
import { globalSearch } from '@/lib/search/globalSearch'
import { useDomainStore } from '@/stores/domainStore'
import { cn } from '@/lib/cn'

export function GlobalSearch({ onOpenPalette }: { onOpenPalette: () => void }) {
  const user = useCurrentUser()
  const data = useDomainStore((s) => s.data)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  const hits = useMemo(() => {
    if (!user) return []
    return globalSearch(data, user.roleKey, query)
  }, [data, user, query])

  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  return (
    <div ref={root} className="relative hidden min-w-0 flex-1 md:block md:max-w-md">
      <label className="flex h-9 items-center gap-2 rounded-[10px] border border-border bg-background px-3 text-sm text-muted-foreground">
        <Search size={15} aria-hidden />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search products, orders, parties…"
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground"
          aria-label="Global search"
        />
        <button
          type="button"
          className="rounded border border-border px-1.5 text-[10px] hover:bg-muted"
          onClick={onOpenPalette}
          title="Open command palette"
        >
          Ctrl K
        </button>
      </label>
      {open && query.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-[12px] border border-border bg-card shadow-[0_16px_48px_rgb(11_31_58/0.16)]">
          {hits.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground">No matches for your role.</p>
          ) : (
            <ul className="max-h-80 overflow-auto py-1">
              {hits.map((hit) => (
                <li key={`${hit.group}-${hit.id}`}>
                  <button
                    type="button"
                    className={cn('flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-muted')}
                    onClick={() => {
                      setOpen(false)
                      setQuery('')
                      navigate(hit.to)
                    }}
                  >
                    <span className="mono shrink-0 text-xs font-semibold">{hit.label}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{hit.hint}</span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">{hit.group}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
