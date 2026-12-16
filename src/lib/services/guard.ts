import { can } from '@/config/permissions'
import { ServiceError } from '@/lib/services/errors'
import { sessionExpired, useAuthStore } from '@/stores/authStore'
import { useDomainStore } from '@/stores/domainStore'
import type { ModuleKey, PermissionVerb, User } from '@/types'

export function readDb() {
  return useDomainStore.getState().data
}

export function currentUser(): { user: User } {
  const session = useAuthStore.getState().session
  if (!session) throw new ServiceError('Sign in to continue.')
  if (sessionExpired(session)) {
    useAuthStore.getState().logout()
    throw new ServiceError('Session expired. Sign in again.')
  }
  const user = readDb().users.find((u) => u.id === session.userId && !u.deletedAt)
  if (!user || user.status !== 'active') throw new ServiceError('This user is not active.')
  if (!session.mfaVerified) throw new ServiceError('Complete the verification code first.')
  return { user }
}

export function assertCan(module: ModuleKey, verb: PermissionVerb) {
  const { user } = currentUser()
  if (!can(user.roleKey, module, verb)) throw new ServiceError('Not permitted for your role.')
  return user
}

/** Enforce assigned warehouse scope (empty list = all warehouses). */
export function assertWarehouseAccess(warehouseId: string) {
  const { user } = currentUser()
  if (user.roleKey === 'admin') return user
  if (user.warehouseIds.length > 0 && !user.warehouseIds.includes(warehouseId)) {
    throw new ServiceError('Not permitted for this warehouse.')
  }
  return user
}

/** Finance payments: Finance Manager owns posting; specialists may still settle their docs. */
export function assertFinancePay(kind: 'purchase' | 'sales') {
  const { user } = currentUser()
  if (can(user.roleKey, 'finance', 'edit')) return user
  if (kind === 'purchase' && can(user.roleKey, 'procurement', 'edit')) return user
  if (kind === 'sales' && can(user.roleKey, 'sales', 'edit')) return user
  throw new ServiceError('Not permitted for your role.')
}
