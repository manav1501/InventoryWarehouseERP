import * as Dialog from '@radix-ui/react-dialog'
import * as Dropdown from '@radix-ui/react-dropdown-menu'
import * as Tooltip from '@radix-ui/react-tooltip'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  wide,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  wide?: boolean
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="sf-overlay-enter fixed inset-0 z-50 bg-[rgb(11_31_58/0.45)]" />
        <Dialog.Content
          className={cn(
            'sf-dialog-enter fixed left-1/2 top-1/2 z-50 max-h-[min(860px,calc(100vh-32px))] w-[min(560px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-[14px] border border-border bg-card p-5 shadow-[0_12px_40px_rgb(11_31_58/0.12)]',
            wide && 'w-[min(840px,calc(100vw-24px))]',
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
              {description ? <Dialog.Description className="mt-1 text-sm text-muted-foreground">{description}</Dialog.Description> : null}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close dialog"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X size={16} />
              </button>
            </Dialog.Close>
          </div>
          <div className="mt-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function Menu({
  trigger,
  children,
  align = 'end',
}: {
  trigger: ReactNode
  children: ReactNode
  align?: 'start' | 'center' | 'end'
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content
          align={align}
          sideOffset={8}
          collisionPadding={12}
          className="sf-menu-enter z-50 max-h-[min(22rem,var(--radix-dropdown-menu-content-available-height))] min-w-44 overflow-auto rounded-[14px] border border-border/80 bg-card p-1.5 shadow-[var(--sf-shadow-md)]"
        >
          {children}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  )
}

export function MenuItem({ children, onSelect, danger }: { children: ReactNode; onSelect?: (event: Event) => void; danger?: boolean }) {
  return (
    <Dropdown.Item
      onSelect={onSelect}
      className={cn(
        'cursor-pointer rounded-[10px] px-2.5 py-2 text-sm outline-none transition data-[highlighted]:bg-secondary/10 data-[highlighted]:text-foreground',
        danger && 'text-[color:var(--color-danger)] data-[highlighted]:bg-danger/10',
      )}
    >
      {children}
    </Dropdown.Item>
  )
}

export const TipProvider = Tooltip.Provider

export function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={6} className="z-50 rounded-md bg-[#0b1f3a] px-2 py-1 text-xs text-white">
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
