import * as Dropdown from '@radix-ui/react-dropdown-menu'
import { Bell, CheckCheck } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import { cn } from '@/lib/cn'
import { fromNow } from '@/lib/dates'
import { run } from '@/lib/run'
import { markAllNotificationsRead, markNotificationRead } from '@/lib/services/operations'
import { useDomainStore } from '@/stores/domainStore'
import { useSettingsStore } from '@/stores/settingsStore'
import type { Notification } from '@/types'

function toneDot(tone: Notification['tone']) {
  if (tone === 'danger') return 'bg-danger'
  if (tone === 'warning') return 'bg-warning'
  if (tone === 'success') return 'bg-accent'
  return 'bg-secondary'
}

export function NotificationMenu() {
  const navigate = useNavigate()
  const user = useCurrentUser()
  const notifications = useDomainStore((s) => s.data.notifications)
  const prefs = useSettingsStore((s) => s.notificationPrefs)

  const visible = useMemo(
    () =>
      notifications.filter((n) => {
        if (n.userId && n.userId !== user?.id) return false
        const kind = n.kind ?? 'system'
        return prefs[kind] !== false
      }),
    [notifications, prefs, user?.id],
  )

  const unread = useMemo(() => visible.filter((n) => !n.read), [visible])
  const preview = useMemo(() => visible.slice(0, 8), [visible])
  const canEdit = !!user && can(user.roleKey, 'notifications', 'edit')

  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label="Notifications">
          <span className="relative">
            <Bell size={18} />
            {unread.length > 0 ? (
              <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                {unread.length > 9 ? '9+' : unread.length}
              </span>
            ) : null}
          </span>
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align="end"
          sideOffset={8}
          className="sf-menu-enter z-50 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-[14px] border border-border bg-card shadow-[0_16px_48px_rgb(11_31_58/0.16)]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/80 px-4 py-3">
            <div>
              <p className="text-sm font-semibold tracking-tight">Notifications</p>
              <p className="text-[11px] text-muted-foreground">
                {unread.length ? `${unread.length} unread` : 'You are caught up'}
              </p>
            </div>
            {canEdit && unread.length ? (
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-[8px] px-2 py-1 text-[11px] font-semibold text-secondary transition hover:bg-secondary/10"
                onClick={() => run(() => markAllNotificationsRead(), 'All read')}
              >
                <CheckCheck size={14} aria-hidden />
                Mark all
              </button>
            ) : null}
          </div>

          <div className="max-h-[min(22rem,55vh)] overflow-auto">
            {!preview.length ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-medium">No alerts yet</p>
                <p className="mt-1 text-xs text-muted-foreground">Stock, approvals, and ops events land here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border/70">
                {preview.map((n) => (
                  <Dropdown.Item
                    key={n.id}
                    className={cn(
                      'cursor-pointer outline-none data-[highlighted]:bg-muted/70',
                      !n.read && 'bg-secondary/[0.04]',
                    )}
                    onSelect={(event) => {
                      event.preventDefault()
                      if (!n.read && canEdit) run(() => markNotificationRead(n.id))
                      navigate(n.href || '/app/notifications')
                    }}
                  >
                    <div className="flex gap-3 px-4 py-3">
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', toneDot(n.tone))} aria-hidden />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn('truncate text-sm', !n.read ? 'font-semibold' : 'font-medium')}>{n.title}</p>
                          <span className="shrink-0 text-[10px] tabular text-muted-foreground">{fromNow(n.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-secondary-text">{n.body}</p>
                        <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                          {(n.kind ?? 'system').replaceAll('_', ' ')}
                        </p>
                      </div>
                      {!n.read ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" aria-label="Unread" /> : null}
                    </div>
                  </Dropdown.Item>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-border/80 p-2">
            <Dropdown.Item
              className="cursor-pointer rounded-[10px] px-3 py-2.5 text-center text-sm font-semibold text-secondary outline-none data-[highlighted]:bg-secondary/10"
              onSelect={() => navigate('/app/notifications')}
            >
              View all notifications
            </Dropdown.Item>
          </div>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}
