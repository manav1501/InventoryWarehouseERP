import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import { useSettingsStore } from '@/stores/settingsStore'

export function ThemeToggle({
  className,
  variant = 'ghost',
}: {
  className?: string
  variant?: 'ghost' | 'outline'
}) {
  const theme = useSettingsStore((s) => s.theme)
  const toggleTheme = useSettingsStore((s) => s.toggleTheme)
  const dark = theme === 'dark'

  return (
    <Button
      type="button"
      variant={variant}
      size="icon"
      className={cn(className)}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={dark ? 'Light theme' : 'Dark theme'}
      onClick={toggleTheme}
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </Button>
  )
}
