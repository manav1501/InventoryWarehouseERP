import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, ChevronDown, ChevronsLeft, Menu as MenuIcon, PanelLeft, Search, Warehouse } from 'lucide-react'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Breadcrumbs } from '@/components/layout/Breadcrumbs'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { GlobalSearch } from '@/components/layout/GlobalSearch'
import { HydratedOutlet } from '@/components/layout/HydratedOutlet'
import { NotificationMenu } from '@/components/layout/NotificationMenu'
import { Logo } from '@/components/common/chrome'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Menu, MenuItem, Tip } from '@/components/ui/overlay'
import { can } from '@/config/permissions'
import { NAV, type NavItem } from '@/config/navigation'
import { useCurrentUser } from '@/hooks/useSession'
import { cn } from '@/lib/cn'
import { logout } from '@/lib/services/operations'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'

const focusNav =
  'outline-none focus-visible:bg-white/[0.09] focus-visible:text-white focus-visible:shadow-[inset_0_0_0_1px_rgb(91_140_255/0.55)]'

function pathMatches(pathname: string, to: string, end = false) {
  if (end || to === '/app') return pathname === to
  return pathname === to || pathname.startsWith(`${to}/`)
}

function isItemActive(pathname: string, item: NavItem) {
  if (item.to === '/app') return pathname === '/app'
  if (pathMatches(pathname, item.to)) return true
  return Boolean(item.children?.some((child) => pathMatches(pathname, child.to)))
}

type ShellSidebarProps = {
  items: NavItem[]
  unread: number
  collapsed: boolean
  rail?: boolean
  pathname: string
  sectionOpen: Record<string, boolean>
  onToggleSection: (item: NavItem) => void
  onOpenSection: (item: NavItem) => void
  onToggleCollapse: () => void
}

