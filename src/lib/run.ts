import { ServiceError } from '@/lib/services/errors'
import { notify } from '@/lib/toast'

export function run(fn: () => void, success?: string) {
  try {
    fn()
    if (success) notify.success(success)
    return true
  } catch (error) {
    const message =
      error instanceof ServiceError || error instanceof Error ? error.message : 'Something went wrong. Try again.'
    notify.error('Couldn’t complete that', message)
    return false
  }
}
