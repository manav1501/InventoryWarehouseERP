import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '@/lib/cn'

const focusRing =
  'outline-none focus-visible:border-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background'

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-secondary-text">
      {children}
    </label>
  )
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'h-[var(--control)] w-full rounded-[12px] border border-border bg-card px-3.5 text-sm placeholder:text-muted-foreground shadow-[var(--sf-shadow-sm)]',
        focusRing,
        props.className,
      )}
    />
  )
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn('min-h-24 w-full rounded-[12px] border border-border bg-card px-3.5 py-2.5 text-sm shadow-[var(--sf-shadow-sm)]', focusRing, props.className)}
    />
  )
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        'sf-select h-[var(--control)] w-full rounded-[12px] border border-border bg-card py-0 pl-3.5 text-sm shadow-[var(--sf-shadow-sm)]',
        focusRing,
        props.className,
      )}
    />
  )
}

export function Field({
  label,
  error,
  children,
  htmlFor,
}: {
  label: string
  error?: string
  children: ReactNode
  htmlFor?: string
}) {
  const autoId = useId()
  const controlId = htmlFor ?? autoId
  const errorId = `${controlId}-error`

  const enhanced = Children.map(children, (child) => {
    if (!isValidElement(child)) return child
    const el = child as ReactElement<Record<string, unknown>>
    return cloneElement(el, {
      id: (el.props.id as string | undefined) ?? controlId,
      'aria-invalid': error ? true : el.props['aria-invalid'],
      'aria-describedby': error ? errorId : el.props['aria-describedby'],
    })
  })

  return (
    <div className="min-w-0">
      <Label htmlFor={controlId}>{label || ' '}</Label>
      {enhanced}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-[color:var(--color-danger)]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
