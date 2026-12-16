import type { ReactNode } from 'react'
import { Field } from '@/components/ui/field'

/** Thin RHF-friendly wrapper that keeps label + error layout consistent. */
export function FormField({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  return <Field label={label} error={error}>{children}</Field>
}
