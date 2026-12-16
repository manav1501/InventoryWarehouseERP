import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { toast as sonner, type ExternalToast } from 'sonner'

type ToastTone = 'success' | 'error' | 'info' | 'warning'

const ICONS = {
  success: <CheckCircle2 size={18} strokeWidth={2.25} />,
  error: <XCircle size={18} strokeWidth={2.25} />,
  info: <Info size={18} strokeWidth={2.25} />,
  warning: <AlertTriangle size={18} strokeWidth={2.25} />,
} as const

function base(opts?: ExternalToast): ExternalToast {
  return {
    duration: 3600,
    ...opts,
  }
}

function emit(tone: ToastTone, title: string, description?: string, opts?: ExternalToast) {
  const payload = base({
    ...opts,
    description: description || opts?.description,
    icon: ICONS[tone],
    className: `sf-toast sf-toast--${tone}`,
  })
  return sonner[tone](title, payload)
}

/** Branded toast API used across STOCKFLOW. */
export const notify = {
  success(title: string, description?: string, opts?: ExternalToast) {
    return emit('success', title, description, opts)
  },
  error(title: string, description?: string, opts?: ExternalToast) {
    return emit('error', title, description, { duration: 5200, ...opts })
  },
  info(title: string, description?: string, opts?: ExternalToast) {
    return emit('info', title, description, opts)
  },
  warning(title: string, description?: string, opts?: ExternalToast) {
    return emit('warning', title, description, { duration: 4600, ...opts })
  },
  dismiss: sonner.dismiss,
}
