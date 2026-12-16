import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { TextInput } from '@/components/ui/field'
import { Modal } from '@/components/ui/overlay'

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive,
  confirmPhrase,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  destructive?: boolean
  /** When set, user must type this exact phrase before confirming. */
  confirmPhrase?: string
  onConfirm: () => void
}) {
  const [phrase, setPhrase] = useState('')
  useEffect(() => {
    if (!open) setPhrase('')
  }, [open])
  const ready = !confirmPhrase || phrase === confirmPhrase
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} description={description}>
      {confirmPhrase ? (
        <label className="mb-4 block text-sm">
          Type <span className="mono font-semibold">{confirmPhrase}</span> to continue
          <TextInput className="mt-2" value={phrase} onChange={(e) => setPhrase(e.target.value)} aria-label="Confirmation phrase" />
        </label>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          type="button"
          variant={destructive ? 'danger' : 'primary'}
          disabled={!ready}
          onClick={() => {
            onConfirm()
            onOpenChange(false)
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