const ShellSidebar = memo(function ShellSidebar({
  items,
  unread,
  collapsed,
  rail = false,
  pathname,
  sectionOpen,
  onToggleSection,
  onOpenSection,
  onToggleCollapse,
}: ShellSidebarProps) {
  const compact = rail && collapsed

  const isSectionOpen = (item: NavItem) => {
    if (!item.children?.length) return false
    if (Object.prototype.hasOwnProperty.call(sectionOpen, item.to)) return sectionOpen[item.to]
    return isItemActive(pathname, item)
  }

  return (
    <aside
      className={cn(
        'sf-sidebar relative flex h-full flex-col overflow-hidden motion-safe:transition-[width] motion-safe:duration-200 motion-safe:ease-out',
        compact ? 'w-[72px]' : 'w-[268px]',
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgb(47_107_255/0.18),transparent_55%)]" aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-[linear-gradient(to_top,rgb(0_0_0/0.22),transparent)]" aria-hidden />

      {compact ? (
        <div className="relative z-[1] flex flex-col items-center gap-2 border-b border-white/[0.07] px-2 py-3">
          <Logo inverse compact />
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              'hidden h-9 w-9 place-items-center rounded-[11px] text-white/50 transition lg:grid',
              'hover:bg-white/[0.08] hover:text-white',
              focusNav,
            )}
            aria-label="Expand sidebar"
            title="Expand sidebar"
          >
            <PanelLeft size={15} />
          </button>
        </div>
      ) : (
        <div className="relative z-[1] flex h-16 items-center gap-2 border-b border-white/[0.07] px-3.5">
          <div className="min-w-0 flex-1">
            <Logo inverse />
          </div>
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cn(
              'relative z-[1] hidden h-9 w-9 shrink-0 place-items-center rounded-[11px] text-white/50 transition lg:grid',
              'hover:bg-white/[0.08] hover:text-white',
              focusNav,
            )}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <ChevronsLeft size={16} />
          </button>
        </div>
      )}

      <nav
        className={cn(
          'sf-sidebar-nav relative z-[1] flex-1 overflow-y-auto overflow-x-hidden py-3',
          compact ? 'flex flex-col items-center gap-1.5 px-2' : 'space-y-0.5 px-2.5',
        )}
        aria-label="Modules"
      >
        {items.map((item) => {
          const Icon = item.icon
          const pathActive = isItemActive(pathname, item)
          const open = isSectionOpen(item)
          const hasChildren = Boolean(item.children?.length)

          if (compact) {
            const railLink = (
              <NavLink
                to={item.to}
                end={item.to === '/app'}
                title={item.label}
                aria-label={item.label}
                onClick={() => {
                  if (hasChildren) onOpenSection(item)
                }}
                className={cn(
                  'group relative grid h-11 w-11 place-items-center rounded-[13px] outline-none transition-colors duration-100',
                  'text-white/55 hover:bg-white/[0.07] hover:text-white',
                  focusNav,
                  pathActive && 'sf-nav-rail-active text-white',
                )}
              >
                <span className="relative z-[1]">
                  <Icon size={18} strokeWidth={pathActive ? 2.15 : 1.75} />
                </span>
                {item.module === 'notifications' && unread > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 z-[2] grid h-3.5 min-w-3.5 place-items-center rounded-full bg-[#2F6BFF] px-0.5 text-[9px] font-semibold text-white ring-2 ring-[#0B1F3A]">
                    {unread > 9 ? '9+' : unread}
                  </span>
                ) : null}
              </NavLink>
            )
            return (
              <Tip key={item.to} label={item.label}>
                {railLink}
              </Tip>
            )
          }

          return (
            <div key={item.to} className="space-y-0.5">
              <div
                className={cn(
                  'group/row sf-nav-link relative flex w-full items-center rounded-[12px] text-sm text-white/68',
                  'transition-colors duration-100',
                  !pathActive && 'hover:bg-white/[0.07] hover:text-white',
                  pathActive && 'sf-nav-link-active text-white',
                )}
              >
                <NavLink
                  to={item.to}
                  end={item.to === '/app'}
                  title={item.label}
                  onClick={() => {
                    if (hasChildren) onOpenSection(item)
                  }}
                  className="relative z-[1] flex min-w-0 flex-1 items-center gap-3 rounded-[12px] px-3 py-2.5 outline-none focus-visible:text-white"
                >
                  <span
                    className={cn(
                      'relative grid h-8 w-8 shrink-0 place-items-center rounded-[10px] transition-colors duration-100',
                      pathActive
                        ? 'bg-[#2F6BFF] text-white shadow-[0_0_16px_rgb(47_107_255/0.35)]'
                        : 'bg-white/[0.04] text-white/70 group-hover/row:bg-white/10 group-hover/row:text-white',
                    )}
                  >
                    <Icon size={16} strokeWidth={pathActive ? 2.25 : 1.85} />
                    {item.module === 'notifications' && unread > 0 ? (
                      <span className="absolute -right-1 -top-1 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-[#2F6BFF] px-0.5 text-[9px] font-semibold text-white ring-2 ring-[#0B1F3A]">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium tracking-[-0.01em]">{item.label}</span>
                </NavLink>

                {hasChildren ? (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-label={`${open ? 'Collapse' : 'Expand'} ${item.label}`}
                    className={cn(
                      'relative z-[1] mr-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-[9px] text-white/45 transition-colors',
                      'hover:bg-white/10 hover:text-white',
                      focusNav,
                      (open || pathActive) && 'text-white/85',
                    )}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      onToggleSection(item)
                    }}
                  >
                    <ChevronDown
                      size={15}
                      className={cn('motion-safe:transition-transform motion-safe:duration-150', open && 'rotate-180')}
                    />
                  </button>
                ) : null}
              </div>

              {hasChildren && item.children ? (
                <div className="sf-nav-children" data-open={open ? 'true' : 'false'}>
                  <div>
                    <div className="relative ml-[1.35rem] space-y-0.5 border-l border-white/10 py-1 pl-3">
                      {item.children.map((child) => {
                        const childActive = pathMatches(pathname, child.to)
                        return (
                          <NavLink
                            key={child.to}
                            to={child.to}
                            className={cn(
                              'relative block rounded-[10px] px-2.5 py-1.5 text-[12px] text-white/55 transition-colors duration-100',
                              'hover:bg-white/[0.06] hover:text-white',
                              focusNav,
                              childActive && 'bg-white/[0.08] font-medium text-white',
                            )}
                          >
                            {childActive ? (
                              <span
                                className="absolute -left-[13px] top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#2F6BFF]"
                                aria-hidden
                              />
                            ) : null}
                            {child.label}
                          </NavLink>
                        )
                      })}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )
        })}
      </nav>
    </aside>
  )
})

