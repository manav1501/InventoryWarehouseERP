import { createId } from '@/lib/id'
import { currentUser, readDb } from '@/lib/services/guard'
import { useDomainStore } from '@/stores/domainStore'
import type { AuditEntry, ModuleKey, User } from '@/types'

export type AuditRecordInput = {
  module: ModuleKey
  action: string
  entityType: string
  entityId: string
  summary: string
  user?: User
  previousValues?: unknown
  newValues?: unknown
}

/** Build an append-only audit row (no store write). */
export function buildAuditEntry(input: AuditRecordInput): AuditEntry {
  const user = input.user ?? currentUser().user
  return {
    id: createId('aud'),
    at: new Date().toISOString(),
    userId: user.id,
    userName: user.name,
    action: input.action,
    module: input.module,
    entityType: input.entityType,
    entityId: input.entityId,
    summary: input.summary,
    previousValues: input.previousValues == null ? null : JSON.stringify(input.previousValues),
    newValues: input.newValues == null ? null : JSON.stringify(input.newValues),
  }
}

/** Append-only audit write — never mutates prior rows. */
export function record(input: AuditRecordInput): AuditEntry {
  const entry = buildAuditEntry(input)
  const data = readDb()
  useDomainStore.getState().merge({
    audit: [entry, ...data.audit],
  })
  return entry
}
