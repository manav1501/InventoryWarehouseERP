import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react'
import { Toaster } from 'sonner'
import { useSettingsStore } from '@/stores/settingsStore'

export function AppToaster() {
  const theme = useSettingsStore((s) => s.theme)

  return (
    <Toaster
      theme={theme === 'dark' ? 'dark' : 'light'}
      position="bottom-right"
      visibleToasts={4}
      gap={12}
      offset={{ bottom: '1.25rem', right: '1.25rem' }}
      mobileOffset={{ bottom: '1rem', right: '0.75rem', left: '0.75rem' }}
      duration={3600}
      closeButton
      expand={false}
      richColors={false}
      icons={{
        success: <CheckCircle2 size={18} strokeWidth={2.25} />,
        error: <XCircle size={18} strokeWidth={2.25} />,
        warning: <AlertTriangle size={18} strokeWidth={2.25} />,
        info: <Info size={18} strokeWidth={2.25} />,
        loading: <Loader2 size={18} className="animate-spin" strokeWidth={2.25} />,
      }}
      toastOptions={{
        classNames: {
          toast: 'sf-toast group',
          title: 'sf-toast-title',
          description: 'sf-toast-desc',
          icon: 'sf-toast-icon',
          closeButton: 'sf-toast-close',
          actionButton: 'sf-toast-action',
          cancelButton: 'sf-toast-cancel',
          success: 'sf-toast--success',
          error: 'sf-toast--error',
          warning: 'sf-toast--warning',
          info: 'sf-toast--info',
          loading: 'sf-toast--info',
        },
      }}
    />
  )
}
