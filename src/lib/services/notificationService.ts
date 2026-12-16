import { createId } from '@/lib/id'
import { readDb } from '@/lib/services/guard'
import { useDomainStore } from '@/stores/domainStore'
import type { ModuleKey, Notification, NotificationKind } from '@/types'

export type EmitFromEventInput = {
  title: string
  body: string
  module: ModuleKey
  href: string
  tone?: Notification['tone']
  kind?: NotificationKind
  userId?: string | null
}

/** Build a notification row from a domain event (no store write). */
export function buildNotification(input: EmitFromEventInput): Notification {
  return {
    id: createId('ntf'),
    title: input.title,
    body: input.body,
    module: input.module,
    href: input.href,
    tone: input.tone ?? 'info',
    kind: input.kind ?? 'system',
    read: false,
    createdAt: new Date().toISOString(),
    userId: input.userId ?? null,
  }
}

/** Emit a user-facing notification from a business event. */
export function emitFromEvent(input: EmitFromEventInput): Notification {
  const row = buildNotification(input)
  const data = readDb()
  useDomainStore.getState().merge({
    notifications: [row, ...data.notifications],
  })
  return row
}
