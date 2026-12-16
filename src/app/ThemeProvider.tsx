import { useEffect, type ReactNode } from 'react'
import { useSettingsStore } from '@/stores/settingsStore'

/** Syncs theme + density tokens onto <html>. Preference lives in settingsStore (persist). */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSettingsStore((s) => s.theme)
  const density = useSettingsStore((s) => s.density)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.density = density
  }, [theme, density])

  return children
}
