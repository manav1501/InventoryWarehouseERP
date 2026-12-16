import type { ReactElement, ReactNode } from 'react'
import { can } from '@/config/permissions'
import { useCurrentUser } from '@/hooks/useSession'
import type { ModuleKey, PermissionVerb } from '@/types'
import { cloneElement, isValidElement } from 'react'

interface PermissionGateProps {
  module: ModuleKey
  verb: PermissionVerb
  fallback?: 'hide' | 'disable'
  children: ReactNode
}

export function PermissionGate({ module, verb, fallback = 'hide', children }: PermissionGateProps) {
  const user = useCurrentUser()
  const allowed = Boolean(user && can(user.roleKey, module, verb))
  if (allowed) return <>{children}</>
  if (fallback === 'hide') return null
  if (isValidElement(children)) {
    return cloneElement(children as ReactElement<{ disabled?: boolean; 'aria-disabled'?: boolean }>, {
      disabled: true,
      'aria-disabled': true,
    })
  }
  return null
}