export function AppShell() {
  const user = useCurrentUser()
  const location = useLocation()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const collapsed = useSettingsStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useSettingsStore((s) => s.toggleSidebar)
  const toggleTheme = useSettingsStore((s) => s.toggleTheme)
  const warehouseId = useSettingsStore((s) => s.warehouseId)
  const setWarehouseId = useSettingsStore((s) => s.setWarehouseId)
  const allWarehouses = useDomainStore((s) => s.data.warehouses)
  const notifications = useDomainStore((s) => s.data.notifications)
  const notificationPrefs = useSettingsStore((s) => s.notificationPrefs)
  const [palette, setPalette] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [sectionOpen, setSectionOpen] = useState<Record<string, boolean>>({})

  const warehouses = useMemo(() => {
    const live = allWarehouses.filter((w) => !w.deletedAt)
    if (!user?.warehouseIds.length) return live
    return live.filter((w) => user.warehouseIds.includes(w.id))
  }, [allWarehouses, user])

  const allowAllWarehouses = !user?.warehouseIds.length
  const warehouseLabel = useMemo(() => {
    if (warehouseId === 'all') return 'All warehouses'
    const w = warehouses.find((row) => row.id === warehouseId)
    return w ? `${w.code} · ${w.city}` : 'Select warehouse'
  }, [warehouseId, warehouses])
  const warehouseHint = useMemo(() => {
    if (warehouseId === 'all') return 'Company-wide context'
    const w = warehouses.find((row) => row.id === warehouseId)
    return w ? w.name : 'Warehouse context'
  }, [warehouseId, warehouses])

  const unread = useMemo(
    () =>
      notifications.filter((n) => {
        if (n.read) return false
        if (n.userId && n.userId !== user?.id) return false
        const kind = n.kind ?? 'system'
        return notificationPrefs[kind] !== false
      }).length,
    [notifications, notificationPrefs, user?.id],
  )

  const items = useMemo(
    () => NAV.filter((item) => user && can(user.roleKey, item.module, 'view')),
    [user],
  )

  useEffect(() => {
    if (!user?.warehouseIds.length) return
    if (warehouseId === 'all' || !user.warehouseIds.includes(warehouseId)) {
      setWarehouseId(user.warehouseIds[0]!)
    }
  }, [user, warehouseId, setWarehouseId])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPalette(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    setMobile(false)
  }, [location.pathname])

  // Expand active section; drop overrides when leaving a section.
  useEffect(() => {
    setSectionOpen((prev) => {
      let changed = false
      const next = { ...prev }
      for (const item of items) {
        if (!item.children?.length) continue
        if (isItemActive(location.pathname, item)) {
          if (next[item.to] !== true) {
            next[item.to] = true
            changed = true
          }
        } else if (Object.prototype.hasOwnProperty.call(next, item.to)) {
          delete next[item.to]
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [location.pathname, items])

  const openSection = useCallback((item: NavItem) => {
    setSectionOpen((prev) => (prev[item.to] === true ? prev : { ...prev, [item.to]: true }))
  }, [])

  const toggleSection = useCallback(
    (item: NavItem) => {
      setSectionOpen((prev) => {
        const currentlyOpen = Object.prototype.hasOwnProperty.call(prev, item.to)
          ? Boolean(prev[item.to])
          : isItemActive(location.pathname, item)
        return { ...prev, [item.to]: !currentlyOpen }
      })
    },
    [location.pathname],
  )

  const sidebarProps: ShellSidebarProps = {
    items,
    unread,
    collapsed,
    pathname: location.pathname,
    sectionOpen,
    onToggleSection: toggleSection,
    onOpenSection: openSection,
    onToggleCollapse: toggleSidebar,
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-lg"
      >
        Skip to content
      </a>
      <div className="hidden lg:block">
        <ShellSidebar {...sidebarProps} rail />
      </div>
      <AnimatePresence>
        {mobile ? (
          <motion.div
            key="mobile-drawer"
            className="fixed inset-0 z-40 lg:hidden"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <button className="absolute inset-0 bg-[rgb(11_31_58/0.55)] backdrop-blur-[2px]" aria-label="Close menu" onClick={() => setMobile(false)} />
            <motion.div
              className="relative h-full w-[268px] shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              initial={reduce ? false : { x: -268 }}
              animate={{ x: 0 }}
              exit={reduce ? undefined : { x: -268 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <ShellSidebar {...sidebarProps} />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sf-shell-x sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/80 bg-[color-mix(in_srgb,var(--sf-surface)_88%,transparent)] backdrop-blur-xl sm:gap-3 md:h-16">
          <Button type="button" variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" aria-expanded={mobile} onClick={() => setMobile(true)}>
            <MenuIcon size={18} />
          </Button>
          <Breadcrumbs />
          <GlobalSearch onOpenPalette={() => setPalette(true)} />
          <Button type="button" variant="ghost" size="icon" className="md:hidden" aria-label="Open search" onClick={() => setPalette(true)}>
            <Search size={18} />
          </Button>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden xl:block">
              <Menu
                align="center"
                trigger={
                  <button
                    type="button"
                    aria-label={`Warehouse context: ${warehouseLabel}`}
                    className="group flex h-9 min-w-[13.5rem] max-w-[18rem] items-center gap-2.5 rounded-[12px] border border-border/80 bg-card px-2 shadow-[var(--sf-shadow-sm)] outline-none transition hover:border-border hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-secondary/40 data-[state=open]:bg-secondary/8 data-[state=open]:ring-1 data-[state=open]:ring-secondary/25"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[8px] bg-secondary/12 text-secondary">
                      <Warehouse size={14} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-medium leading-tight">{warehouseLabel}</span>
                    </span>
                    <ChevronDown
                      size={14}
                      className="shrink-0 text-muted-foreground transition group-data-[state=open]:rotate-180 group-data-[state=open]:text-secondary"
                      aria-hidden
                    />
                  </button>
                }
              >
                <div className="min-w-[17rem] p-1">
                  <div className="mb-1 border-b border-border/70 px-2.5 pb-2 pt-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Warehouse context</p>
                    <p className="mt-0.5 truncate text-xs text-secondary-text">{warehouseHint}</p>
                  </div>
                  {allowAllWarehouses ? (
                    <MenuItem onSelect={() => setWarehouseId('all')}>
                      <span className="flex w-full items-center gap-2.5">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-muted text-secondary-text">
                          <Warehouse size={14} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">All warehouses</span>
                          <span className="block text-[11px] text-muted-foreground">Company-wide scope</span>
                        </span>
                        {warehouseId === 'all' ? <Check size={14} className="shrink-0 text-secondary" aria-hidden /> : null}
                      </span>
                    </MenuItem>
                  ) : null}
                  {warehouses.map((w) => {
                    const selected = warehouseId === w.id
                    return (
                      <MenuItem key={w.id} onSelect={() => setWarehouseId(w.id)}>
                        <span className="flex w-full items-center gap-2.5">
                          <span
                            className={cn(
                              'grid h-7 w-7 shrink-0 place-items-center rounded-[8px]',
                              selected ? 'bg-secondary/15 text-secondary' : 'bg-muted text-secondary-text',
                            )}
                          >
                            <Warehouse size={14} aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">
                              {w.code} · {w.city}
                            </span>
                            <span className="block truncate text-[11px] text-muted-foreground">{w.name}</span>
                          </span>
                          {selected ? <Check size={14} className="shrink-0 text-secondary" aria-hidden /> : null}
                        </span>
                      </MenuItem>
                    )
                  })}
                </div>
              </Menu>
            </div>
            <NotificationMenu />
            <ThemeToggle />
            <Menu
              trigger={
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-[10px] border border-border px-2 py-1 text-left outline-none transition hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Profile menu"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-md bg-[#0B1F3A] text-xs font-semibold text-white">
                    {user?.name.slice(0, 1)}
                  </span>
                  <span className="hidden md:block">
                    <span className="block text-xs font-semibold">{user?.name}</span>
                    <span className="block text-[11px] text-muted-foreground">{user?.roleName}</span>
                  </span>
                  <ChevronDown size={14} className="hidden text-muted-foreground md:block" />
                </button>
              }
            >
              <MenuItem onSelect={() => navigate('/app/settings')}>Workspace settings</MenuItem>
              <MenuItem onSelect={() => navigate('/app/notifications')}>Notifications</MenuItem>
              <MenuItem onSelect={() => toggleTheme()}>Switch theme</MenuItem>
              <MenuItem danger onSelect={() => setSignOutOpen(true)}>
                Sign out
              </MenuItem>
            </Menu>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="sf-main-canvas sf-main-pad min-w-0 flex-1 overflow-auto outline-none">
          <HydratedOutlet />
        </main>
      </div>
      <CommandPalette open={palette} onOpenChange={setPalette} />
      <ConfirmDialog
        open={signOutOpen}
        onOpenChange={setSignOutOpen}
        title="Sign out?"
        description={
          user
            ? `${user.name} will leave this workspace. You can sign back in with the same account.`
            : 'You will leave this workspace. You can sign back in anytime.'
        }
        confirmLabel="Sign out"
        destructive
        onConfirm={() => {
          logout()
          navigate('/')
        }}
      />
    </div>
  )
}
